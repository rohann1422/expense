import { RecurringTransaction } from '../models/RecurringTransaction.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/errors.js';
import { toPaise, fromPaise, formatCurrency } from '../utils/money.js';
import {
  advanceRecurringDate,
  makeOccurrenceKey,
  startOfDay,
  endOfDay,
  formatIndianDate,
} from '../utils/dates.js';
import { verifyUserCategory } from './categoryService.js';
import { createNotification } from './notificationService.js';
import { checkBudgetAlertsForTransaction } from './budgetService.js';

function enrichRecurring(item, currency = 'INR') {
  const daysUntilDue = Math.ceil(
    (startOfDay(item.nextDueDate).getTime() - startOfDay(new Date()).getTime()) /
      (24 * 60 * 60 * 1000)
  );
  return {
    ...item,
    amountMajor: fromPaise(item.amount),
    formattedAmount: formatCurrency(item.amount, currency),
    daysUntilDue,
    isDueSoon: item.isActive && item.status === 'active' && daysUntilDue >= 0 && daysUntilDue <= 7,
    isOverdue: item.isActive && item.status === 'active' && daysUntilDue < 0,
  };
}

export async function listRecurringTransactions(userId, currency = 'INR') {
  const items = await RecurringTransaction.find({ userId })
    .populate('categoryId', 'name icon color type')
    .sort({ isActive: -1, nextDueDate: 1 })
    .lean();

  const enriched = items.map((i) => enrichRecurring(i, currency));
  const activeExpenses = enriched.filter((i) => i.isActive && i.status === 'active' && i.type === 'expense');

  // Normalize to approximate monthly commitment
  const monthlyFactor = {
    daily: 30,
    weekly: 4.33,
    monthly: 1,
    quarterly: 1 / 3,
    yearly: 1 / 12,
  };
  const estimatedMonthlyExpensePaise = Math.round(
    activeExpenses.reduce(
      (sum, item) => sum + item.amount * (monthlyFactor[item.frequency] || 1),
      0
    )
  );

  const upcoming = enriched.filter(
    (i) => i.isActive && i.status === 'active' && i.daysUntilDue >= 0 && i.daysUntilDue <= 30
  );

  return {
    items: enriched,
    upcoming,
    summary: {
      activeCount: enriched.filter((i) => i.isActive && i.status === 'active').length,
      pausedCount: enriched.filter((i) => i.status === 'paused').length,
      estimatedMonthlyExpensePaise,
      estimatedMonthlyExpenseMajor: fromPaise(estimatedMonthlyExpensePaise),
      formattedMonthlyExpense: formatCurrency(estimatedMonthlyExpensePaise, currency),
    },
  };
}

export async function createRecurringTransaction(userId, data, currency = 'INR') {
  await verifyUserCategory(userId, data.categoryId);
  const start = startOfDay(data.startDate);
  const rec = await RecurringTransaction.create({
    userId,
    title: data.title,
    amount: toPaise(data.amount),
    type: data.type || 'expense',
    categoryId: data.categoryId,
    paymentMethod: data.paymentMethod || 'UPI',
    merchant: data.merchant || '',
    description: data.description || '',
    frequency: data.frequency,
    startDate: start,
    endDate: data.endDate ? endOfDay(data.endDate) : null,
    nextDueDate: start,
    status: 'active',
    isActive: true,
  });
  const populated = await rec.populate('categoryId', 'name icon color type');
  return enrichRecurring(populated.toObject(), currency);
}

export async function updateRecurringTransaction(userId, id, data, currency = 'INR') {
  const rec = await RecurringTransaction.findOne({ _id: id, userId });
  if (!rec) throw new ApiError(404, 'Recurring transaction not found.');

  if (data.categoryId) {
    await verifyUserCategory(userId, data.categoryId);
    rec.categoryId = data.categoryId;
  }
  if (data.title !== undefined) rec.title = data.title;
  if (data.amount !== undefined) rec.amount = toPaise(data.amount);
  if (data.type !== undefined) rec.type = data.type;
  if (data.paymentMethod !== undefined) rec.paymentMethod = data.paymentMethod;
  if (data.merchant !== undefined) rec.merchant = data.merchant;
  if (data.description !== undefined) rec.description = data.description;
  if (data.frequency !== undefined) rec.frequency = data.frequency;
  if (data.startDate !== undefined) rec.startDate = startOfDay(data.startDate);
  if (data.endDate !== undefined) {
    rec.endDate = data.endDate ? endOfDay(data.endDate) : null;
  }
  if (data.status !== undefined) {
    rec.status = data.status;
    rec.isActive = data.status === 'active';
  }
  if (data.isActive !== undefined) {
    rec.isActive = data.isActive;
    rec.status = data.isActive ? 'active' : 'paused';
  }

  await rec.save();
  const populated = await rec.populate('categoryId', 'name icon color type');
  return enrichRecurring(populated.toObject(), currency);
}

export async function deleteRecurringTransaction(userId, id) {
  const deleted = await RecurringTransaction.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw new ApiError(404, 'Recurring transaction not found.');
  return { deleted: true };
}

/**
 * Idempotently materialize due recurring transactions into the Transactions collection.
 * Uses unique index (recurringTransactionId, recurringOccurrenceKey) so concurrent or repeated
 * calls can NEVER create duplicate transactions.
 */
export async function processDueRecurringTransactions({ userId = null, asOfDate = new Date() } = {}) {
  const cutoff = endOfDay(asOfDate);
  const query = {
    isActive: true,
    status: 'active',
    nextDueDate: { $lte: cutoff },
  };
  if (userId) query.userId = userId;

  const dueItems = await RecurringTransaction.find(query);
  let createdCount = 0;
  let skippedDuplicates = 0;

  for (const item of dueItems) {
    let guard = 0;
    // Process up to 12 missed occurrences per run to avoid runaway loops
    while (
      item.isActive &&
      item.status === 'active' &&
      item.nextDueDate <= cutoff &&
      guard < 12
    ) {
      guard += 1;
      if (item.endDate && item.nextDueDate > item.endDate) {
        item.isActive = false;
        item.status = 'cancelled';
        break;
      }

      const occurrenceDate = new Date(item.nextDueDate);
      const occurrenceKey = makeOccurrenceKey(occurrenceDate);

      try {
        await Transaction.create({
          userId: item.userId,
          title: item.title,
          type: item.type,
          amount: item.amount,
          categoryId: item.categoryId,
          paymentMethod: item.paymentMethod,
          merchant: item.merchant,
          source: item.type === 'income' ? 'Salary' : '',
          description: item.description || `Recurring ${item.frequency} transaction`,
          transactionDate: occurrenceDate,
          spendingClassification: item.type === 'expense' ? 'essential' : 'essential',
          tags: ['recurring'],
          isRecurring: true,
          recurringTransactionId: item._id,
          recurringOccurrenceKey: occurrenceKey,
        });
        createdCount += 1;

        if (item.type === 'expense') {
          await checkBudgetAlertsForTransaction(item.userId, item.categoryId, occurrenceDate);
        }
      } catch (err) {
        if (err.code === 11000) {
          skippedDuplicates += 1;
        } else {
          throw err;
        }
      }

      item.lastProcessedDate = occurrenceDate;
      const nextDate = advanceRecurringDate(occurrenceDate, item.frequency);
      if (item.endDate && nextDate > item.endDate) {
        item.isActive = false;
        item.status = 'cancelled';
      }
      item.nextDueDate = nextDate;
    }

    await item.save();
  }

  // Send approaching payment notifications (due within 3 days)
  const soonStart = startOfDay(asOfDate);
  const soonEnd = endOfDay(new Date(asOfDate.getTime() + 3 * 24 * 60 * 60 * 1000));
  const upcomingQuery = {
    isActive: true,
    status: 'active',
    nextDueDate: { $gt: cutoff, $lte: soonEnd },
  };
  if (userId) upcomingQuery.userId = userId;
  const upcoming = await RecurringTransaction.find(upcomingQuery);

  for (const u of upcoming) {
    const key = makeOccurrenceKey(u.nextDueDate);
    if (u.nextDueDate >= soonStart) {
      await createNotification({
        userId: u.userId,
        type: 'recurring_due',
        title: `Upcoming ${u.type}: ${u.title}`,
        message: `${u.title} (${formatCurrency(u.amount, 'INR')}) is due on ${formatIndianDate(u.nextDueDate)}.`,
        relatedEntityId: u._id,
        relatedEntityType: 'RecurringTransaction',
        dedupeKey: `recurring_due_${u._id}_${key}`,
      });
    }
  }

  return { createdCount, skippedDuplicates, checkedCount: dueItems.length };
}

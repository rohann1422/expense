import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { Category } from '../models/Category.js';
import { Budget } from '../models/Budget.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { RecurringTransaction } from '../models/RecurringTransaction.js';
import { ApiError } from '../utils/errors.js';
import { toPaise, fromPaise, safePercent, formatCurrency } from '../utils/money.js';
import { getDateRange, startOfMonth, endOfMonth, startOfDay, endOfDay } from '../utils/dates.js';
import { verifyUserCategory } from './categoryService.js';
import { checkBudgetAlertsForTransaction, computeBudgetStatus } from './budgetService.js';
import { uploadReceipt, deleteReceipt } from '../utils/storage.js';
import { createNotification } from './notificationService.js';
import { logAudit } from './auditService.js';

export function serializeTransaction(tx, currency = 'INR') {
  return {
    ...tx,
    amountPaise: tx.amount,
    amountMajor: fromPaise(tx.amount),
    formattedAmount: formatCurrency(tx.amount, currency),
  };
}

export async function listTransactions(userId, query = {}, currency = 'INR') {
  const {
    type,
    categoryId,
    paymentMethod,
    spendingClassification,
    search,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    sortBy = 'transactionDate',
    sortOrder = 'desc',
    page = 1,
    limit = 20,
  } = query;

  const filter = { userId: new mongoose.Types.ObjectId(userId) };

  if (type === 'income' || type === 'expense') filter.type = type;
  if (categoryId && mongoose.isValidObjectId(categoryId)) {
    filter.categoryId = new mongoose.Types.ObjectId(categoryId);
  }
  if (paymentMethod) filter.paymentMethod = paymentMethod;
  if (spendingClassification) filter.spendingClassification = spendingClassification;

  if (startDate || endDate) {
    filter.transactionDate = {};
    if (startDate) filter.transactionDate.$gte = startOfDay(startDate);
    if (endDate) filter.transactionDate.$lte = endOfDay(endDate);
  }

  if (minAmount !== undefined && minAmount !== '') {
    filter.amount = { ...(filter.amount || {}), $gte: toPaise(minAmount) };
  }
  if (maxAmount !== undefined && maxAmount !== '') {
    filter.amount = { ...(filter.amount || {}), $lte: toPaise(maxAmount) };
  }

  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { title: regex },
      { merchant: regex },
      { description: regex },
      { source: regex },
      { tags: regex },
    ];
  }

  const allowedSortFields = new Set(['transactionDate', 'amount', 'title', 'createdAt']);
  const safeSortField = allowedSortFields.has(sortBy) ? sortBy : 'transactionDate';
  const dir = sortOrder === 'asc' ? 1 : -1;

  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(200, Math.max(1, Number(limit) || 20));

  const [items, total, totalsAgg] = await Promise.all([
    Transaction.find(filter)
      .populate('categoryId', 'name icon color type')
      .sort({ [safeSortField]: dir, createdAt: -1 })
      .skip((p - 1) * l)
      .limit(l)
      .lean(),
    Transaction.countDocuments(filter),
    Transaction.aggregate([
      { $match: filter },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
  ]);

  const totalIncomePaise = totalsAgg.find((t) => t._id === 'income')?.total || 0;
  const totalExpensePaise = totalsAgg.find((t) => t._id === 'expense')?.total || 0;

  return {
    items: items.map((t) => serializeTransaction(t, currency)),
    totals: {
      totalIncomePaise,
      totalIncomeMajor: fromPaise(totalIncomePaise),
      totalExpensePaise,
      totalExpenseMajor: fromPaise(totalExpensePaise),
      netPaise: totalIncomePaise - totalExpensePaise,
      netMajor: fromPaise(totalIncomePaise - totalExpensePaise),
    },
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l) || 1,
    },
  };
}

export async function getTransactionById(userId, id, currency = 'INR') {
  const tx = await Transaction.findOne({ _id: id, userId })
    .populate('categoryId', 'name icon color type')
    .lean();
  if (!tx) throw new ApiError(404, 'Transaction not found.');
  return serializeTransaction(tx, currency);
}

export async function createTransaction(userId, data, file = null, currency = 'INR', req = null) {
  await verifyUserCategory(userId, data.categoryId);
  const amountPaise = toPaise(data.amount);
  if (amountPaise <= 0) {
    throw new ApiError(400, 'Amount must be greater than zero.');
  }

  let receipt = null;
  if (file) {
    receipt = await uploadReceipt(file, userId);
  }

  const tx = await Transaction.create({
    userId,
    title: data.title,
    type: data.type || 'expense',
    amount: amountPaise,
    categoryId: data.categoryId,
    paymentMethod: data.paymentMethod || 'UPI',
    merchant: data.merchant || '',
    source: data.source || '',
    description: data.description || '',
    transactionDate: new Date(data.transactionDate),
    spendingClassification: data.spendingClassification || 'essential',
    tags: data.tags || [],
    receiptUrl: receipt?.url || '',
    receiptPublicId: receipt?.publicId || '',
  });

  if (tx.type === 'expense') {
    await checkBudgetAlertsForTransaction(userId, tx.categoryId, tx.transactionDate, currency);
    // Check unusually high single expense (> 2x recent average when >= 5 expenses exist)
    const recentAgg = await Transaction.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          type: 'expense',
          _id: { $ne: tx._id },
        },
      },
      { $sort: { transactionDate: -1 } },
      { $limit: 25 },
      { $group: { _id: null, avg: { $avg: '$amount' }, count: { $sum: 1 } } },
    ]);
    const avg = recentAgg[0]?.avg || 0;
    const count = recentAgg[0]?.count || 0;
    if (count >= 5 && avg > 0 && tx.amount >= Math.max(avg * 2.5, 100000)) {
      await createNotification({
        userId,
        type: 'unusual_spending',
        title: 'Unusually high expense detected',
        message: `"${tx.title}" (${formatCurrency(tx.amount, currency)}) is significantly higher than your recent average expense (${formatCurrency(Math.round(avg), currency)}).`,
        relatedEntityId: tx._id,
        relatedEntityType: 'Transaction',
        dedupeKey: `unusual_${tx._id}`,
      });
    }
  }

  await logAudit({
    userId,
    action: tx.type === 'income' ? 'INCOME_CREATED' : 'EXPENSE_CREATED',
    entityType: 'Transaction',
    entityId: tx._id,
    metadata: { amountPaise: tx.amount, title: tx.title },
    req,
  });

  const populated = await tx.populate('categoryId', 'name icon color type');
  return serializeTransaction(populated.toObject(), currency);
}

export async function updateTransaction(userId, id, data, file = null, currency = 'INR', req = null) {
  const tx = await Transaction.findOne({ _id: id, userId });
  if (!tx) throw new ApiError(404, 'Transaction not found.');

  if (data.categoryId) {
    await verifyUserCategory(userId, data.categoryId);
    tx.categoryId = data.categoryId;
  }
  if (data.title !== undefined) tx.title = data.title;
  if (data.type !== undefined) tx.type = data.type;
  if (data.amount !== undefined) {
    const p = toPaise(data.amount);
    if (p <= 0) throw new ApiError(400, 'Amount must be greater than zero.');
    tx.amount = p;
  }
  if (data.paymentMethod !== undefined) tx.paymentMethod = data.paymentMethod;
  if (data.merchant !== undefined) tx.merchant = data.merchant;
  if (data.source !== undefined) tx.source = data.source;
  if (data.description !== undefined) tx.description = data.description;
  if (data.transactionDate !== undefined) tx.transactionDate = new Date(data.transactionDate);
  if (data.spendingClassification !== undefined) {
    tx.spendingClassification = data.spendingClassification;
  }
  if (data.tags !== undefined) tx.tags = data.tags;

  if (file) {
    if (tx.receiptPublicId) {
      await deleteReceipt(tx.receiptPublicId);
    }
    const receipt = await uploadReceipt(file, userId);
    tx.receiptUrl = receipt.url;
    tx.receiptPublicId = receipt.publicId;
  }

  await tx.save();
  if (tx.type === 'expense') {
    await checkBudgetAlertsForTransaction(userId, tx.categoryId, tx.transactionDate, currency);
  }

  await logAudit({
    userId,
    action: 'TRANSACTION_UPDATED',
    entityType: 'Transaction',
    entityId: tx._id,
    req,
  });

  const populated = await tx.populate('categoryId', 'name icon color type');
  return serializeTransaction(populated.toObject(), currency);
}

export async function deleteTransaction(userId, id, req = null) {
  const tx = await Transaction.findOneAndDelete({ _id: id, userId });
  if (!tx) throw new ApiError(404, 'Transaction not found.');
  if (tx.receiptPublicId) {
    await deleteReceipt(tx.receiptPublicId);
  }
  await logAudit({
    userId,
    action: 'TRANSACTION_DELETED',
    entityType: 'Transaction',
    entityId: id,
    metadata: { title: tx.title, type: tx.type, amountPaise: tx.amount },
    req,
  });
  return { deleted: true };
}

export async function resolveIncomeCategory(userId, source = 'Salary') {
  let cat = await Category.findOne({
    userId,
    type: 'income',
    name: { $regex: `^${String(source).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
  });
  if (!cat) {
    cat = await Category.findOne({ userId, type: 'income', isActive: true });
  }
  if (!cat) {
    cat = await Category.create({
      userId,
      name: source || 'Salary',
      type: 'income',
      icon: 'Briefcase',
      color: '#10B981',
      isDefault: false,
      isActive: true,
    });
  }
  return cat;
}

/**
 * Full dashboard summary computed strictly from real database transactions.
 */
export async function getDashboardSummary(userId, { period = 'this_month', startDate, endDate, currency = 'INR' } = {}) {
  const uid = new mongoose.Types.ObjectId(userId);
  const { start, end, prevStart, prevEnd } = getDateRange(period, startDate, endDate);

  const [
    currentAgg,
    prevAgg,
    categoryAgg,
    recentTx,
    activeBudgets,
    savingsGoals,
    upcomingRecurring,
    dailySeriesAgg,
    prevDailySeriesAgg,
  ] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId: uid, transactionDate: { $gte: start, $lte: end } } },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { userId: uid, transactionDate: { $gte: prevStart, $lte: prevEnd } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: uid,
          type: 'expense',
          transactionDate: { $gte: start, $lte: end },
        },
      },
      { $group: { _id: '$categoryId', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    ]),
    Transaction.find({ userId: uid, transactionDate: { $gte: start, $lte: end } })
      .populate('categoryId', 'name icon color type')
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Budget.find({
      userId: uid,
      isActive: true,
      startDate: { $lte: end },
      endDate: { $gte: start },
    })
      .populate('categoryId', 'name icon color')
      .lean(),
    SavingsGoal.find({ userId: uid, status: { $in: ['active', 'completed'] } }).lean(),
    RecurringTransaction.find({
      userId: uid,
      isActive: true,
      status: 'active',
    })
      .populate('categoryId', 'name icon color')
      .sort({ nextDueDate: 1 })
      .limit(5)
      .lean(),
    Transaction.aggregate([
      {
        $match: {
          userId: uid,
          type: 'expense',
          transactionDate: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$transactionDate' } },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: uid,
          type: 'expense',
          transactionDate: { $gte: prevStart, $lte: prevEnd },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$transactionDate' } },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const totalIncomePaise = currentAgg.find((r) => r._id === 'income')?.total || 0;
  const totalExpensePaise = currentAgg.find((r) => r._id === 'expense')?.total || 0;
  const incomeCount = currentAgg.find((r) => r._id === 'income')?.count || 0;
  const expenseCount = currentAgg.find((r) => r._id === 'expense')?.count || 0;

  const prevIncomePaise = prevAgg.find((r) => r._id === 'income')?.total || 0;
  const prevExpensePaise = prevAgg.find((r) => r._id === 'expense')?.total || 0;

  const balancePaise = totalIncomePaise - totalExpensePaise;
  const totalSavingsPaise = Math.max(0, balancePaise);
  const savingsRate = totalIncomePaise > 0 ? safePercent(balancePaise, totalIncomePaise) : 0;
  const expenseToIncomeRatio =
    totalIncomePaise > 0 ? safePercent(totalExpensePaise, totalIncomePaise) : 0;

  // Overall budget (prefer explicit overall budget, else sum of category budgets)
  const overallBudgetDoc = activeBudgets.find((b) => !b.categoryId);
  const categoryBudgetSum = activeBudgets
    .filter((b) => Boolean(b.categoryId))
    .reduce((sum, b) => sum + b.budgetAmount, 0);
  const monthlyBudgetPaise = overallBudgetDoc
    ? overallBudgetDoc.budgetAmount
    : categoryBudgetSum;

  const budgetRemainingPaise = monthlyBudgetPaise - totalExpensePaise;
  const budgetUtilisationPct =
    monthlyBudgetPaise > 0 ? safePercent(totalExpensePaise, monthlyBudgetPaise) : 0;

  // Build budget progress bars
  const catSpendMap = new Map(categoryAgg.map((c) => [String(c._id), c.total]));
  const budgetProgress = activeBudgets.map((b) => {
    const spentPaise = b.categoryId
      ? catSpendMap.get(String(b.categoryId._id || b.categoryId)) || 0
      : totalExpensePaise;
    const util = safePercent(spentPaise, b.budgetAmount);
    const statusInfo = computeBudgetStatus(util, b.alertThresholds);
    return {
      _id: b._id,
      name: b.name,
      categoryName: b.categoryId?.name || 'Overall',
      categoryColor: b.categoryId?.color || '#14213D',
      categoryId: b.categoryId?._id || null,
      budgetPaise: b.budgetAmount,
      budgetMajor: fromPaise(b.budgetAmount),
      spentPaise,
      spentMajor: fromPaise(spentPaise),
      remainingPaise: b.budgetAmount - spentPaise,
      remainingMajor: fromPaise(b.budgetAmount - spentPaise),
      utilisationPct: util,
      status: statusInfo.status,
      statusLabel: statusInfo.label,
      statusTone: statusInfo.tone,
    };
  });

  // Category-wise spending breakdown
  const categoryBreakdown = categoryAgg.map((c) => ({
    categoryId: c._id,
    name: c.category?.name || 'Other',
    icon: c.category?.icon || 'Tag',
    color: c.category?.color || '#64748B',
    totalPaise: c.total,
    totalMajor: fromPaise(c.total),
    count: c.count,
    percentage: safePercent(c.total, totalExpensePaise),
    formattedTotal: formatCurrency(c.total, currency),
  }));

  // Spending trend series with previous period overlay
  const currentSeriesMap = new Map(dailySeriesAgg.map((d) => [d._id, d.total]));
  const trend = [];
  if (period === 'this_year') {
    const year = start.getFullYear();
    for (let m = 0; m < 12; m += 1) {
      const mStart = new Date(year, m, 1);
      const mKey = `${year}-${String(m + 1).padStart(2, '0')}`;
      const label = mStart.toLocaleString('en-IN', { month: 'short' });
      const currentVal = dailySeriesAgg
        .filter((d) => d._id.startsWith(mKey))
        .reduce((a, d) => a + d.total, 0);
      const prevKey = `${year - 1}-${String(m + 1).padStart(2, '0')}`;
      const prevVal = prevDailySeriesAgg
        .filter((d) => d._id.startsWith(prevKey))
        .reduce((a, d) => a + d.total, 0);
      trend.push({
        label,
        date: mKey,
        current: fromPaise(currentVal),
        previous: fromPaise(prevVal),
      });
    }
  } else {
    const days = [];
    const cursor = new Date(start);
    const maxDays = Math.min(62, Math.ceil((end - start) / 86400000) + 1);
    for (let i = 0; i < maxDays; i += 1) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      days.push({
        key,
        label: cursor.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    const prevVals = prevDailySeriesAgg.map((d) => d.total);
    days.forEach((d, idx) => {
      const cur = currentSeriesMap.get(d.key) || 0;
      const prev = prevVals[idx] || 0;
      trend.push({
        label: d.label,
        date: d.key,
        current: fromPaise(cur),
        previous: fromPaise(prev),
      });
    });
  }

  // Savings goals progress
  const totalGoalTargetPaise = savingsGoals.reduce((a, g) => a + g.targetAmount, 0);
  const totalGoalSavedPaise = savingsGoals.reduce((a, g) => a + g.currentAmount, 0);
  const savingsGoalProgressPct = safePercent(totalGoalSavedPaise, totalGoalTargetPaise);

  // Financial health messages grounded strictly in actual transactions
  const healthMessages = [];
  if (totalIncomePaise === 0 && totalExpensePaise === 0) {
    healthMessages.push('Add your first income or expense to unlock personalized financial health metrics.');
  } else {
    if (monthlyBudgetPaise > 0) {
      if (totalExpensePaise <= monthlyBudgetPaise) {
        healthMessages.push(
          `Your spending is currently within your budget (${formatCurrency(budgetRemainingPaise, currency)} remaining).`
        );
      } else {
        healthMessages.push(
          `Your spending has exceeded your planned budget by ${formatCurrency(Math.abs(budgetRemainingPaise), currency)}.`
        );
      }
    }
    if (prevExpensePaise > 0 && totalExpensePaise > prevExpensePaise) {
      const incPct = safePercent(totalExpensePaise - prevExpensePaise, prevExpensePaise);
      healthMessages.push(`Total expenses are ${incPct}% higher than the previous period.`);
    } else if (prevExpensePaise > 0 && totalExpensePaise < prevExpensePaise) {
      const decPct = safePercent(prevExpensePaise - totalExpensePaise, prevExpensePaise);
      healthMessages.push(`You reduced spending by ${decPct}% compared to the previous period.`);
    }
    if (savingsRate >= 20) {
      healthMessages.push(`Strong savings rate of ${savingsRate}% for this period.`);
    } else if (totalIncomePaise > 0) {
      healthMessages.push(`Your current savings rate is ${savingsRate}%. Setting a weekly spending cap can help boost it.`);
    }
  }

  // Spending consistency score based on variance across active days
  const activeAmounts = dailySeriesAgg.map((d) => d.total);
  let consistencyScore = 100;
  if (activeAmounts.length >= 2) {
    const mean = activeAmounts.reduce((a, b) => a + b, 0) / activeAmounts.length;
    const variance =
      activeAmounts.reduce((a, b) => a + (b - mean) ** 2, 0) / activeAmounts.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
    consistencyScore = Math.max(20, Math.min(100, Math.round(100 - cv * 35)));
  } else if (activeAmounts.length === 0) {
    consistencyScore = 0;
  }

  const pctChange = (cur, prev) =>
    prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : cur > 0 ? 100 : 0;

  return {
    period,
    dateRange: { start, end, prevStart, prevEnd },
    overview: {
      totalIncomePaise,
      totalIncome: fromPaise(totalIncomePaise),
      incomeChangePct: pctChange(totalIncomePaise, prevIncomePaise),
      totalExpensePaise,
      totalExpenses: fromPaise(totalExpensePaise),
      expenseChangePct: pctChange(totalExpensePaise, prevExpensePaise),
      balancePaise,
      remainingBalance: fromPaise(balancePaise),
      totalSavingsPaise,
      totalSavings: fromPaise(totalSavingsPaise),
      monthlyBudgetPaise,
      monthlyBudget: fromPaise(monthlyBudgetPaise),
      budgetRemainingPaise,
      budgetRemaining: fromPaise(budgetRemainingPaise),
      budgetUtilisationPct,
      savingsRate,
      incomeCount,
      expenseCount,
    },
    trend,
    categoryBreakdown,
    recentTransactions: recentTx.map((t) => serializeTransaction(t, currency)),
    budgetProgress,
    upcomingRecurring: upcomingRecurring.map((r) => ({
      ...r,
      amountMajor: fromPaise(r.amount),
      formattedAmount: formatCurrency(r.amount, currency),
    })),
    financialHealth: {
      savingsRate,
      expenseToIncomeRatio,
      budgetUtilisationPct,
      spendingConsistency: consistencyScore,
      savingsGoalProgressPct,
      messages: healthMessages,
    },
  };
}

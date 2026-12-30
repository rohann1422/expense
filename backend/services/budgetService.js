import mongoose from 'mongoose';
import { Budget } from '../models/Budget.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/errors.js';
import { toPaise, fromPaise, safePercent, formatCurrency } from '../utils/money.js';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  startOfDay,
  endOfDay,
} from '../utils/dates.js';
import { verifyUserCategory } from './categoryService.js';
import { createNotification } from './notificationService.js';

export function computeBudgetStatus(utilisationPct, thresholds = [70, 85, 100]) {
  const sorted = [...thresholds].sort((a, b) => a - b);
  const warn = sorted[0] ?? 70;
  const near = sorted[1] ?? 85;
  const limit = sorted[sorted.length - 1] ?? 100;

  if (utilisationPct >= limit) return { status: 'exceeded', label: 'Exceeded', tone: 'danger' };
  if (utilisationPct >= near) return { status: 'near_limit', label: 'Near Limit', tone: 'danger' };
  if (utilisationPct >= warn) return { status: 'approaching_limit', label: 'Approaching Limit', tone: 'warning' };
  return { status: 'healthy', label: 'Healthy', tone: 'success' };
}

function resolvePeriodDates(periodType = 'monthly', startDate, endDate) {
  const now = new Date();
  if (periodType === 'weekly') {
    return {
      startDate: startDate ? startOfDay(startDate) : startOfWeek(now),
      endDate: endDate ? endOfDay(endDate) : endOfWeek(now),
    };
  }
  if (periodType === 'custom' && startDate && endDate) {
    const s = startOfDay(startDate);
    const e = endOfDay(endDate);
    if (e < s) throw new ApiError(400, 'Budget end date must be after start date.');
    return { startDate: s, endDate: e };
  }
  return {
    startDate: startDate ? startOfDay(startDate) : startOfMonth(now),
    endDate: endDate ? endOfDay(endDate) : endOfMonth(now),
  };
}

async function computeSpentForBudget(userId, budget) {
  const match = {
    userId: new mongoose.Types.ObjectId(userId),
    type: 'expense',
    transactionDate: { $gte: budget.startDate, $lte: budget.endDate },
  };
  if (budget.categoryId) {
    const catId = budget.categoryId._id || budget.categoryId;
    match.categoryId = new mongoose.Types.ObjectId(catId);
  }
  const agg = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  return {
    spentPaise: agg[0]?.total || 0,
    transactionCount: agg[0]?.count || 0,
  };
}

export async function listBudgets(userId, { includeInactive = false, currency = 'INR' } = {}) {
  const filter = { userId };
  if (!includeInactive) filter.isActive = true;

  const budgets = await Budget.find(filter)
    .populate('categoryId', 'name icon color type')
    .sort({ categoryId: 1, startDate: -1 })
    .lean();

  const enriched = await Promise.all(
    budgets.map(async (b) => {
      const { spentPaise, transactionCount } = await computeSpentForBudget(userId, b);
      const remainingPaise = b.budgetAmount - spentPaise;
      const utilisationPct = safePercent(spentPaise, b.budgetAmount);
      const statusInfo = computeBudgetStatus(utilisationPct, b.alertThresholds);

      return {
        ...b,
        budgetAmountMajor: fromPaise(b.budgetAmount),
        spentPaise,
        spentMajor: fromPaise(spentPaise),
        remainingPaise,
        remainingMajor: fromPaise(remainingPaise),
        overspentPaise: remainingPaise < 0 ? Math.abs(remainingPaise) : 0,
        overspentMajor: remainingPaise < 0 ? fromPaise(Math.abs(remainingPaise)) : 0,
        utilisationPct,
        transactionCount,
        status: statusInfo.status,
        statusLabel: statusInfo.label,
        statusTone: statusInfo.tone,
        formattedBudget: formatCurrency(b.budgetAmount, currency),
        formattedSpent: formatCurrency(spentPaise, currency),
        formattedRemaining: formatCurrency(Math.abs(remainingPaise), currency),
      };
    })
  );

  // Also build month-over-month comparison for category budgets
  const now = new Date();
  const prevStart = startOfMonth(new Date(now.getFullYear(), now.getMonth() - 1, 15));
  const prevEnd = endOfMonth(prevStart);

  const prevAgg = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type: 'expense',
        transactionDate: { $gte: prevStart, $lte: prevEnd },
      },
    },
    { $group: { _id: '$categoryId', total: { $sum: '$amount' } } },
  ]);
  const prevMap = new Map(prevAgg.map((r) => [String(r._id), r.total]));
  const prevTotal = prevAgg.reduce((a, r) => a + r.total, 0);

  return enriched.map((b) => {
    const prevSpentPaise = b.categoryId
      ? prevMap.get(String(b.categoryId._id || b.categoryId)) || 0
      : prevTotal;
    return {
      ...b,
      previousPeriodSpentPaise: prevSpentPaise,
      previousPeriodSpentMajor: fromPaise(prevSpentPaise),
      changeVsPreviousPct:
        prevSpentPaise > 0
          ? Math.round(((b.spentPaise - prevSpentPaise) / prevSpentPaise) * 1000) / 10
          : b.spentPaise > 0
            ? 100
            : 0,
    };
  });
}

export async function createBudget(userId, data) {
  if (data.categoryId) {
    await verifyUserCategory(userId, data.categoryId);
  }
  const { startDate, endDate } = resolvePeriodDates(
    data.periodType,
    data.startDate,
    data.endDate
  );

  // Prevent duplicate active budgets for same category and overlapping period
  const duplicate = await Budget.findOne({
    userId,
    categoryId: data.categoryId || null,
    periodType: data.periodType || 'monthly',
    isActive: true,
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  });
  if (duplicate) {
    throw new ApiError(
      409,
      'An active budget already exists for this category and period. Please edit the existing budget instead.'
    );
  }

  const budget = await Budget.create({
    userId,
    name: data.name,
    categoryId: data.categoryId || null,
    budgetAmount: toPaise(data.budgetAmount),
    periodType: data.periodType || 'monthly',
    startDate,
    endDate,
    alertThresholds: [...new Set(data.alertThresholds || [70, 85, 100])].sort((a, b) => a - b),
    isActive: true,
  });

  await checkBudgetAlertsForTransaction(userId, data.categoryId || null, new Date());
  return budget.populate('categoryId', 'name icon color type');
}

export async function updateBudget(userId, budgetId, data) {
  const budget = await Budget.findOne({ _id: budgetId, userId });
  if (!budget) throw new ApiError(404, 'Budget not found.');

  if (data.categoryId !== undefined && data.categoryId !== null) {
    await verifyUserCategory(userId, data.categoryId);
    budget.categoryId = data.categoryId;
  } else if (data.categoryId === null) {
    budget.categoryId = null;
  }

  if (data.name !== undefined) budget.name = data.name;
  if (data.budgetAmount !== undefined) budget.budgetAmount = toPaise(data.budgetAmount);
  if (data.periodType !== undefined) budget.periodType = data.periodType;
  if (data.startDate !== undefined) budget.startDate = startOfDay(data.startDate);
  if (data.endDate !== undefined) budget.endDate = endOfDay(data.endDate);
  if (data.alertThresholds !== undefined) {
    budget.alertThresholds = [...new Set(data.alertThresholds)].sort((a, b) => a - b);
  }
  if (data.isActive !== undefined) budget.isActive = data.isActive;

  if (budget.endDate < budget.startDate) {
    throw new ApiError(400, 'End date must be after start date.');
  }

  await budget.save();
  return budget.populate('categoryId', 'name icon color type');
}

export async function deleteBudget(userId, budgetId) {
  const deleted = await Budget.findOneAndDelete({ _id: budgetId, userId });
  if (!deleted) throw new ApiError(404, 'Budget not found.');
  return { deleted: true };
}

/**
 * Evaluate active budgets affected by an expense and emit deduplicated alerts at 70%, 85%, 100% (configurable).
 */
export async function checkBudgetAlertsForTransaction(userId, categoryId, txDate, currency = 'INR') {
  const date = new Date(txDate || Date.now());
  const categoryFilter = categoryId ? [null, categoryId] : [null];

  const budgets = await Budget.find({
    userId,
    isActive: true,
    categoryId: { $in: categoryFilter },
    startDate: { $lte: date },
    endDate: { $gte: date },
  }).populate('categoryId', 'name');

  for (const b of budgets) {
    const { spentPaise } = await computeSpentForBudget(userId, b);
    const pct = safePercent(spentPaise, b.budgetAmount);
    const thresholds = [...(b.alertThresholds || [70, 85, 100])].sort((a, b2) => b2 - a);
    const hit = thresholds.find((t) => pct >= t);
    if (!hit) continue;

    const label = b.categoryId?.name || 'Overall';
    const isExceeded = hit >= 100 || pct >= 100;
    const periodTag = `${b.startDate.toISOString().slice(0, 10)}_${b.endDate.toISOString().slice(0, 10)}`;

    await createNotification({
      userId,
      type: isExceeded ? 'budget_exceeded' : 'budget_warning',
      title: isExceeded
        ? `${label} budget exceeded`
        : `${label} budget reached ${hit}%`,
      message: isExceeded
        ? `You have spent ${formatCurrency(spentPaise, currency)} of your ${formatCurrency(b.budgetAmount, currency)} "${b.name}" budget (${pct}%).`
        : `You have used ${pct}% (${formatCurrency(spentPaise, currency)}) of your ${formatCurrency(b.budgetAmount, currency)} "${b.name}" budget.`,
      relatedEntityId: b._id,
      relatedEntityType: 'Budget',
      dedupeKey: `budget_${b._id}_${periodTag}_${hit}`,
      sendEmailIfEnabled: isExceeded,
    });
  }
}

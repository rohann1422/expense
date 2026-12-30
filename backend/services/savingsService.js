import { SavingsGoal } from '../models/SavingsGoal.js';
import { ApiError } from '../utils/errors.js';
import { toPaise, fromPaise, safePercent, formatCurrency } from '../utils/money.js';
import { createNotification } from './notificationService.js';

function enrichGoal(goal, currency = 'INR') {
  const remainingPaise = Math.max(0, goal.targetAmount - goal.currentAmount);
  const progressPct = Math.min(100, safePercent(goal.currentAmount, goal.targetAmount));

  let monthsRemaining = null;
  let requiredMonthlyPaise = 0;
  let estimatedCompletionDate = null;

  if (goal.targetDate && remainingPaise > 0) {
    const now = new Date();
    const target = new Date(goal.targetDate);
    const diffMs = target.getTime() - now.getTime();
    monthsRemaining = Math.max(1, Math.ceil(diffMs / (30.44 * 24 * 60 * 60 * 1000)));
    requiredMonthlyPaise = Math.ceil(remainingPaise / monthsRemaining);
  }

  // Estimate completion date based on actual contribution pace
  if (remainingPaise <= 0) {
    estimatedCompletionDate = new Date();
  } else if (goal.contributions && goal.contributions.length > 0) {
    const sorted = [...goal.contributions].sort((a, b) => new Date(a.date) - new Date(b.date));
    const firstDate = new Date(sorted[0].date);
    const daysElapsed = Math.max(1, (Date.now() - firstDate.getTime()) / (24 * 60 * 60 * 1000));
    const netSaved = sorted.reduce(
      (acc, c) => acc + (c.type === 'withdrawal' ? -c.amount : c.amount),
      0
    );
    const monthlyPace = netSaved > 0 ? (netSaved / daysElapsed) * 30.44 : 0;
    if (monthlyPace > 0) {
      const monthsNeeded = remainingPaise / monthlyPace;
      estimatedCompletionDate = new Date(
        Date.now() + Math.min(monthsNeeded, 240) * 30.44 * 24 * 60 * 60 * 1000
      );
    }
  }

  return {
    ...goal,
    targetAmountMajor: fromPaise(goal.targetAmount),
    currentAmountMajor: fromPaise(goal.currentAmount),
    remainingPaise,
    remainingMajor: fromPaise(remainingPaise),
    progressPct,
    monthsRemaining,
    requiredMonthlyPaise,
    requiredMonthlyMajor: fromPaise(requiredMonthlyPaise),
    estimatedCompletionDate,
    formattedTarget: formatCurrency(goal.targetAmount, currency),
    formattedCurrent: formatCurrency(goal.currentAmount, currency),
    formattedRemaining: formatCurrency(remainingPaise, currency),
    formattedRequiredMonthly: formatCurrency(requiredMonthlyPaise, currency),
  };
}

export async function listSavingsGoals(userId, currency = 'INR') {
  const goals = await SavingsGoal.find({ userId })
    .sort({ status: 1, priority: -1, createdAt: -1 })
    .lean();
  const enriched = goals.map((g) => enrichGoal(g, currency));
  const totalTargetPaise = goals.reduce((a, g) => a + g.targetAmount, 0);
  const totalSavedPaise = goals.reduce((a, g) => a + g.currentAmount, 0);

  return {
    items: enriched,
    summary: {
      totalTargetPaise,
      totalTargetMajor: fromPaise(totalTargetPaise),
      totalSavedPaise,
      totalSavedMajor: fromPaise(totalSavedPaise),
      overallProgressPct: safePercent(totalSavedPaise, totalTargetPaise),
      activeCount: goals.filter((g) => g.status === 'active').length,
      completedCount: goals.filter((g) => g.status === 'completed').length,
    },
  };
}

export async function createSavingsGoal(userId, data, currency = 'INR') {
  const targetPaise = toPaise(data.targetAmount);
  const currentPaise = toPaise(data.currentAmount || 0);
  const status = currentPaise >= targetPaise ? 'completed' : 'active';

  const contributions =
    currentPaise > 0
      ? [{ amount: currentPaise, type: 'deposit', note: 'Initial savings', date: new Date() }]
      : [];

  const goal = await SavingsGoal.create({
    userId,
    goalName: data.goalName,
    targetAmount: targetPaise,
    currentAmount: currentPaise,
    targetDate: data.targetDate ? new Date(data.targetDate) : null,
    priority: data.priority || 'medium',
    status,
    description: data.description || '',
    icon: data.icon || 'Target',
    color: data.color || '#10B981',
    contributions,
  });

  return enrichGoal(goal.toObject(), currency);
}

export async function updateSavingsGoal(userId, goalId, data, currency = 'INR') {
  const goal = await SavingsGoal.findOne({ _id: goalId, userId });
  if (!goal) throw new ApiError(404, 'Savings goal not found.');

  if (data.goalName !== undefined) goal.goalName = data.goalName;
  if (data.targetAmount !== undefined) goal.targetAmount = toPaise(data.targetAmount);
  if (data.currentAmount !== undefined) goal.currentAmount = toPaise(data.currentAmount);
  if (data.targetDate !== undefined) {
    goal.targetDate = data.targetDate ? new Date(data.targetDate) : null;
  }
  if (data.priority !== undefined) goal.priority = data.priority;
  if (data.description !== undefined) goal.description = data.description;
  if (data.icon !== undefined) goal.icon = data.icon;
  if (data.color !== undefined) goal.color = data.color;
  if (data.status !== undefined) goal.status = data.status;

  if (goal.currentAmount >= goal.targetAmount && goal.status === 'active') {
    goal.status = 'completed';
  }
  await goal.save();
  return enrichGoal(goal.toObject(), currency);
}

export async function deleteSavingsGoal(userId, goalId) {
  const deleted = await SavingsGoal.findOneAndDelete({ _id: goalId, userId });
  if (!deleted) throw new ApiError(404, 'Savings goal not found.');
  return { deleted: true };
}

/**
 * Atomic deposit or withdrawal on a savings goal.
 * Does NOT create an expense transaction (savings allocations are kept distinct).
 */
export async function addGoalContribution(userId, goalId, data, currency = 'INR') {
  const amountPaise = toPaise(data.amount);
  const type = data.type || 'deposit';
  const entry = {
    amount: amountPaise,
    type,
    note: data.note || (type === 'deposit' ? 'Goal contribution' : 'Goal withdrawal'),
    date: data.date ? new Date(data.date) : new Date(),
  };

  let updated;
  if (type === 'withdrawal') {
    updated = await SavingsGoal.findOneAndUpdate(
      { _id: goalId, userId, currentAmount: { $gte: amountPaise } },
      {
        $inc: { currentAmount: -amountPaise },
        $push: { contributions: entry },
      },
      { new: true }
    );
    if (!updated) {
      const exists = await SavingsGoal.exists({ _id: goalId, userId });
      if (!exists) throw new ApiError(404, 'Savings goal not found.');
      throw new ApiError(400, 'Insufficient saved amount for this withdrawal.');
    }
    if (updated.currentAmount < updated.targetAmount && updated.status === 'completed') {
      updated.status = 'active';
      await updated.save();
    }
  } else {
    updated = await SavingsGoal.findOneAndUpdate(
      { _id: goalId, userId },
      {
        $inc: { currentAmount: amountPaise },
        $push: { contributions: entry },
      },
      { new: true }
    );
    if (!updated) throw new ApiError(404, 'Savings goal not found.');

    const pct = safePercent(updated.currentAmount, updated.targetAmount);
    if (updated.currentAmount >= updated.targetAmount && updated.status !== 'completed') {
      updated.status = 'completed';
      await updated.save();
      await createNotification({
        userId,
        type: 'savings_milestone',
        title: `Savings goal achieved: ${updated.goalName}`,
        message: `Congratulations! You reached ${formatCurrency(updated.currentAmount, currency)} for "${updated.goalName}".`,
        relatedEntityId: updated._id,
        relatedEntityType: 'SavingsGoal',
        dedupeKey: `goal_${updated._id}_100`,
        sendEmailIfEnabled: true,
      });
    } else if (pct >= 50) {
      await createNotification({
        userId,
        type: 'savings_milestone',
        title: `Halfway to ${updated.goalName}!`,
        message: `You've saved ${pct}% (${formatCurrency(updated.currentAmount, currency)}) toward your ${formatCurrency(updated.targetAmount, currency)} goal.`,
        relatedEntityId: updated._id,
        relatedEntityType: 'SavingsGoal',
        dedupeKey: `goal_${updated._id}_50`,
      });
    }
  }

  return enrichGoal(updated.toObject(), currency);
}

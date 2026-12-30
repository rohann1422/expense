import mongoose from 'mongoose';
import { PurchaseDecision } from '../models/PurchaseDecision.js';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { ApiError } from '../utils/errors.js';
import { toPaise, fromPaise, safePercent, formatCurrency } from '../utils/money.js';
import { startOfMonth, endOfMonth } from '../utils/dates.js';
import { verifyUserCategory } from './categoryService.js';

export async function evaluatePurchase(userId, data, currency = 'INR') {
  const uid = new mongoose.Types.ObjectId(userId);
  const category = await verifyUserCategory(userId, data.categoryId);
  const amountPaise = toPaise(data.amount);

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const [totalsAgg, catAgg, budgets] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId: uid, transactionDate: { $gte: monthStart, $lte: monthEnd } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: uid,
          type: 'expense',
          categoryId: new mongoose.Types.ObjectId(data.categoryId),
          transactionDate: { $gte: monthStart, $lte: monthEnd },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Budget.find({
      userId: uid,
      isActive: true,
      startDate: { $lte: monthEnd },
      endDate: { $gte: monthStart },
    }).lean(),
  ]);

  const monthlyIncomePaise = totalsAgg.find((t) => t._id === 'income')?.total || 0;
  const monthlyExpensesPaise = totalsAgg.find((t) => t._id === 'expense')?.total || 0;
  const categorySpentPaise = catAgg[0]?.total || 0;

  const overallBudget = budgets.find((b) => !b.categoryId);
  const categoryBudget = budgets.find(
    (b) => b.categoryId && String(b.categoryId) === String(data.categoryId)
  );

  // Use user-supplied available budget if provided, else derive from overall budget, else from net balance
  let remainingMonthlyBudgetPaise;
  if (data.availableMonthlyBudget !== null && data.availableMonthlyBudget !== undefined) {
    remainingMonthlyBudgetPaise = toPaise(data.availableMonthlyBudget);
  } else if (overallBudget) {
    remainingMonthlyBudgetPaise = overallBudget.budgetAmount - monthlyExpensesPaise;
  } else {
    remainingMonthlyBudgetPaise = monthlyIncomePaise - monthlyExpensesPaise;
  }

  const projectedRemainingBudgetPaise = remainingMonthlyBudgetPaise - amountPaise;
  const exceedsRemainingBudget = amountPaise > remainingMonthlyBudgetPaise;
  const overagePaise = exceedsRemainingBudget ? amountPaise - remainingMonthlyBudgetPaise : 0;

  const categoryBudgetPaise = categoryBudget?.budgetAmount || 0;
  const categoryUtilisationBefore =
    categoryBudgetPaise > 0 ? safePercent(categorySpentPaise, categoryBudgetPaise) : 0;
  const categoryUtilisationAfter =
    categoryBudgetPaise > 0
      ? safePercent(categorySpentPaise + amountPaise, categoryBudgetPaise)
      : 0;
  const exceedsCategoryBudget = categoryBudgetPaise > 0 && categoryUtilisationAfter > 100;

  // Compute decision score (0–100)
  let score = 50;
  if (data.isNecessary) score += 25;
  if (data.isPlanned) score += 18;
  if (!data.canWait) score += 10;
  if (data.canWait && !data.isNecessary) score -= 10;

  if (exceedsRemainingBudget) {
    score -= 38;
  } else if (remainingMonthlyBudgetPaise > 0) {
    const shareOfRemaining = amountPaise / remainingMonthlyBudgetPaise;
    if (shareOfRemaining > 0.7) score -= 18;
    else if (shareOfRemaining < 0.25) score += 15;
  }

  if (exceedsCategoryBudget) score -= 22;
  score = Math.max(0, Math.min(100, score));

  let recommendation;
  let recommendationText;
  const suggestions = [];

  if (score >= 65 && !exceedsRemainingBudget) {
    recommendation = 'good_to_buy';
    recommendationText = `Good to Buy. This ${formatCurrency(amountPaise, currency)} purchase fits within your remaining budget, leaving ${formatCurrency(projectedRemainingBudgetPaise, currency)} available.`;
    suggestions.push('Record the transaction after buying to keep your budget accurate.');
    if (!data.isPlanned) {
      suggestions.push('Consider marking this purchase so your monthly trends stay easy to review.');
    }
  } else if (exceedsRemainingBudget && !data.isNecessary) {
    recommendation = 'avoid_for_now';
    recommendationText = `Avoid for Now. This purchase exceeds your remaining monthly budget by ${formatCurrency(overagePaise, currency)} and is marked as non-essential.`;
    suggestions.push('Wait until your next salary or income arrives before reconsidering.');
    suggestions.push('Compare lower-cost alternatives or check if you already own something similar.');
    suggestions.push('Review your active savings goals before dipping into reserved money.');
  } else {
    recommendation = 'consider_waiting';
    recommendationText = exceedsRemainingBudget
      ? `Consider Waiting. This purchase exceeds your remaining monthly budget by ${formatCurrency(overagePaise, currency)}.`
      : `Consider Waiting. While affordable, this purchase uses a large portion of your remaining budget (${formatCurrency(projectedRemainingBudgetPaise, currency)} left afterwards).`;
    suggestions.push('Wait 24–48 hours before purchasing to avoid impulse spending.');
    suggestions.push('Compare alternatives or wait for a planned sale.');
    suggestions.push('Check your savings goal progress before deciding.');
    suggestions.push('Revisit the purchase after your next income.');
  }

  if (exceedsCategoryBudget) {
    suggestions.push(
      `This will push your ${category.name} budget utilisation from ${categoryUtilisationBefore}% to ${categoryUtilisationAfter}%.`
    );
  }

  const evaluationDetails = {
    remainingMonthlyBudgetPaise,
    projectedRemainingBudgetPaise,
    categoryBudgetPaise,
    categorySpentPaise,
    categoryUtilisationBefore,
    categoryUtilisationAfter,
    savingsImpactPaise: amountPaise,
    monthlyIncomePaise,
    monthlyExpensesPaise,
    exceedsRemainingBudget,
    exceedsCategoryBudget,
    overagePaise,
    score,
  };

  let savedDoc = null;
  if (data.saveDecision !== false) {
    savedDoc = await PurchaseDecision.create({
      userId,
      productName: data.productName,
      amount: amountPaise,
      categoryId: data.categoryId,
      isNecessary: Boolean(data.isNecessary),
      isPlanned: Boolean(data.isPlanned),
      canWait: data.canWait !== false,
      availableMonthlyBudget:
        data.availableMonthlyBudget !== null && data.availableMonthlyBudget !== undefined
          ? toPaise(data.availableMonthlyBudget)
          : null,
      notes: data.notes || '',
      recommendation,
      recommendationText,
      evaluationDetails,
      suggestions,
      decisionStatus: 'pending',
    });
    savedDoc = await savedDoc.populate('categoryId', 'name icon color');
  }

  return {
    ...(savedDoc ? savedDoc.toObject() : {}),
    productName: data.productName,
    amountMajor: fromPaise(amountPaise),
    formattedAmount: formatCurrency(amountPaise, currency),
    categoryName: category.name,
    recommendation,
    recommendationText,
    suggestions,
    evaluationDetails: {
      ...evaluationDetails,
      remainingMonthlyBudgetMajor: fromPaise(remainingMonthlyBudgetPaise),
      projectedRemainingBudgetMajor: fromPaise(projectedRemainingBudgetPaise),
      categoryBudgetMajor: fromPaise(categoryBudgetPaise),
      categorySpentMajor: fromPaise(categorySpentPaise),
      savingsImpactMajor: fromPaise(amountPaise),
      overageMajor: fromPaise(overagePaise),
    },
    disclaimer:
      'This recommendation is generated from your recorded budget and transaction data for informational guidance only, not professional financial advice.',
  };
}

export async function listPurchaseDecisions(userId, currency = 'INR') {
  const items = await PurchaseDecision.find({ userId })
    .populate('categoryId', 'name icon color')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return items.map((d) => ({
    ...d,
    amountMajor: fromPaise(d.amount),
    formattedAmount: formatCurrency(d.amount, currency),
  }));
}

export async function getPurchaseDecisionById(userId, id, currency = 'INR') {
  const doc = await PurchaseDecision.findOne({ _id: id, userId })
    .populate('categoryId', 'name icon color')
    .lean();
  if (!doc) throw new ApiError(404, 'Purchase evaluation not found.');
  return {
    ...doc,
    amountMajor: fromPaise(doc.amount),
    formattedAmount: formatCurrency(doc.amount, currency),
  };
}

export async function updatePurchaseDecisionStatus(userId, id, decisionStatus) {
  const doc = await PurchaseDecision.findOneAndUpdate(
    { _id: id, userId },
    { $set: { decisionStatus } },
    { new: true }
  ).populate('categoryId', 'name icon color');
  if (!doc) throw new ApiError(404, 'Purchase evaluation not found.');
  return doc;
}

export async function deletePurchaseDecision(userId, id) {
  const deleted = await PurchaseDecision.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw new ApiError(404, 'Purchase evaluation not found.');
  return { deleted: true };
}

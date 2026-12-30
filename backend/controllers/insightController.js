import { asyncHandler } from '../utils/errors.js';
import * as insightService from '../services/insightService.js';

export const getInsights = asyncHandler(async (req, res) => {
  const data = await insightService.generateSpendingInsights(
    req.userId,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data });
});

export const getSpendingPatterns = asyncHandler(async (req, res) => {
  const data = await insightService.generateSpendingInsights(
    req.userId,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({
    success: true,
    data: {
      periodKey: data.periodKey,
      hasData: data.hasData,
      patterns: data.patterns,
      reviewTransactions: data.reviewTransactions,
    },
  });
});

export const getCategoryComparison = asyncHandler(async (req, res) => {
  const months = Math.min(12, Math.max(2, Number(req.query.months) || 3));
  const data = await insightService.getCategoryComparison(
    req.userId,
    months,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data });
});

export const askAssistant = asyncHandler(async (req, res) => {
  const data = await insightService.askFinancialAssistant(
    req.userId,
    req.body.question,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data });
});

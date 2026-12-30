import { asyncHandler } from '../utils/errors.js';
import * as analyticsService from '../services/analyticsService.js';

export const monthly = asyncHandler(async (req, res) => {
  const data = await analyticsService.getMonthlyAnalytics(
    req.userId,
    req.query.year,
    req.query.month,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data });
});

export const yearly = asyncHandler(async (req, res) => {
  const data = await analyticsService.getYearlyAnalytics(req.userId, req.query.year);
  res.status(200).json({ success: true, data });
});

export const category = asyncHandler(async (req, res) => {
  const data = await analyticsService.getCategoryAnalytics(
    req.userId,
    req.query.startDate,
    req.query.endDate
  );
  res.status(200).json({ success: true, data });
});

export const incomeExpense = asyncHandler(async (req, res) => {
  const months = Math.min(24, Math.max(3, Number(req.query.months) || 6));
  const data = await analyticsService.getIncomeExpenseAnalytics(req.userId, months);
  res.status(200).json({ success: true, data });
});

export const calendar = asyncHandler(async (req, res) => {
  const data = await analyticsService.getCalendarData(
    req.userId,
    req.query.year,
    req.query.month
  );
  res.status(200).json({ success: true, data });
});

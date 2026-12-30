import { asyncHandler } from '../utils/errors.js';
import * as budgetService from '../services/budgetService.js';

export const list = asyncHandler(async (req, res) => {
  const items = await budgetService.listBudgets(req.userId, {
    includeInactive: req.query.includeInactive === 'true',
    currency: req.user.preferredCurrency || 'INR',
  });
  res.status(200).json({ success: true, data: items });
});

export const create = asyncHandler(async (req, res) => {
  const item = await budgetService.createBudget(req.userId, req.body);
  res.status(201).json({ success: true, message: 'Budget created successfully.', data: item });
});

export const update = asyncHandler(async (req, res) => {
  const item = await budgetService.updateBudget(req.userId, req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Budget updated successfully.', data: item });
});

export const remove = asyncHandler(async (req, res) => {
  await budgetService.deleteBudget(req.userId, req.params.id);
  res.status(200).json({ success: true, message: 'Budget deleted successfully.' });
});

import { asyncHandler } from '../utils/errors.js';
import * as savingsService from '../services/savingsService.js';

export const list = asyncHandler(async (req, res) => {
  const data = await savingsService.listSavingsGoals(
    req.userId,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data });
});

export const create = asyncHandler(async (req, res) => {
  const item = await savingsService.createSavingsGoal(
    req.userId,
    req.body,
    req.user.preferredCurrency || 'INR'
  );
  res.status(201).json({ success: true, message: 'Savings goal created.', data: item });
});

export const update = asyncHandler(async (req, res) => {
  const item = await savingsService.updateSavingsGoal(
    req.userId,
    req.params.id,
    req.body,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, message: 'Savings goal updated.', data: item });
});

export const remove = asyncHandler(async (req, res) => {
  await savingsService.deleteSavingsGoal(req.userId, req.params.id);
  res.status(200).json({ success: true, message: 'Savings goal deleted.' });
});

export const contribute = asyncHandler(async (req, res) => {
  const item = await savingsService.addGoalContribution(
    req.userId,
    req.params.id,
    req.body,
    req.user.preferredCurrency || 'INR'
  );
  const verb = req.body.type === 'withdrawal' ? 'withdrawn from' : 'added to';
  res.status(200).json({
    success: true,
    message: `Amount ${verb} "${item.goalName}".`,
    data: item,
  });
});

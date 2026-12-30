import { asyncHandler } from '../utils/errors.js';
import * as recurringService from '../services/recurringService.js';

export const list = asyncHandler(async (req, res) => {
  const data = await recurringService.listRecurringTransactions(
    req.userId,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data });
});

export const create = asyncHandler(async (req, res) => {
  const item = await recurringService.createRecurringTransaction(
    req.userId,
    req.body,
    req.user.preferredCurrency || 'INR'
  );
  res.status(201).json({
    success: true,
    message: 'Recurring transaction scheduled.',
    data: item,
  });
});

export const update = asyncHandler(async (req, res) => {
  const item = await recurringService.updateRecurringTransaction(
    req.userId,
    req.params.id,
    req.body,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({
    success: true,
    message: 'Recurring transaction updated.',
    data: item,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await recurringService.deleteRecurringTransaction(req.userId, req.params.id);
  res.status(200).json({ success: true, message: 'Recurring transaction deleted.' });
});

export const processDue = asyncHandler(async (req, res) => {
  const result = await recurringService.processDueRecurringTransactions({
    userId: req.userId,
  });
  res.status(200).json({
    success: true,
    message: `Processed ${result.createdCount} due transaction(s).`,
    data: result,
  });
});

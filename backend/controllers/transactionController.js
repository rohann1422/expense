import { asyncHandler } from '../utils/errors.js';
import * as transactionService from '../services/transactionService.js';

export const list = asyncHandler(async (req, res) => {
  const data = await transactionService.listTransactions(
    req.userId,
    req.query,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data });
});

export const getOne = asyncHandler(async (req, res) => {
  const item = await transactionService.getTransactionById(
    req.userId,
    req.params.id,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data: item });
});

export const create = asyncHandler(async (req, res) => {
  const item = await transactionService.createTransaction(
    req.userId,
    req.body,
    req.file || null,
    req.user.preferredCurrency || 'INR',
    req
  );
  res.status(201).json({
    success: true,
    message: `${item.type === 'income' ? 'Income' : 'Expense'} recorded successfully.`,
    data: item,
  });
});

export const update = asyncHandler(async (req, res) => {
  const item = await transactionService.updateTransaction(
    req.userId,
    req.params.id,
    req.body,
    req.file || null,
    req.user.preferredCurrency || 'INR',
    req
  );
  res.status(200).json({
    success: true,
    message: 'Transaction updated successfully.',
    data: item,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await transactionService.deleteTransaction(req.userId, req.params.id, req);
  res.status(200).json({ success: true, message: 'Transaction deleted successfully.' });
});

export const summary = asyncHandler(async (req, res) => {
  const data = await transactionService.getDashboardSummary(req.userId, {
    period: req.query.period || 'this_month',
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    currency: req.user.preferredCurrency || 'INR',
  });
  res.status(200).json({ success: true, data });
});

import { asyncHandler } from '../utils/errors.js';
import * as transactionService from '../services/transactionService.js';
import * as recurringService from '../services/recurringService.js';
import { startOfMonth, endOfMonth, startOfYear, endOfYear } from '../utils/dates.js';
import { fromPaise } from '../utils/money.js';
import { Transaction } from '../models/Transaction.js';
import mongoose from 'mongoose';

export const list = asyncHandler(async (req, res) => {
  const currency = req.user.preferredCurrency || 'INR';
  const data = await transactionService.listTransactions(
    req.userId,
    { ...req.query, type: 'income' },
    currency
  );

  const uid = new mongoose.Types.ObjectId(req.userId);
  const now = new Date();
  const [monthlyAgg, yearlyAgg] = await Promise.all([
    Transaction.aggregate([
      {
        $match: {
          userId: uid,
          type: 'income',
          transactionDate: { $gte: startOfMonth(now), $lte: endOfMonth(now) },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: uid,
          type: 'income',
          transactionDate: { $gte: startOfYear(now), $lte: endOfYear(now) },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      ...data,
      summary: {
        monthlyIncomePaise: monthlyAgg[0]?.total || 0,
        monthlyIncome: fromPaise(monthlyAgg[0]?.total || 0),
        yearlyIncomePaise: yearlyAgg[0]?.total || 0,
        yearlyIncome: fromPaise(yearlyAgg[0]?.total || 0),
      },
    },
  });
});

export const create = asyncHandler(async (req, res) => {
  const currency = req.user.preferredCurrency || 'INR';
  const category = req.body.categoryId
    ? { _id: req.body.categoryId }
    : await transactionService.resolveIncomeCategory(req.userId, req.body.source);

  const tx = await transactionService.createTransaction(
    req.userId,
    {
      title: req.body.title,
      type: 'income',
      amount: req.body.amount,
      categoryId: String(category._id),
      source: req.body.source || 'Salary',
      merchant: req.body.source || 'Salary',
      paymentMethod: req.body.paymentMethod || 'Net Banking',
      description: req.body.description || '',
      transactionDate: req.body.transactionDate,
      spendingClassification: 'essential',
      tags: req.body.isRecurring ? ['recurring', 'income'] : ['income'],
    },
    null,
    currency,
    req
  );

  if (req.body.isRecurring) {
    await recurringService.createRecurringTransaction(
      req.userId,
      {
        title: req.body.title,
        amount: req.body.amount,
        type: 'income',
        categoryId: String(category._id),
        paymentMethod: req.body.paymentMethod || 'Net Banking',
        merchant: req.body.source || 'Salary',
        description: req.body.description || '',
        frequency: req.body.frequency || 'monthly',
        startDate: req.body.transactionDate,
      },
      currency
    );
  }

  res.status(201).json({
    success: true,
    message: 'Income recorded successfully.',
    data: tx,
  });
});

export const update = asyncHandler(async (req, res) => {
  const payload = { ...req.body, type: 'income' };
  if (req.body.source) payload.merchant = req.body.source;
  const tx = await transactionService.updateTransaction(
    req.userId,
    req.params.id,
    payload,
    null,
    req.user.preferredCurrency || 'INR',
    req
  );
  res.status(200).json({ success: true, message: 'Income updated successfully.', data: tx });
});

export const remove = asyncHandler(async (req, res) => {
  await transactionService.deleteTransaction(req.userId, req.params.id, req);
  res.status(200).json({ success: true, message: 'Income deleted successfully.' });
});

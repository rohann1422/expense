import mongoose from 'mongoose';
import {
  PAYMENT_METHODS,
  SPENDING_CLASSIFICATIONS,
  INCOME_SOURCES,
} from '../config/constants.js';

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
      index: true,
    },
    // Integer minor units (paise) — avoids floating-point rounding bugs
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Amount must be stored as integer minor units (paise)',
      },
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'UPI',
    },
    merchant: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    source: {
      type: String,
      enum: [...INCOME_SOURCES, ''],
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 600,
    },
    transactionDate: {
      type: Date,
      required: true,
      index: true,
    },
    spendingClassification: {
      type: String,
      enum: SPENDING_CLASSIFICATIONS,
      default: 'essential',
    },
    tags: {
      type: [String],
      default: [],
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    receiptPublicId: {
      type: String,
      default: '',
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecurringTransaction',
      default: null,
    },
    recurringOccurrenceKey: {
      type: String,
      default: undefined,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, transactionDate: -1 });
transactionSchema.index({ userId: 1, type: 1, transactionDate: -1 });
transactionSchema.index({ userId: 1, categoryId: 1, transactionDate: -1 });
// Hard database-level idempotency guarantee for recurring transactions
transactionSchema.index(
  { recurringTransactionId: 1, recurringOccurrenceKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      recurringTransactionId: { $type: 'objectId' },
      recurringOccurrenceKey: { $type: 'string' },
    },
  }
);

export const Transaction = mongoose.model(
  'Transaction',
  transactionSchema,
  'transactions'
);

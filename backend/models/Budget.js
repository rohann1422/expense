import mongoose from 'mongoose';
import { DEFAULT_ALERT_THRESHOLDS } from '../config/constants.js';

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    // null represents an overall (all-categories) budget
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    // Integer paise
    budgetAmount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Budget amount must be integer minor units (paise)',
      },
    },
    periodType: {
      type: String,
      enum: ['monthly', 'weekly', 'custom'],
      default: 'monthly',
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    alertThresholds: {
      type: [Number],
      default: DEFAULT_ALERT_THRESHOLDS,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

budgetSchema.index({ userId: 1, isActive: 1, startDate: 1, endDate: 1 });
budgetSchema.index({ userId: 1, categoryId: 1, periodType: 1, isActive: 1 });

export const Budget = mongoose.model('Budget', budgetSchema, 'budgets');

import mongoose from 'mongoose';
import { GOAL_PRIORITIES } from '../config/constants.js';

const contributionSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger },
    },
    type: {
      type: String,
      enum: ['deposit', 'withdrawal'],
      default: 'deposit',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const savingsGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    goalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    targetAmount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Target amount must be integer minor units (paise)',
      },
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Current amount must be integer minor units (paise)',
      },
    },
    targetDate: {
      type: Date,
      default: null,
    },
    priority: {
      type: String,
      enum: GOAL_PRIORITIES,
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'paused'],
      default: 'active',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    icon: {
      type: String,
      default: 'Target',
    },
    color: {
      type: String,
      default: '#10B981',
    },
    contributions: {
      type: [contributionSchema],
      default: [],
    },
  },
  { timestamps: true }
);

savingsGoalSchema.index({ userId: 1, status: 1 });

export const SavingsGoal = mongoose.model(
  'SavingsGoal',
  savingsGoalSchema,
  'savings_goals'
);

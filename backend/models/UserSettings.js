import mongoose from 'mongoose';
import {
  DEFAULT_ALERT_THRESHOLDS,
  DEFAULT_SMALL_TRANSACTION_THRESHOLD_PAISE,
} from '../config/constants.js';

const userSettingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'light',
    },
    currency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'],
      default: 'INR',
    },
    dateFormat: {
      type: String,
      enum: ['DD/MM/YYYY', 'DD MMM YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY'],
      default: 'DD MMM YYYY',
    },
    budgetAlertThresholds: {
      type: [Number],
      default: DEFAULT_ALERT_THRESHOLDS,
    },
    smallTransactionThresholdPaise: {
      type: Number,
      default: DEFAULT_SMALL_TRANSACTION_THRESHOLD_PAISE,
      min: 100,
    },
    notificationPreferences: {
      emailNotifications: { type: Boolean, default: true },
      budgetAlerts: { type: Boolean, default: true },
      spendingAlerts: { type: Boolean, default: true },
      recurringReminders: { type: Boolean, default: true },
      savingsMilestones: { type: Boolean, default: true },
      monthlyReports: { type: Boolean, default: true },
    },
    aiInsightsEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const UserSettings = mongoose.model(
  'UserSettings',
  userSettingsSchema,
  'user_settings'
);

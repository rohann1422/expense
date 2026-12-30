import mongoose from 'mongoose';

const financialInsightSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    insightType: {
      type: String,
      enum: [
        'high_spending',
        'small_transactions',
        'food_delivery',
        'repeated_shopping',
        'high_entertainment',
        'repeated_subscriptions',
        'spending_spike',
        'budget_exceeded',
        'budget_warning',
        'savings_positive',
        'ai_summary',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      maxlength: 600,
    },
    severity: {
      type: String,
      enum: ['info', 'positive', 'warning', 'danger'],
      default: 'info',
    },
    metrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    periodKey: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      enum: ['rule_engine', 'ai'],
      default: 'rule_engine',
    },
    isDismissed: {
      type: Boolean,
      default: false,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

financialInsightSchema.index({ userId: 1, periodKey: 1, insightType: 1 });

export const FinancialInsight = mongoose.model(
  'FinancialInsight',
  financialInsightSchema,
  'financial_insights'
);

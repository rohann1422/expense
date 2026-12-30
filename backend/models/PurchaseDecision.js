import mongoose from 'mongoose';

const purchaseDecisionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    // Integer paise
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger },
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    isNecessary: {
      type: Boolean,
      default: false,
    },
    isPlanned: {
      type: Boolean,
      default: false,
    },
    canWait: {
      type: Boolean,
      default: true,
    },
    availableMonthlyBudget: {
      type: Number,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    recommendation: {
      type: String,
      enum: ['good_to_buy', 'consider_waiting', 'avoid_for_now'],
      required: true,
    },
    recommendationText: {
      type: String,
      required: true,
    },
    evaluationDetails: {
      remainingMonthlyBudgetPaise: Number,
      projectedRemainingBudgetPaise: Number,
      categoryBudgetPaise: Number,
      categorySpentPaise: Number,
      categoryUtilisationBefore: Number,
      categoryUtilisationAfter: Number,
      savingsImpactPaise: Number,
      monthlyIncomePaise: Number,
      monthlyExpensesPaise: Number,
      exceedsRemainingBudget: Boolean,
      exceedsCategoryBudget: Boolean,
      overagePaise: Number,
      score: Number,
    },
    suggestions: {
      type: [String],
      default: [],
    },
    decisionStatus: {
      type: String,
      enum: ['pending', 'bought', 'skipped', 'waiting'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

purchaseDecisionSchema.index({ userId: 1, createdAt: -1 });

export const PurchaseDecision = mongoose.model(
  'PurchaseDecision',
  purchaseDecisionSchema,
  'purchase_decisions'
);

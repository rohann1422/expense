import { z } from 'zod';
import {
  PAYMENT_METHODS,
  SPENDING_CLASSIFICATIONS,
  INCOME_SOURCES,
  RECURRING_FREQUENCIES,
  GOAL_PRIORITIES,
} from '../config/constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid ID format');

const positiveAmountSchema = z.coerce
  .number({ invalid_type_error: 'Amount must be a number' })
  .finite('Amount must be finite')
  .positive('Amount must be greater than zero')
  .max(1_000_000_000, 'Amount is unrealistically large');

const validDateString = z
  .string()
  .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Invalid date');

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Za-z]/, 'Password must contain at least one letter')
      .regex(/\d/, 'Password must contain at least one number'),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.password === data.confirmPassword,
    { message: 'Passwords do not match', path: ['confirmPassword'] }
  );

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email').toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, 'Reset token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain a letter')
      .regex(/\d/, 'Password must contain a number'),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.password === data.confirmPassword,
    { message: 'Passwords do not match', path: ['confirmPassword'] }
  );

export const verifyEmailSchema = z.object({
  token: z.string().min(10, 'Verification token is required'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain a letter')
      .regex(/\d/, 'Password must contain a number'),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.newPassword === data.confirmPassword,
    { message: 'Passwords do not match', path: ['confirmPassword'] }
  );

export const onboardingSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  occupation: z.string().trim().max(100).optional().default(''),
  monthlyIncome: z.coerce.number().finite().min(0).max(1_000_000_000).optional().default(0),
  preferredCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD']).optional().default('INR'),
  salaryDate: z.coerce.number().int().min(1).max(31).optional().default(1),
  financialGoals: z.array(z.string().trim().max(100)).max(15).optional().default([]),
  monthlyBudget: z.coerce.number().finite().min(0).max(1_000_000_000).optional().default(0),
  customCategories: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(50),
        icon: z.string().trim().max(40).optional().default('Tag'),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#10B981'),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(50),
  type: z.enum(['expense', 'income']).optional().default('expense'),
  icon: z.string().trim().max(40).optional().default('Tag'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a hex code').optional().default('#10B981'),
});

export const categoryUpdateSchema = categoryCreateSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const transactionCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  type: z.enum(['income', 'expense']).optional().default('expense'),
  amount: positiveAmountSchema,
  categoryId: objectIdSchema,
  paymentMethod: z.enum(PAYMENT_METHODS).optional().default('UPI'),
  merchant: z.string().trim().max(100).optional().default(''),
  source: z.enum([...INCOME_SOURCES, '']).optional().default(''),
  description: z.string().trim().max(600).optional().default(''),
  transactionDate: validDateString,
  spendingClassification: z.enum(SPENDING_CLASSIFICATIONS).optional().default('essential'),
  tags: z
    .union([
      z.array(z.string().trim().min(1).max(30)).max(10),
      z.string().transform((s) =>
        s
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 10)
      ),
    ])
    .optional()
    .default([]),
});

export const transactionUpdateSchema = transactionCreateSchema.partial();

export const incomeCreateSchema = z.object({
  title: z.string().trim().min(1, 'Income title is required').max(120),
  amount: positiveAmountSchema,
  source: z.enum(INCOME_SOURCES).optional().default('Salary'),
  categoryId: objectIdSchema.optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional().default('Net Banking'),
  description: z.string().trim().max(600).optional().default(''),
  transactionDate: validDateString,
  isRecurring: z.boolean().optional().default(false),
  frequency: z.enum(RECURRING_FREQUENCIES).optional().default('monthly'),
});

export const incomeUpdateSchema = incomeCreateSchema.partial();

export const budgetCreateSchema = z.object({
  name: z.string().trim().min(1, 'Budget name is required').max(100),
  categoryId: z.union([objectIdSchema, z.null(), z.literal('')]).optional().default(null).transform((v) => v || null),
  budgetAmount: positiveAmountSchema,
  periodType: z.enum(['monthly', 'weekly', 'custom']).optional().default('monthly'),
  startDate: validDateString.optional(),
  endDate: validDateString.optional(),
  alertThresholds: z
    .array(z.coerce.number().int().min(1).max(200))
    .min(1)
    .max(5)
    .optional()
    .default([70, 85, 100]),
});

export const budgetUpdateSchema = budgetCreateSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const savingsGoalCreateSchema = z.object({
  goalName: z.string().trim().min(1, 'Goal name is required').max(100),
  targetAmount: positiveAmountSchema,
  currentAmount: z.coerce.number().finite().min(0).max(1_000_000_000).optional().default(0),
  targetDate: z.union([validDateString, z.null(), z.literal('')]).optional().default(null).transform((v) => v || null),
  priority: z.enum(GOAL_PRIORITIES).optional().default('medium'),
  description: z.string().trim().max(400).optional().default(''),
  icon: z.string().trim().max(40).optional().default('Target'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#10B981'),
});

export const savingsGoalUpdateSchema = savingsGoalCreateSchema.partial().extend({
  status: z.enum(['active', 'completed', 'paused']).optional(),
});

export const savingsContributionSchema = z.object({
  amount: positiveAmountSchema,
  type: z.enum(['deposit', 'withdrawal']).optional().default('deposit'),
  note: z.string().trim().max(200).optional().default(''),
  date: validDateString.optional(),
});

export const recurringCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  amount: positiveAmountSchema,
  type: z.enum(['income', 'expense']).optional().default('expense'),
  categoryId: objectIdSchema,
  paymentMethod: z.enum(PAYMENT_METHODS).optional().default('UPI'),
  merchant: z.string().trim().max(100).optional().default(''),
  description: z.string().trim().max(400).optional().default(''),
  frequency: z.enum(RECURRING_FREQUENCIES),
  startDate: validDateString,
  endDate: z.union([validDateString, z.null(), z.literal('')]).optional().default(null).transform((v) => v || null),
});

export const recurringUpdateSchema = recurringCreateSchema.partial().extend({
  status: z.enum(['active', 'paused', 'cancelled']).optional(),
  isActive: z.boolean().optional(),
});

export const purchaseEvaluateSchema = z.object({
  productName: z.string().trim().min(1, 'Product name is required').max(120),
  amount: positiveAmountSchema,
  categoryId: objectIdSchema,
  isNecessary: z.boolean().optional().default(false),
  isPlanned: z.boolean().optional().default(false),
  canWait: z.boolean().optional().default(true),
  availableMonthlyBudget: z.coerce.number().finite().min(0).max(1_000_000_000).nullable().optional().default(null),
  notes: z.string().trim().max(500).optional().default(''),
  saveDecision: z.boolean().optional().default(true),
});

export const purchaseStatusUpdateSchema = z.object({
  decisionStatus: z.enum(['pending', 'bought', 'skipped', 'waiting']),
});

export const settingsUpdateSchema = z.object({
  // Profile fields
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  profileImage: z.string().trim().max(500).optional(),
  occupation: z.string().trim().max(100).optional(),
  monthlyIncome: z.coerce.number().finite().min(0).max(1_000_000_000).optional(),
  salaryDate: z.coerce.number().int().min(1).max(31).optional(),
  preferredCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD']).optional(),
  financialGoals: z.array(z.string().trim().max(100)).max(15).optional(),
  // Settings fields
  theme: z.enum(['light', 'dark', 'system']).optional(),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD']).optional(),
  dateFormat: z.enum(['DD/MM/YYYY', 'DD MMM YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY']).optional(),
  budgetAlertThresholds: z.array(z.coerce.number().int().min(1).max(200)).min(1).max(5).optional(),
  smallTransactionThreshold: z.coerce.number().finite().min(1).max(100000).optional(),
  aiInsightsEnabled: z.boolean().optional(),
  notificationPreferences: z
    .object({
      emailNotifications: z.boolean().optional(),
      budgetAlerts: z.boolean().optional(),
      spendingAlerts: z.boolean().optional(),
      recurringReminders: z.boolean().optional(),
      savingsMilestones: z.boolean().optional(),
      monthlyReports: z.boolean().optional(),
    })
    .optional(),
});

export const aiQuestionSchema = z.object({
  question: z.string().trim().min(2, 'Please enter a question').max(400),
});

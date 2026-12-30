export const PAYMENT_METHODS = [
  'Cash',
  'UPI',
  'Debit Card',
  'Credit Card',
  'Net Banking',
  'Wallet',
  'Other',
];

export const INCOME_SOURCES = [
  'Salary',
  'Freelance',
  'Business',
  'Bonus',
  'Incentive',
  'Gift',
  'Investment Return',
  'Rental Income',
  'Other',
];

export const SPENDING_CLASSIFICATIONS = [
  'essential',
  'non_essential',
  'optional',
  'planned_purchase',
];

export const FINANCIAL_GOALS = [
  'Save more money',
  'Reduce unnecessary spending',
  'Control shopping expenses',
  'Manage monthly salary',
  'Track daily expenses',
  'Build an emergency fund',
  'Pay off debts',
];

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB' },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', locale: 'en-AE' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', locale: 'en-SG' },
];

export const DEFAULT_ALERT_THRESHOLDS = [70, 85, 100];

export const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Food', icon: 'Utensils', color: '#F97316' },
  { name: 'Groceries', icon: 'ShoppingBasket', color: '#10B981' },
  { name: 'Transportation', icon: 'Car', color: '#3B82F6' },
  { name: 'Shopping', icon: 'ShoppingBag', color: '#EC4899' },
  { name: 'Rent', icon: 'Home', color: '#6366F1' },
  { name: 'Bills', icon: 'Receipt', color: '#14B8A6' },
  { name: 'Entertainment', icon: 'Film', color: '#8B5CF6' },
  { name: 'Health', icon: 'HeartPulse', color: '#EF4444' },
  { name: 'Education', icon: 'GraduationCap', color: '#0EA5E9' },
  { name: 'Travel', icon: 'Plane', color: '#F59E0B' },
  { name: 'Subscriptions', icon: 'Repeat', color: '#A855F7' },
  { name: 'Investments', icon: 'TrendingUp', color: '#059669' },
  { name: 'Other', icon: 'MoreHorizontal', color: '#64748B' },
];

export const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salary', icon: 'Briefcase', color: '#10B981' },
  { name: 'Freelance', icon: 'Laptop', color: '#3B82F6' },
  { name: 'Business', icon: 'Building2', color: '#6366F1' },
  { name: 'Bonus', icon: 'Gift', color: '#F59E0B' },
  { name: 'Incentive', icon: 'Award', color: '#14B8A6' },
  { name: 'Investments', icon: 'TrendingUp', color: '#059669' },
  { name: 'Other Income', icon: 'PlusCircle', color: '#64748B' },
];

export const RECURRING_FREQUENCIES = [
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
];

export const GOAL_PRIORITIES = ['low', 'medium', 'high'];

export const NOTIFICATION_TYPES = [
  'budget_warning',
  'budget_exceeded',
  'unusual_spending',
  'recurring_due',
  'savings_milestone',
  'monthly_report',
  'system',
];

export const DEFAULT_SMALL_TRANSACTION_THRESHOLD_PAISE = 20000; // ₹200

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB' },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', locale: 'en-AE' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', locale: 'en-SG' },
];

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
  { value: 'essential', label: 'Essential', color: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' },
  { value: 'non_essential', label: 'Non-Essential', color: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  { value: 'optional', label: 'Optional', color: 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300' },
  { value: 'planned_purchase', label: 'Planned Purchase', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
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

export const RECURRING_FREQUENCIES = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

export const DATE_RANGES = [
  { value: 'today', label: 'Today' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
];

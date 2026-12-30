/**
 * Development-only seed script matching the exact sample scenario:
 * Monthly income: ₹30,000 | Monthly budget: ₹25,000 | Savings target: ₹5,000
 * Current month transactions:
 *   Salary: +₹30,000 | Rent: -₹7,000 | Food: -₹3,000 | Transport: -₹2,000
 *   Shopping: -₹4,000 | Subscriptions: -₹1,000 | Other: -₹2,000
 * Totals: Income ₹30,000 | Expenses ₹19,000 | Balance ₹11,000 | Budget Remaining ₹6,000 | Savings Rate 36.67%
 *
 * Run with: npm run seed
 * Never runs automatically in production.
 */
import bcrypt from 'bcryptjs';
import { env, validateEnv } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  User,
  UserSettings,
  Category,
  Transaction,
  Budget,
  SavingsGoal,
  RecurringTransaction,
  PurchaseDecision,
  Notification,
} from '../models/index.js';
import { seedDefaultCategoriesForUser } from './defaultCategories.js';
import { toPaise } from './money.js';
import { startOfMonth, endOfMonth } from './dates.js';
import { logger } from './logger.js';

async function seed() {
  if (env.isProd) {
    throw new Error('Refusing to run development seed script in production.');
  }
  validateEnv();
  await connectDB(env.mongodbUri);

  const email = (process.env.SEED_USER_EMAIL || 'demo@pennywise.app').toLowerCase();
  const password = process.env.SEED_USER_PASSWORD || 'DemoUser@2026!';

  let user = await User.findOne({ email });
  if (user) {
    logger.info('Existing demo user found — clearing demo records before re-seeding', { email });
    await Promise.all([
      Transaction.deleteMany({ userId: user._id }),
      Budget.deleteMany({ userId: user._id }),
      SavingsGoal.deleteMany({ userId: user._id }),
      RecurringTransaction.deleteMany({ userId: user._id }),
      PurchaseDecision.deleteMany({ userId: user._id }),
      Notification.deleteMany({ userId: user._id }),
    ]);
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    user = await User.create({
      name: 'Aarav Mehta (Demo)',
      email,
      passwordHash,
      phone: '+91 98765 43210',
      occupation: 'Software Engineer',
      monthlyIncome: toPaise(30000),
      salaryDate: 1,
      preferredCurrency: 'INR',
      financialGoals: [
        'Save more money',
        'Reduce unnecessary spending',
        'Build an emergency fund',
      ],
      onboardingCompleted: true,
      isEmailVerified: true,
      isDemoAccount: true,
    });
  }

  await UserSettings.findOneAndUpdate(
    { userId: user._id },
    { $set: { currency: 'INR', theme: 'light' } },
    { upsert: true }
  );

  const categories = await seedDefaultCategoriesForUser(user._id);
  const cat = (name, type = 'expense') =>
    categories.find((c) => c.type === type && c.name.toLowerCase() === name.toLowerCase())?._id ||
    categories[0]._id;

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const day = (offset) => {
    const d = new Date(monthStart);
    d.setDate(Math.min(Math.max(1, offset), now.getDate()));
    d.setHours(12, 0, 0, 0);
    return d;
  };
  const prevMonthDate = (dNum) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, dNum, 12, 0, 0);
    return d;
  };

  // Current month exact scenario
  const currentMonthTx = [
    {
      title: 'Monthly Salary',
      type: 'income',
      amount: toPaise(30000),
      categoryId: cat('Salary', 'income'),
      source: 'Salary',
      merchant: 'TechCorp India Pvt Ltd',
      paymentMethod: 'Net Banking',
      transactionDate: day(1),
      spendingClassification: 'essential',
      description: 'Monthly net salary credit',
    },
    {
      title: 'Apartment Rent',
      type: 'expense',
      amount: toPaise(7000),
      categoryId: cat('Rent'),
      merchant: 'Landlord',
      paymentMethod: 'UPI',
      transactionDate: day(2),
      spendingClassification: 'essential',
      tags: ['housing', 'fixed'],
    },
    {
      title: 'Swiggy Dinner Order',
      type: 'expense',
      amount: toPaise(850),
      categoryId: cat('Food'),
      merchant: 'Swiggy',
      paymentMethod: 'UPI',
      transactionDate: day(3),
      spendingClassification: 'non_essential',
      tags: ['delivery'],
    },
    {
      title: 'Zomato Weekend Lunch',
      type: 'expense',
      amount: toPaise(1150),
      categoryId: cat('Food'),
      merchant: 'Zomato',
      paymentMethod: 'Credit Card',
      transactionDate: day(4),
      spendingClassification: 'optional',
      tags: ['delivery'],
    },
    {
      title: 'Cafe Coffee & Snacks',
      type: 'expense',
      amount: toPaise(1000),
      categoryId: cat('Food'),
      merchant: 'Third Wave Coffee',
      paymentMethod: 'UPI',
      transactionDate: day(5),
      spendingClassification: 'optional',
    },
    {
      title: 'Metro Card & Fuel',
      type: 'expense',
      amount: toPaise(2000),
      categoryId: cat('Transportation'),
      merchant: 'Delhi Metro / HPCL',
      paymentMethod: 'Debit Card',
      transactionDate: day(4),
      spendingClassification: 'essential',
      tags: ['commute'],
    },
    {
      title: 'Sneakers & T-Shirts',
      type: 'expense',
      amount: toPaise(2600),
      categoryId: cat('Shopping'),
      merchant: 'Myntra',
      paymentMethod: 'Credit Card',
      transactionDate: day(6),
      spendingClassification: 'non_essential',
      tags: ['apparel'],
    },
    {
      title: 'Desk Accessories',
      type: 'expense',
      amount: toPaise(1400),
      categoryId: cat('Shopping'),
      merchant: 'Amazon',
      paymentMethod: 'Credit Card',
      transactionDate: day(7),
      spendingClassification: 'planned_purchase',
    },
    {
      title: 'OTT & Music Bundle',
      type: 'expense',
      amount: toPaise(1000),
      categoryId: cat('Subscriptions'),
      merchant: 'Netflix / Spotify',
      paymentMethod: 'UPI',
      transactionDate: day(2),
      spendingClassification: 'optional',
      tags: ['subscription'],
    },
    {
      title: 'Misc Personal Expenses',
      type: 'expense',
      amount: toPaise(1850),
      categoryId: cat('Other'),
      merchant: 'Local Store',
      paymentMethod: 'Cash',
      transactionDate: day(5),
      spendingClassification: 'optional',
    },
    {
      title: 'Evening Tea & Snacks',
      type: 'expense',
      amount: toPaise(150),
      categoryId: cat('Other'),
      merchant: 'Corner Tea Shop',
      paymentMethod: 'UPI',
      transactionDate: day(6),
      spendingClassification: 'optional',
    },
  ];

  // Prior month history for comparison charts
  const previousMonthTx = [
    {
      title: 'Monthly Salary',
      type: 'income',
      amount: toPaise(30000),
      categoryId: cat('Salary', 'income'),
      source: 'Salary',
      merchant: 'TechCorp India Pvt Ltd',
      paymentMethod: 'Net Banking',
      transactionDate: prevMonthDate(1),
      spendingClassification: 'essential',
    },
    {
      title: 'Apartment Rent',
      type: 'expense',
      amount: toPaise(7000),
      categoryId: cat('Rent'),
      merchant: 'Landlord',
      paymentMethod: 'UPI',
      transactionDate: prevMonthDate(2),
      spendingClassification: 'essential',
    },
    {
      title: 'Food & Dining',
      type: 'expense',
      amount: toPaise(2500),
      categoryId: cat('Food'),
      merchant: 'Swiggy',
      paymentMethod: 'UPI',
      transactionDate: prevMonthDate(10),
      spendingClassification: 'optional',
    },
    {
      title: 'Shopping',
      type: 'expense',
      amount: toPaise(2200),
      categoryId: cat('Shopping'),
      merchant: 'Amazon',
      paymentMethod: 'Credit Card',
      transactionDate: prevMonthDate(14),
      spendingClassification: 'non_essential',
    },
    {
      title: 'Commute',
      type: 'expense',
      amount: toPaise(1800),
      categoryId: cat('Transportation'),
      merchant: 'Metro',
      paymentMethod: 'Debit Card',
      transactionDate: prevMonthDate(18),
      spendingClassification: 'essential',
    },
    {
      title: 'OTT Subscriptions',
      type: 'expense',
      amount: toPaise(1000),
      categoryId: cat('Subscriptions'),
      merchant: 'Netflix / Spotify',
      paymentMethod: 'UPI',
      transactionDate: prevMonthDate(3),
      spendingClassification: 'optional',
    },
  ];

  await Transaction.insertMany(
    [...currentMonthTx, ...previousMonthTx].map((t) => ({ ...t, userId: user._id }))
  );

  // Budgets
  await Budget.insertMany([
    {
      userId: user._id,
      name: 'Monthly Overall Budget',
      categoryId: null,
      budgetAmount: toPaise(25000),
      periodType: 'monthly',
      startDate: monthStart,
      endDate: monthEnd,
      alertThresholds: [70, 85, 100],
    },
    {
      userId: user._id,
      name: 'Food Budget',
      categoryId: cat('Food'),
      budgetAmount: toPaise(4000),
      periodType: 'monthly',
      startDate: monthStart,
      endDate: monthEnd,
    },
    {
      userId: user._id,
      name: 'Shopping Budget',
      categoryId: cat('Shopping'),
      budgetAmount: toPaise(4500),
      periodType: 'monthly',
      startDate: monthStart,
      endDate: monthEnd,
    },
    {
      userId: user._id,
      name: 'Transport Budget',
      categoryId: cat('Transportation'),
      budgetAmount: toPaise(3000),
      periodType: 'monthly',
      startDate: monthStart,
      endDate: monthEnd,
    },
  ]);

  // Savings Goals
  const laptopTarget = new Date(now.getFullYear(), now.getMonth() + 6, 1);
  const emergencyTarget = new Date(now.getFullYear() + 1, now.getMonth(), 1);
  await SavingsGoal.insertMany([
    {
      userId: user._id,
      goalName: 'New Laptop',
      targetAmount: toPaise(60000),
      currentAmount: toPaise(20000),
      targetDate: laptopTarget,
      priority: 'high',
      description: 'Upgrade workstation laptop for development work',
      icon: 'Laptop',
      color: '#10B981',
      contributions: [
        { amount: toPaise(12000), type: 'deposit', note: 'Initial savings', date: prevMonthDate(20) },
        { amount: toPaise(8000), type: 'deposit', note: 'Bonus allocation', date: day(3) },
      ],
    },
    {
      userId: user._id,
      goalName: 'Emergency Fund',
      targetAmount: toPaise(100000),
      currentAmount: toPaise(35000),
      targetDate: emergencyTarget,
      priority: 'high',
      description: '3–4 months of essential living expenses',
      icon: 'ShieldCheck',
      color: '#14213D',
      contributions: [
        { amount: toPaise(35000), type: 'deposit', note: 'Opening reserve', date: prevMonthDate(5) },
      ],
    },
  ]);

  // Recurring Transactions
  const nextMonthFirst = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 4);
  await RecurringTransaction.insertMany([
    {
      userId: user._id,
      title: 'Monthly Salary',
      amount: toPaise(30000),
      type: 'income',
      categoryId: cat('Salary', 'income'),
      paymentMethod: 'Net Banking',
      merchant: 'TechCorp India Pvt Ltd',
      frequency: 'monthly',
      startDate: monthStart,
      nextDueDate: nextMonthFirst,
      status: 'active',
      isActive: true,
    },
    {
      userId: user._id,
      title: 'Apartment Rent',
      amount: toPaise(7000),
      type: 'expense',
      categoryId: cat('Rent'),
      paymentMethod: 'UPI',
      merchant: 'Landlord',
      frequency: 'monthly',
      startDate: monthStart,
      nextDueDate: new Date(now.getFullYear(), now.getMonth() + 1, 2),
      status: 'active',
      isActive: true,
    },
    {
      userId: user._id,
      title: 'Internet Broadband',
      amount: toPaise(799),
      type: 'expense',
      categoryId: cat('Bills'),
      paymentMethod: 'UPI',
      merchant: 'Airtel Fiber',
      frequency: 'monthly',
      startDate: monthStart,
      nextDueDate: nextWeek,
      status: 'active',
      isActive: true,
    },
    {
      userId: user._id,
      title: 'Netflix + Spotify',
      amount: toPaise(1000),
      type: 'expense',
      categoryId: cat('Subscriptions'),
      paymentMethod: 'Credit Card',
      merchant: 'Netflix / Spotify',
      frequency: 'monthly',
      startDate: monthStart,
      nextDueDate: new Date(now.getFullYear(), now.getMonth() + 1, 5),
      status: 'active',
      isActive: true,
    },
  ]);

  await Notification.insertMany([
    {
      userId: user._id,
      type: 'budget_warning',
      title: 'Food budget reached 75%',
      message: 'You have spent ₹3,000 of your ₹4,000 Food Budget this month.',
      dedupeKey: 'seed_food_75',
    },
    {
      userId: user._id,
      type: 'budget_warning',
      title: 'Shopping budget reached 89%',
      message: 'Your Shopping budget is nearing its limit (₹4,000 of ₹4,500 used).',
      dedupeKey: 'seed_shopping_89',
    },
    {
      userId: user._id,
      type: 'savings_milestone',
      title: 'Great savings pace!',
      message: 'Your current savings rate is 36.67% with ₹6,000 remaining in your monthly budget.',
      dedupeKey: 'seed_savings_pace',
    },
  ]);

  logger.info('Development seed completed successfully!', {
    demoEmail: email,
    expectedTotals: 'Income ₹30,000 | Expenses ₹19,000 | Balance ₹11,000 | Budget Remaining ₹6,000 | Savings Rate 36.67%',
  });

  await disconnectDB();
}

seed().catch((err) => {
  logger.error('Seed failed', { message: err.message });
  process.exit(1);
});

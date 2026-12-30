import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { RecurringTransaction } from '../models/RecurringTransaction.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { User } from '../models/User.js';
import { fromPaise, safePercent, formatCurrency } from '../utils/money.js';
import { startOfMonth, endOfMonth, startOfYear, endOfYear, startOfDay, endOfDay } from '../utils/dates.js';

export async function getMonthlyAnalytics(userId, year, month, currency = 'INR') {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const y = Number(year) || now.getFullYear();
  const m = Number(month) ? Number(month) - 1 : now.getMonth();
  const start = startOfMonth(new Date(y, m, 15));
  const end = endOfMonth(start);

  const [typeAgg, dailyAgg, catAgg, budgets] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId: uid, transactionDate: { $gte: start, $lte: end } } },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { userId: uid, transactionDate: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: {
            day: { $dayOfMonth: '$transactionDate' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: uid,
          type: 'expense',
          transactionDate: { $gte: start, $lte: end },
        },
      },
      { $group: { _id: '$categoryId', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    ]),
    Budget.find({
      userId: uid,
      isActive: true,
      startDate: { $lte: end },
      endDate: { $gte: start },
    }).lean(),
  ]);

  const totalIncomePaise = typeAgg.find((t) => t._id === 'income')?.total || 0;
  const totalExpensePaise = typeAgg.find((t) => t._id === 'expense')?.total || 0;
  const savingsPaise = totalIncomePaise - totalExpensePaise;
  const overallBudget = budgets.find((b) => !b.categoryId);
  const budgetPaise = overallBudget
    ? overallBudget.budgetAmount
    : budgets.reduce((a, b) => a + b.budgetAmount, 0);

  const daysInMonth = end.getDate();
  const dailySeries = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const inc = dailyAgg.find((r) => r._id.day === d && r._id.type === 'income')?.total || 0;
    const exp = dailyAgg.find((r) => r._id.day === d && r._id.type === 'expense')?.total || 0;
    dailySeries.push({
      day: d,
      label: `${d}`,
      income: fromPaise(inc),
      expense: fromPaise(exp),
    });
  }

  return {
    year: y,
    month: m + 1,
    monthLabel: start.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
    summary: {
      totalIncomePaise,
      totalIncome: fromPaise(totalIncomePaise),
      totalExpensePaise,
      totalExpenses: fromPaise(totalExpensePaise),
      totalSavingsPaise: Math.max(0, savingsPaise),
      totalSavings: fromPaise(Math.max(0, savingsPaise)),
      netPaise: savingsPaise,
      net: fromPaise(savingsPaise),
      savingsRate: totalIncomePaise > 0 ? safePercent(savingsPaise, totalIncomePaise) : 0,
      budgetPaise,
      budget: fromPaise(budgetPaise),
      budgetUtilisationPct: budgetPaise > 0 ? safePercent(totalExpensePaise, budgetPaise) : 0,
      formattedIncome: formatCurrency(totalIncomePaise, currency),
      formattedExpenses: formatCurrency(totalExpensePaise, currency),
      formattedSavings: formatCurrency(Math.max(0, savingsPaise), currency),
    },
    dailySeries,
    categories: catAgg.map((c) => ({
      categoryId: c._id,
      name: c.category?.name || 'Other',
      color: c.category?.color || '#64748B',
      totalPaise: c.total,
      total: fromPaise(c.total),
      count: c.count,
      percentage: safePercent(c.total, totalExpensePaise),
    })),
  };
}

export async function getYearlyAnalytics(userId, year) {
  const uid = new mongoose.Types.ObjectId(userId);
  const y = Number(year) || new Date().getFullYear();
  const start = startOfYear(new Date(y, 5, 1));
  const end = endOfYear(start);

  const agg = await Transaction.aggregate([
    { $match: { userId: uid, transactionDate: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: {
          month: { $month: '$transactionDate' },
          type: '$type',
        },
        total: { $sum: '$amount' },
      },
    },
  ]);

  const months = [];
  let totalIncomePaise = 0;
  let totalExpensePaise = 0;

  for (let m = 1; m <= 12; m += 1) {
    const inc = agg.find((r) => r._id.month === m && r._id.type === 'income')?.total || 0;
    const exp = agg.find((r) => r._id.month === m && r._id.type === 'expense')?.total || 0;
    const sav = inc - exp;
    totalIncomePaise += inc;
    totalExpensePaise += exp;

    months.push({
      month: m,
      label: new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'short' }),
      income: fromPaise(inc),
      expense: fromPaise(exp),
      savings: fromPaise(sav),
      savingsRate: inc > 0 ? safePercent(sav, inc) : 0,
    });
  }

  return {
    year: y,
    summary: {
      totalIncome: fromPaise(totalIncomePaise),
      totalExpenses: fromPaise(totalExpensePaise),
      totalSavings: fromPaise(totalIncomePaise - totalExpensePaise),
      savingsRate: totalIncomePaise > 0 ? safePercent(totalIncomePaise - totalExpensePaise, totalIncomePaise) : 0,
    },
    months,
  };
}

export async function getCategoryAnalytics(userId, startDate, endDate) {
  const uid = new mongoose.Types.ObjectId(userId);
  const start = startDate ? startOfDay(startDate) : startOfMonth(new Date());
  const end = endDate ? endOfDay(endDate) : endOfMonth(new Date());

  const agg = await Transaction.aggregate([
    {
      $match: {
        userId: uid,
        type: 'expense',
        transactionDate: { $gte: start, $lte: end },
      },
    },
    { $group: { _id: '$categoryId', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
  ]);

  const grandTotal = agg.reduce((a, r) => a + r.total, 0);
  return {
    start,
    end,
    totalExpenses: fromPaise(grandTotal),
    categories: agg.map((c) => ({
      categoryId: c._id,
      name: c.category?.name || 'Other',
      color: c.category?.color || '#64748B',
      icon: c.category?.icon || 'Tag',
      totalPaise: c.total,
      total: fromPaise(c.total),
      count: c.count,
      percentage: safePercent(c.total, grandTotal),
    })),
  };
}

export async function getIncomeExpenseAnalytics(userId, monthsCount = 6) {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const series = [];

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const ref = new Date(now.getFullYear(), now.getMonth() - i, 15);
    const start = startOfMonth(ref);
    const end = endOfMonth(ref);

    const agg = await Transaction.aggregate([
      { $match: { userId: uid, transactionDate: { $gte: start, $lte: end } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]);
    const inc = agg.find((r) => r._id === 'income')?.total || 0;
    const exp = agg.find((r) => r._id === 'expense')?.total || 0;
    series.push({
      label: start.toLocaleString('en-IN', { month: 'short', year: '2-digit' }),
      income: fromPaise(inc),
      expense: fromPaise(exp),
      savings: fromPaise(inc - exp),
      savingsRate: inc > 0 ? safePercent(inc - exp, inc) : 0,
    });
  }
  return { series };
}

export async function getCalendarData(userId, year, month) {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const y = Number(year) || now.getFullYear();
  const m = Number(month) ? Number(month) - 1 : now.getMonth();
  const start = startOfMonth(new Date(y, m, 15));
  const end = endOfMonth(start);

  const [transactions, recurring, budgets, goals, user] = await Promise.all([
    Transaction.find({ userId: uid, transactionDate: { $gte: start, $lte: end } })
      .populate('categoryId', 'name icon color')
      .sort({ transactionDate: 1 })
      .lean(),
    RecurringTransaction.find({ userId: uid, isActive: true, status: 'active' })
      .populate('categoryId', 'name icon color')
      .lean(),
    Budget.find({
      userId: uid,
      isActive: true,
      endDate: { $gte: start, $lte: end },
    }).lean(),
    SavingsGoal.find({
      userId: uid,
      targetDate: { $gte: start, $lte: end },
    }).lean(),
    User.findById(uid).select('salaryDate monthlyIncome').lean(),
  ]);

  const eventsByDay = {};
  const ensureDay = (dayKey) => {
    if (!eventsByDay[dayKey]) {
      eventsByDay[dayKey] = {
        date: dayKey,
        incomeTotal: 0,
        expenseTotal: 0,
        transactions: [],
        recurring: [],
        milestones: [],
      };
    }
    return eventsByDay[dayKey];
  };

  transactions.forEach((t) => {
    const d = new Date(t.transactionDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const bucket = ensureDay(key);
    if (t.type === 'income') bucket.incomeTotal += fromPaise(t.amount);
    else bucket.expenseTotal += fromPaise(t.amount);
    bucket.transactions.push({
      _id: t._id,
      title: t.title,
      type: t.type,
      amountMajor: fromPaise(t.amount),
      categoryName: t.categoryId?.name || 'Other',
      categoryColor: t.categoryId?.color || '#64748B',
      paymentMethod: t.paymentMethod,
    });
  });

  recurring.forEach((r) => {
    const due = new Date(r.nextDueDate);
    if (due >= start && due <= end) {
      const key = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, '0')}-${String(due.getDate()).padStart(2, '0')}`;
      ensureDay(key).recurring.push({
        _id: r._id,
        title: r.title,
        type: r.type,
        amountMajor: fromPaise(r.amount),
        frequency: r.frequency,
      });
    }
  });

  budgets.forEach((b) => {
    const d = new Date(b.endDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    ensureDay(key).milestones.push({
      kind: 'budget_deadline',
      title: `Budget deadline: ${b.name}`,
    });
  });

  goals.forEach((g) => {
    const d = new Date(g.targetDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    ensureDay(key).milestones.push({
      kind: 'savings_milestone',
      title: `Goal target: ${g.goalName}`,
    });
  });

  if (user?.salaryDate) {
    const clampedDay = Math.min(user.salaryDate, end.getDate());
    const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
    ensureDay(key).milestones.push({
      kind: 'salary_date',
      title: 'Expected Salary Date',
    });
  }

  return {
    year: y,
    month: m + 1,
    monthLabel: start.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
    days: eventsByDay,
  };
}

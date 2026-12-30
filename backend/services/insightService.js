import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { RecurringTransaction } from '../models/RecurringTransaction.js';
import { UserSettings } from '../models/UserSettings.js';
import { FinancialInsight } from '../models/FinancialInsight.js';
import { env } from '../config/env.js';
import { DEFAULT_SMALL_TRANSACTION_THRESHOLD_PAISE } from '../config/constants.js';
import { startOfMonth, endOfMonth } from '../utils/dates.js';
import { fromPaise, safePercent, formatCurrency } from '../utils/money.js';

const FOOD_DELIVERY_KEYWORDS = [
  'swiggy',
  'zomato',
  'uber eats',
  'ubereats',
  'blinkit',
  'zepto',
  'instamart',
  'food delivery',
  'dominos',
  'mcdonald',
  'kfc',
  'burger',
  'pizza',
];

function matchesKeywords(tx, keywords) {
  const hay = `${tx.title || ''} ${tx.merchant || ''} ${tx.description || ''}`.toLowerCase();
  return keywords.some((kw) => hay.includes(kw));
}

export async function getCategoryComparison(userId, months = 2, currency = 'INR') {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const monthBuckets = [];

  for (let i = months - 1; i >= 0; i -= 1) {
    const ref = new Date(now.getFullYear(), now.getMonth() - i, 15);
    const start = startOfMonth(ref);
    const end = endOfMonth(ref);
    monthBuckets.push({
      key: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`,
      label: start.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
      shortLabel: start.toLocaleString('en-IN', { month: 'short' }),
      start,
      end,
    });
  }

  const rangeStart = monthBuckets[0].start;
  const rangeEnd = monthBuckets[monthBuckets.length - 1].end;

  const agg = await Transaction.aggregate([
    {
      $match: {
        userId: uid,
        type: 'expense',
        transactionDate: { $gte: rangeStart, $lte: rangeEnd },
      },
    },
    {
      $group: {
        _id: {
          categoryId: '$categoryId',
          month: { $dateToString: { format: '%Y-%m', date: '$transactionDate' } },
        },
        total: { $sum: '$amount' },
      },
    },
    {
      $lookup: {
        from: 'categories',
        localField: '_id.categoryId',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
  ]);

  const map = new Map();
  for (const row of agg) {
    const name = row.category?.name || 'Other';
    if (!map.has(name)) {
      map.set(name, {
        category: name,
        color: row.category?.color || '#64748B',
        months: {},
      });
    }
    map.get(name).months[row._id.month] = fromPaise(row.total);
  }

  const rows = [...map.values()].map((item) => {
    const prevKey = monthBuckets[monthBuckets.length - 2]?.key;
    const curKey = monthBuckets[monthBuckets.length - 1]?.key;
    const prevVal = item.months[prevKey] || 0;
    const curVal = item.months[curKey] || 0;
    const changePct =
      prevVal > 0 ? Math.round(((curVal - prevVal) / prevVal) * 1000) / 10 : curVal > 0 ? 100 : 0;
    return {
      ...item,
      currentAmount: curVal,
      previousAmount: prevVal,
      changePct,
      formattedCurrent: formatCurrency(Math.round(curVal * 100), currency),
      formattedPrevious: formatCurrency(Math.round(prevVal * 100), currency),
    };
  });

  rows.sort((a, b) => b.currentAmount - a.currentAmount);

  return {
    buckets: monthBuckets.map((b) => ({
      key: b.key,
      label: b.label,
      shortLabel: b.shortLabel,
    })),
    rows,
  };
}

/**
 * Generates strictly data-backed insights from real user transactions.
 * Never fabricates insights when history is empty.
 */
export async function generateSpendingInsights(userId, currency = 'INR') {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const curStart = startOfMonth(now);
  const curEnd = endOfMonth(now);
  const prevRef = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const prevStart = startOfMonth(prevRef);
  const prevEnd = endOfMonth(prevRef);
  const periodKey = `${curStart.getFullYear()}-${String(curStart.getMonth() + 1).padStart(2, '0')}`;

  const [curTx, prevTx, budgets, recurring, settings] = await Promise.all([
    Transaction.find({ userId: uid, transactionDate: { $gte: curStart, $lte: curEnd } })
      .populate('categoryId', 'name color icon')
      .lean(),
    Transaction.find({ userId: uid, transactionDate: { $gte: prevStart, $lte: prevEnd } })
      .populate('categoryId', 'name color icon')
      .lean(),
    Budget.find({
      userId: uid,
      isActive: true,
      startDate: { $lte: curEnd },
      endDate: { $gte: curStart },
    })
      .populate('categoryId', 'name')
      .lean(),
    RecurringTransaction.find({ userId: uid, isActive: true, status: 'active' }).lean(),
    UserSettings.findOne({ userId: uid }).lean(),
  ]);

  const smallThreshold =
    settings?.smallTransactionThresholdPaise || DEFAULT_SMALL_TRANSACTION_THRESHOLD_PAISE;

  const curExpenses = curTx.filter((t) => t.type === 'expense');
  const curIncome = curTx.filter((t) => t.type === 'income');
  const prevExpenses = prevTx.filter((t) => t.type === 'expense');

  const totalExpensePaise = curExpenses.reduce((a, t) => a + t.amount, 0);
  const totalIncomePaise = curIncome.reduce((a, t) => a + t.amount, 0);
  const prevTotalExpensePaise = prevExpenses.reduce((a, t) => a + t.amount, 0);

  const insights = [];

  if (curExpenses.length === 0) {
    return {
      periodKey,
      hasData: false,
      insights: [],
      patterns: {
        smallTransactions: { count: 0, totalPaise: 0, thresholdPaise: smallThreshold, items: [] },
        foodDelivery: { count: 0, totalPaise: 0, items: [] },
        nonEssentialSpend: { count: 0, totalPaise: 0, potentialSavingsPaise: 0 },
        classificationBreakdown: {
          essential: 0,
          non_essential: 0,
          optional: 0,
          planned_purchase: 0,
        },
        repeatedMerchants: [],
      },
      summary: {
        totalExpensePaise: 0,
        totalIncomePaise,
        savingsRate: 0,
      },
      aiEnabled: env.ai.enabled,
    };
  }

  // Group by category for current and previous months
  const catMap = new Map();
  const prevCatMap = new Map();
  curExpenses.forEach((t) => {
    const name = t.categoryId?.name || 'Other';
    const prev = catMap.get(name) || { total: 0, count: 0, color: t.categoryId?.color || '#64748B' };
    prev.total += t.amount;
    prev.count += 1;
    catMap.set(name, prev);
  });
  prevExpenses.forEach((t) => {
    const name = t.categoryId?.name || 'Other';
    prevCatMap.set(name, (prevCatMap.get(name) || 0) + t.amount);
  });

  // 1. Small frequent transactions
  const smallTx = curExpenses.filter((t) => t.amount < smallThreshold);
  const smallTotal = smallTx.reduce((a, t) => a + t.amount, 0);
  if (smallTx.length >= 3) {
    insights.push({
      insightType: 'small_transactions',
      title: 'Frequent Small Purchases',
      message: `You made ${smallTx.length} small transactions below ${formatCurrency(smallThreshold, currency)} totaling ${formatCurrency(smallTotal, currency)} this month.`,
      severity: smallTx.length >= 10 ? 'warning' : 'info',
      metrics: { count: smallTx.length, totalMajor: fromPaise(smallTotal) },
    });
  }

  // 2. Food delivery detection
  const foodDeliveryTx = curExpenses.filter((t) => matchesKeywords(t, FOOD_DELIVERY_KEYWORDS));
  const foodDeliveryTotal = foodDeliveryTx.reduce((a, t) => a + t.amount, 0);
  if (foodDeliveryTx.length >= 2) {
    insights.push({
      insightType: 'food_delivery',
      title: 'Food Delivery Spending',
      message: `You spent ${formatCurrency(foodDeliveryTotal, currency)} across ${foodDeliveryTx.length} food delivery orders this month.`,
      severity: foodDeliveryTotal >= 250000 ? 'warning' : 'info',
      metrics: { count: foodDeliveryTx.length, totalMajor: fromPaise(foodDeliveryTotal) },
    });
  }

  // 3. Repeated shopping expenses
  const shopping = catMap.get('Shopping');
  if (shopping) {
    const prevShop = prevCatMap.get('Shopping') || 0;
    if (prevShop > 0 && shopping.total > prevShop * 1.15) {
      const inc = safePercent(shopping.total - prevShop, prevShop);
      insights.push({
        insightType: 'repeated_shopping',
        title: 'Shopping Spike Detected',
        message: `Your shopping expenses increased by ${inc}% compared to last month (${formatCurrency(shopping.total, currency)} vs ${formatCurrency(prevShop, currency)}).`,
        severity: 'warning',
        metrics: { currentMajor: fromPaise(shopping.total), previousMajor: fromPaise(prevShop), increasePct: inc },
      });
    } else if (shopping.count >= 3) {
      insights.push({
        insightType: 'repeated_shopping',
        title: 'Frequent Shopping Activity',
        message: `You recorded ${shopping.count} shopping transactions totaling ${formatCurrency(shopping.total, currency)} this month.`,
        severity: 'info',
        metrics: { count: shopping.count, totalMajor: fromPaise(shopping.total) },
      });
    }
  }

  // 4. Entertainment spending
  const ent = catMap.get('Entertainment');
  if (ent && ent.total > 0) {
    const pct = safePercent(ent.total, totalExpensePaise);
    if (pct >= 12 || ent.count >= 4) {
      insights.push({
        insightType: 'high_entertainment',
        title: 'Entertainment Share',
        message: `Entertainment accounts for ${pct}% (${formatCurrency(ent.total, currency)}) of your spending this month.`,
        severity: pct >= 20 ? 'warning' : 'info',
        metrics: { totalMajor: fromPaise(ent.total), sharePct: pct },
      });
    }
  }

  // 5. Subscriptions & repeated merchants
  const merchantCounts = new Map();
  curExpenses.forEach((t) => {
    const key = (t.merchant || t.title || '').trim().toLowerCase();
    if (!key) return;
    const prev = merchantCounts.get(key) || { name: t.merchant || t.title, count: 0, total: 0 };
    prev.count += 1;
    prev.total += t.amount;
    merchantCounts.set(key, prev);
  });
  const repeatedMerchants = [...merchantCounts.values()]
    .filter((m) => m.count >= 2)
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  const subCat = catMap.get('Subscriptions');
  const activeSubs = recurring.filter((r) => r.type === 'expense');
  if (activeSubs.length >= 2 || (subCat && subCat.total > 0)) {
    const subTotal = subCat?.total || 0;
    insights.push({
      insightType: 'repeated_subscriptions',
      title: 'Active Subscriptions & Recurring Bills',
      message: `You have ${activeSubs.length} active recurring expenses${subTotal > 0 ? ` and ${formatCurrency(subTotal, currency)} spent in Subscriptions this month` : ''}. Review unused plans regularly.`,
      severity: 'info',
      metrics: { activeRecurringCount: activeSubs.length, subscriptionSpendMajor: fromPaise(subTotal) },
    });
  }

  // 6. Sudden overall spending increase vs last month
  if (prevTotalExpensePaise > 0 && totalExpensePaise > prevTotalExpensePaise * 1.2) {
    const inc = safePercent(totalExpensePaise - prevTotalExpensePaise, prevTotalExpensePaise);
    insights.push({
      insightType: 'spending_spike',
      title: 'Overall Spending Increase',
      message: `Your total spending is ${inc}% higher than last month (${formatCurrency(totalExpensePaise, currency)} vs ${formatCurrency(prevTotalExpensePaise, currency)}).`,
      severity: 'warning',
      metrics: { increasePct: inc },
    });
  }

  // 7. Category budgets warning / exceeded
  for (const b of budgets) {
    const spent = b.categoryId
      ? catMap.get(b.categoryId.name)?.total || 0
      : totalExpensePaise;
    const util = safePercent(spent, b.budgetAmount);
    const label = b.categoryId?.name || 'Overall';
    if (util >= 100) {
      insights.push({
        insightType: 'budget_exceeded',
        title: `${label} Budget Exceeded`,
        message: `You spent ${formatCurrency(spent, currency)} against your ${formatCurrency(b.budgetAmount, currency)} "${b.name}" budget (${util}%).`,
        severity: 'danger',
        metrics: { utilisationPct: util },
      });
    } else if (util >= 80) {
      insights.push({
        insightType: 'budget_warning',
        title: `${label} Approaching Budget Limit`,
        message: `Your ${label.toLowerCase()} spending is at ${util}% of your monthly limit (${formatCurrency(b.budgetAmount - spent, currency)} remaining).`,
        severity: 'warning',
        metrics: { utilisationPct: util },
      });
    }
  }

  // 8. Positive savings note
  if (totalIncomePaise > totalExpensePaise && totalIncomePaise > 0) {
    const sr = safePercent(totalIncomePaise - totalExpensePaise, totalIncomePaise);
    if (sr >= 20) {
      insights.push({
        insightType: 'savings_positive',
        title: 'Healthy Savings Pace',
        message: `Great job! You're saving ${sr}% (${formatCurrency(totalIncomePaise - totalExpensePaise, currency)}) of your recorded income this month.`,
        severity: 'positive',
        metrics: { savingsRate: sr },
      });
    }
  }

  // 9. Classification breakdown (never assume non-essential = wasted without user control)
  const classificationBreakdown = {
    essential: 0,
    non_essential: 0,
    optional: 0,
    planned_purchase: 0,
  };
  curExpenses.forEach((t) => {
    const key = t.spendingClassification || 'essential';
    classificationBreakdown[key] = (classificationBreakdown[key] || 0) + t.amount;
  });

  const nonEssentialTx = curExpenses.filter(
    (t) => t.spendingClassification === 'non_essential' || t.spendingClassification === 'optional'
  );
  const nonEssentialTotal = nonEssentialTx.reduce((a, t) => a + t.amount, 0);

  if (nonEssentialTotal > 0) {
    insights.push({
      insightType: 'high_spending',
      title: 'Optional & Non-Essential Review',
      message: `You classified ${nonEssentialTx.length} transactions (${formatCurrency(nonEssentialTotal, currency)}) as non-essential or optional. Trimming 30% could add ${formatCurrency(Math.round(nonEssentialTotal * 0.3), currency)} to your savings.`,
      severity: 'info',
      metrics: {
        totalMajor: fromPaise(nonEssentialTotal),
        potentialSavingsMajor: fromPaise(Math.round(nonEssentialTotal * 0.3)),
      },
    });
  }

  // Persist fresh snapshot for current month (best effort)
  try {
    await FinancialInsight.deleteMany({ userId: uid, periodKey, source: 'rule_engine' });
    if (insights.length > 0) {
      await FinancialInsight.insertMany(
        insights.map((ins) => ({
          userId: uid,
          ...ins,
          periodKey,
          source: 'rule_engine',
          generatedAt: new Date(),
        }))
      );
    }
  } catch {
    // non-fatal
  }

  return {
    periodKey,
    hasData: true,
    insights,
    patterns: {
      smallTransactions: {
        count: smallTx.length,
        totalPaise: smallTotal,
        totalMajor: fromPaise(smallTotal),
        thresholdPaise: smallThreshold,
        thresholdMajor: fromPaise(smallThreshold),
        items: smallTx.slice(0, 10).map((t) => ({
          _id: t._id,
          title: t.title,
          amountMajor: fromPaise(t.amount),
          transactionDate: t.transactionDate,
          categoryName: t.categoryId?.name || 'Other',
          spendingClassification: t.spendingClassification,
        })),
      },
      foodDelivery: {
        count: foodDeliveryTx.length,
        totalPaise: foodDeliveryTotal,
        totalMajor: fromPaise(foodDeliveryTotal),
        items: foodDeliveryTx.slice(0, 10).map((t) => ({
          _id: t._id,
          title: t.title,
          amountMajor: fromPaise(t.amount),
          transactionDate: t.transactionDate,
          merchant: t.merchant,
          spendingClassification: t.spendingClassification,
        })),
      },
      nonEssentialSpend: {
        count: nonEssentialTx.length,
        totalPaise: nonEssentialTotal,
        totalMajor: fromPaise(nonEssentialTotal),
        potentialSavingsPaise: Math.round(nonEssentialTotal * 0.3),
        potentialSavingsMajor: fromPaise(Math.round(nonEssentialTotal * 0.3)),
      },
      classificationBreakdown: {
        essential: fromPaise(classificationBreakdown.essential),
        non_essential: fromPaise(classificationBreakdown.non_essential),
        optional: fromPaise(classificationBreakdown.optional),
        planned_purchase: fromPaise(classificationBreakdown.planned_purchase),
      },
      repeatedMerchants: repeatedMerchants.map((m) => ({
        ...m,
        totalMajor: fromPaise(m.total),
      })),
    },
    reviewTransactions: curExpenses
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 20)
      .map((t) => ({
        _id: t._id,
        title: t.title,
        merchant: t.merchant,
        categoryName: t.categoryId?.name || 'Other',
        categoryColor: t.categoryId?.color || '#64748B',
        amountMajor: fromPaise(t.amount),
        transactionDate: t.transactionDate,
        spendingClassification: t.spendingClassification,
      })),
    summary: {
      totalExpensePaise,
      totalExpenseMajor: fromPaise(totalExpensePaise),
      totalIncomePaise,
      totalIncomeMajor: fromPaise(totalIncomePaise),
      savingsRate: totalIncomePaise > 0 ? safePercent(totalIncomePaise - totalExpensePaise, totalIncomePaise) : 0,
    },
    aiEnabled: env.ai.enabled,
  };
}

/**
 * Optional LLM-backed Q&A receiving only minimal aggregated stats (never PII or raw secrets).
 * Gracefully falls back to deterministic rule-based insights when no AI key is configured.
 */
export async function askFinancialAssistant(userId, question, currency = 'INR') {
  const report = await generateSpendingInsights(userId, currency);
  const topInsights = report.insights.slice(0, 5).map((i) => `- ${i.title}: ${i.message}`).join('\n');

  const minimalContext = {
    totalIncome: report.summary.totalIncomeMajor,
    totalExpenses: report.summary.totalExpenseMajor,
    savingsRate: report.summary.savingsRate,
    currency,
    smallTransactionsCount: report.patterns.smallTransactions.count,
    smallTransactionsTotal: report.patterns.smallTransactions.totalMajor,
    foodDeliveryTotal: report.patterns.foodDelivery.totalMajor,
    nonEssentialTotal: report.patterns.nonEssentialSpend.totalMajor,
    keyInsights: report.insights.map((i) => i.message),
  };

  if (env.ai.enabled && env.ai.provider === 'openai') {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.ai.apiKey}`,
        },
        body: JSON.stringify({
          model: env.ai.model || 'gpt-4o-mini',
          temperature: 0.3,
          max_tokens: 350,
          messages: [
            {
              role: 'system',
              content:
                'You are PennyWise, an encouraging personal finance assistant. Answer concisely using ONLY the provided user metrics. Do not guarantee financial outcomes or invent numbers.',
            },
            {
              role: 'user',
              content: `User Metrics (this month): ${JSON.stringify(minimalContext)}\n\nQuestion: ${question}`,
            },
          ],
        }),
      });
      if (response.ok) {
        const json = await response.json();
        const answer = json.choices?.[0]?.message?.content?.trim();
        if (answer) {
          return { source: 'ai', answer, contextSummary: minimalContext };
        }
      }
    } catch {
      // fall through to rule-based response
    }
  }

  // Deterministic rule-based response (works offline with zero API keys!)
  const q = question.toLowerCase();
  let answer;
  if (!report.hasData) {
    answer =
      "You haven't recorded any expenses this month yet. Add a few transactions and I'll analyze your spending habits, savings rate, and opportunities to save.";
  } else if (q.includes('save') || q.includes('saving')) {
    answer = `Your current savings rate is ${report.summary.savingsRate}%. You have ${formatCurrency(report.patterns.nonEssentialSpend.totalPaise, currency)} marked as optional/non-essential — reducing that by 30% would free up roughly ${formatCurrency(report.patterns.nonEssentialSpend.potentialSavingsPaise, currency)} this month.`;
  } else if (q.includes('food') || q.includes('swiggy') || q.includes('zomato')) {
    answer = `This month you spent ${formatCurrency(report.patterns.foodDelivery.totalPaise, currency)} across ${report.patterns.foodDelivery.count} food delivery orders.`;
  } else if (q.includes('small')) {
    answer = `You made ${report.patterns.smallTransactions.count} small purchases under ${formatCurrency(report.patterns.smallTransactions.thresholdPaise, currency)}, totaling ${formatCurrency(report.patterns.smallTransactions.totalPaise, currency)}.`;
  } else {
    answer = `Here's a quick summary based on your real data this month:\n${topInsights || 'Your spending looks steady so far.'}`;
  }

  return {
    source: 'rule_engine',
    answer,
    note: env.ai.enabled
      ? undefined
      : 'Answered using PennyWise rule-based engine. Configure AI_API_KEY in backend/.env for conversational LLM insights.',
  };
}

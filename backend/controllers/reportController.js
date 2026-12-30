import { asyncHandler } from '../utils/errors.js';
import { Transaction } from '../models/Transaction.js';
import { startOfMonth, endOfMonth, startOfDay, endOfDay } from '../utils/dates.js';
import { safePercent } from '../utils/money.js';
import {
  generateCsvReport,
  generateExcelReport,
  generatePdfReport,
} from '../utils/exportGenerators.js';

async function loadReportData(userId, query) {
  const now = new Date();
  const start = query.startDate ? startOfDay(query.startDate) : startOfMonth(now);
  const end = query.endDate ? endOfDay(query.endDate) : endOfMonth(now);

  const filter = {
    userId,
    transactionDate: { $gte: start, $lte: end },
  };
  if (query.type === 'income' || query.type === 'expense') {
    filter.type = query.type;
  }

  const transactions = await Transaction.find(filter)
    .populate('categoryId', 'name color')
    .sort({ transactionDate: -1 })
    .lean();

  const totalIncomePaise = transactions
    .filter((t) => t.type === 'income')
    .reduce((a, t) => a + t.amount, 0);
  const totalExpensePaise = transactions
    .filter((t) => t.type === 'expense')
    .reduce((a, t) => a + t.amount, 0);

  const catMap = new Map();
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      const name = t.categoryId?.name || 'Other';
      catMap.set(name, (catMap.get(name) || 0) + t.amount);
    });
  const categoryBreakdown = [...catMap.entries()]
    .map(([name, totalPaise]) => ({
      name,
      totalPaise,
      percentage: safePercent(totalPaise, totalExpensePaise),
    }))
    .sort((a, b) => b.totalPaise - a.totalPaise);

  return {
    start,
    end,
    transactions,
    summary: {
      totalIncomePaise,
      totalExpensePaise,
      balancePaise: totalIncomePaise - totalExpensePaise,
    },
    categoryBreakdown,
  };
}

export const exportCsv = asyncHandler(async (req, res) => {
  const { transactions, start, end } = await loadReportData(req.userId, req.query);
  const csv = generateCsvReport(transactions, req.user.preferredCurrency || 'INR');
  const name = `pennywise-report-${start.toISOString().slice(0, 10)}-to-${end.toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.status(200).send(csv);
});

export const exportExcel = asyncHandler(async (req, res) => {
  const data = await loadReportData(req.userId, req.query);
  const buffer = await generateExcelReport({
    ...data,
    user: req.user,
    startDate: data.start,
    endDate: data.end,
    currencyCode: req.user.preferredCurrency || 'INR',
  });
  const name = `pennywise-report-${data.start.toISOString().slice(0, 10)}-to-${data.end.toISOString().slice(0, 10)}.xlsx`;
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.status(200).send(buffer);
});

export const exportPdf = asyncHandler(async (req, res) => {
  const data = await loadReportData(req.userId, req.query);
  const buffer = await generatePdfReport({
    ...data,
    user: req.user,
    startDate: data.start,
    endDate: data.end,
    currencyCode: req.user.preferredCurrency || 'INR',
  });
  const name = `pennywise-report-${data.start.toISOString().slice(0, 10)}-to-${data.end.toISOString().slice(0, 10)}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.status(200).send(buffer);
});

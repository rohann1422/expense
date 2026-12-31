import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, FileDown } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { StatCard } from '../components/StatCard.jsx';
import { IncomeExpenseBarChart } from '../charts/IncomeExpenseBarChart.jsx';
import { analyticsApi, insightApi, reportApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { downloadBlob, toInputDate } from '../utils/format.js';

export default function AnalyticsPage() {
  const toast = useToast();
  const { format, formatCompact } = useCurrency();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [monthly, setMonthly] = useState(null);
  const [yearly, setYearly] = useState(null);
  const [incExp, setIncExp] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);

  const [exportStart, setExportStart] = useState(toInputDate(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [exportEnd, setExportEnd] = useState(toInputDate(now));
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      analyticsApi.monthly({ year, month }),
      analyticsApi.yearly({ year }),
      analyticsApi.incomeExpense({ months: 6 }),
      insightApi.categoryComparison(3),
    ])
      .then(([mRes, yRes, ieRes, cRes]) => {
        setMonthly(mRes.data.data);
        setYearly(yRes.data.data);
        setIncExp(ieRes.data.data.series || []);
        setComparison(cRes.data.data);
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [year, month]);

  const handleExport = async (kind) => {
    setExporting(kind);
    try {
      const params = { startDate: exportStart, endDate: exportEnd };
      if (kind === 'csv') {
        const res = await reportApi.exportCsv(params);
        downloadBlob(res.data, `pennywise-report-${exportStart}-to-${exportEnd}.csv`);
      } else if (kind === 'excel') {
        const res = await reportApi.exportExcel(params);
        downloadBlob(res.data, `pennywise-report-${exportStart}-to-${exportEnd}.xlsx`);
      } else {
        const res = await reportApi.exportPdf(params);
        downloadBlob(res.data, `pennywise-report-${exportStart}-to-${exportEnd}.pdf`);
      }
      toast.success(`${kind.toUpperCase()} report downloaded.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setExporting('');
    }
  };

  if (loading && !monthly) {
    return <div className="pw-card p-10 text-center text-sm text-muted">Loading analytics & reports…</div>;
  }

  const mSum = monthly?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">
            Analytics & Reports
          </h1>
          <p className="text-sm text-muted">Deep financial trends, monthly comparisons, and downloadable statements.</p>
        </div>
        <div className="flex gap-2">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="pw-input !w-36">
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(year, i, 1).toLocaleString('en-IN', { month: 'long' })}
              </option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="pw-input !w-28">
            {[now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Monthly Financial Report Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Income" value={format(mSum.totalIncome || 0)} accent="emerald" />
        <StatCard label="Expenses" value={format(mSum.totalExpenses || 0)} accent="danger" />
        <StatCard label="Total Savings" value={format(mSum.totalSavings || 0)} accent="navy" />
        <StatCard label="Savings Rate" value={`${mSum.savingsRate ?? 0}%`} accent="purple" />
        <StatCard label="Budget Used" value={`${mSum.budgetUtilisationPct ?? 0}%`} accent="warning" />
      </div>

      {/* Export Reports Card */}
      <div className="pw-card p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="pw-label">Report Start Date</label>
            <input type="date" value={exportStart} onChange={(e) => setExportStart(e.target.value)} className="pw-input" />
          </div>
          <div>
            <label className="pw-label">Report End Date</label>
            <input type="date" value={exportEnd} onChange={(e) => setExportEnd(e.target.value)} className="pw-input" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={Boolean(exporting)} onClick={() => handleExport('pdf')} className="pw-btn-primary">
            <FileText size={15} /> {exporting === 'pdf' ? 'Exporting…' : 'Export PDF'}
          </button>
          <button type="button" disabled={Boolean(exporting)} onClick={() => handleExport('excel')} className="pw-btn-emerald">
            <FileSpreadsheet size={15} /> {exporting === 'excel' ? 'Exporting…' : 'Export Excel'}
          </button>
          <button type="button" disabled={Boolean(exporting)} onClick={() => handleExport('csv')} className="pw-btn-secondary">
            <FileDown size={15} /> {exporting === 'csv' ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Income vs Expense & Yearly Savings Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="pw-card p-5 sm:p-6">
          <h2 className="font-display text-base font-bold text-ink dark:text-white mb-1">
            Income vs Expense (6 Months)
          </h2>
          <p className="text-xs text-muted mb-4">Compare monthly inflows and outflows side by side</p>
          <IncomeExpenseBarChart data={incExp} />
        </div>

        <div className="pw-card p-5 sm:p-6">
          <h2 className="font-display text-base font-bold text-ink dark:text-white mb-1">
            Monthly Savings Analysis ({year})
          </h2>
          <p className="text-xs text-muted mb-4">Net savings trajectory throughout the year</p>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={yearly?.months || []} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(135,146,162,0.18)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8792A2' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#8792A2' }} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
              <Tooltip
                contentStyle={{ backgroundColor: '#9D174D', border: 'none', borderRadius: '10px', color: '#fff', fontSize: '12px' }}
                formatter={(v) => [format(v), 'Net Savings']}
              />
              <Line
                type="monotone"
                dataKey="savings"
                stroke="#EC4899"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#EC4899' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Comparison Table */}
      {comparison?.rows?.length > 0 && (
        <div className="pw-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-ink dark:text-white">
                Category Comparison Across Months
              </h2>
              <p className="text-xs text-muted">Spot which categories grew or improved</p>
            </div>
            <Download size={16} className="text-muted" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-[11px] font-semibold uppercase text-muted bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3 px-4">Category</th>
                  {comparison.buckets.map((b) => (
                    <th key={b.key} className="py-3 px-4 text-right">{b.label}</th>
                  ))}
                  <th className="py-3 px-4 text-right">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {comparison.rows.map((r) => (
                  <tr key={r.category}>
                    <td className="py-3 px-4 font-semibold text-ink dark:text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                      {r.category}
                    </td>
                    {comparison.buckets.map((b) => (
                      <td key={b.key} className="py-3 px-4 text-right tabular-nums text-xs">
                        {format(r.months[b.key] || 0)}
                      </td>
                    ))}
                    <td className={`py-3 px-4 text-right text-xs font-bold tabular-nums ${r.changePct > 0 ? 'text-danger' : 'text-emerald-600'}`}>
                      {r.changePct > 0 ? '+' : ''}{r.changePct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

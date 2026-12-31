import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  Target,
  Percent,
  Plus,
  ArrowRight,
  ShieldCheck,
  Repeat,
  FileText,
  Sparkles,
} from 'lucide-react';
import { StatCard } from '../components/StatCard.jsx';
import { CategoryIcon } from '../components/CategoryIcon.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { PageSkeleton } from '../components/Skeletons.jsx';
import { Modal } from '../components/Modal.jsx';
import { SpendingTrendChart } from '../charts/SpendingTrendChart.jsx';
import { CategoryDoughnutChart } from '../charts/CategoryDoughnutChart.jsx';
import { transactionApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { setDateRange } from '../redux/slices/uiSlice.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate } from '../utils/format.js';
import { DATE_RANGES, SPENDING_CLASSIFICATIONS } from '../utils/constants.js';

export default function DashboardPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();
  const { format } = useCurrency();

  const { user } = useSelector((s) => s.auth);
  const { dateRange, customStartDate, customEndDate, refreshKey } = useSelector((s) => s.ui);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPrevComparison, setShowPrevComparison] = useState(true);
  const [selectedTx, setSelectedTx] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = { period: dateRange };
    if (dateRange === 'custom' && customStartDate && customEndDate) {
      params.startDate = customStartDate;
      params.endDate = customEndDate;
    }

    transactionApi
      .summary(params)
      .then((res) => {
        if (active) setData(res.data.data);
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, 'Failed to load dashboard summary.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dateRange, customStartDate, customEndDate, refreshKey]);

  if (loading && !data) return <PageSkeleton />;

  const ov = data?.overview || {};
  const health = data?.financialHealth || {};
  const budgetProgress = data?.budgetProgress || [];
  const categoryBreakdown = data?.categoryBreakdown || [];
  const recentTx = data?.recentTransactions || [];
  const upcomingRecurring = data?.upcomingRecurring || [];
  const isEmpty = (ov.incomeCount || 0) === 0 && (ov.expenseCount || 0) === 0;

  const firstName = (user?.name || 'there').split(' ')[0];
  const barTone = (tone) =>
    tone === 'danger' ? 'bg-red-500' : tone === 'warning' ? 'bg-amber-500' : 'bg-emerald-500';
  const badgeTone = (tone) =>
    tone === 'danger'
      ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300'
      : tone === 'warning'
        ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
        : 'bg-mint text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300';

  return (
    <div className="space-y-6">
      {/* Greeting & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink dark:text-white tracking-tight">
            Good to see you, {firstName}
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Here’s your real-time financial snapshot — calculated directly from your records.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button type="button" onClick={() => navigate('/income')} className="pw-btn-secondary">
            <TrendingUp size={16} className="text-emerald-500" /> Record Income
          </button>
          <button type="button" onClick={() => navigate('/add-expense')} className="pw-btn-emerald">
            <Plus size={16} /> Add Expense
          </button>
        </div>
      </div>

      {/* Period Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {DATE_RANGES.filter((r) => r.value !== 'custom').map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => dispatch(setDateRange(r.value))}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              dateRange === r.value
                ? 'bg-navy text-white dark:bg-emerald-500'
                : 'bg-white dark:bg-[#2A1421] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-pink-900/50 hover:bg-slate-50'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* 6 Financial Overview KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          label="Total Income"
          value={format(ov.totalIncome || 0)}
          changePct={ov.incomeChangePct}
          subtext={`${ov.incomeCount || 0} entry(s)`}
          icon={TrendingUp}
          accent="emerald"
          onClick={() => navigate('/income')}
        />
        <StatCard
          label="Total Expenses"
          value={format(ov.totalExpenses || 0)}
          changePct={ov.expenseChangePct}
          invertTrend
          subtext={`${ov.expenseCount || 0} transaction(s)`}
          icon={TrendingDown}
          accent="danger"
          onClick={() => navigate('/transactions')}
        />
        <StatCard
          label="Remaining Balance"
          value={format(ov.remainingBalance || 0)}
          subtext={ov.remainingBalance >= 0 ? 'Positive cash flow' : 'Deficit this period'}
          icon={Wallet}
          accent="navy"
        />
        <StatCard
          label="Total Savings"
          value={format(ov.totalSavings || 0)}
          subtext="Net retained income"
          icon={PiggyBank}
          accent="emerald"
          onClick={() => navigate('/savings-goals')}
        />
        <StatCard
          label="Monthly Budget"
          value={ov.monthlyBudget > 0 ? format(ov.monthlyBudget) : 'Not set'}
          subtext={
            ov.monthlyBudget > 0
              ? ov.budgetRemaining >= 0
                ? `${format(ov.budgetRemaining)} left`
                : `${format(Math.abs(ov.budgetRemaining))} over`
              : 'Tap to set budget'
          }
          icon={Target}
          accent={ov.budgetUtilisationPct >= 100 ? 'danger' : ov.budgetUtilisationPct >= 70 ? 'warning' : 'blue'}
          onClick={() => navigate('/budgets')}
        />
        <StatCard
          label="Savings Rate"
          value={`${ov.savingsRate ?? 0}%`}
          subtext={`Expense ratio: ${health.expenseToIncomeRatio ?? 0}%`}
          icon={Percent}
          accent="purple"
        />
      </div>

      {isEmpty ? (
        <div className="pw-card">
          <EmptyState
            icon={FileText}
            title="You haven't recorded any expenses yet"
            description="Start by adding your first expense or recording your monthly income. Every chart, insight, and budget bar updates automatically from your real data."
            actionLabel="Add Your First Expense"
            onAction={() => navigate('/add-expense')}
          />
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 pw-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink dark:text-white">
                    Expense Overview
                  </h2>
                  <p className="text-xs text-muted">Daily spending trend vs previous period</p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPrevComparison}
                    onChange={(e) => setShowPrevComparison(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-500"
                  />
                  Compare previous
                </label>
              </div>
              <SpendingTrendChart data={data?.trend || []} showPrevious={showPrevComparison} />
            </div>

            <div className="lg:col-span-5 pw-card p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink dark:text-white">
                    Category-Wise Spending
                  </h2>
                  <p className="text-xs text-muted">Click any category to inspect transactions</p>
                </div>
              </div>
              <CategoryDoughnutChart
                data={categoryBreakdown}
                onSelectCategory={(cat) =>
                  navigate(`/transactions?categoryId=${cat.categoryId}`)
                }
              />
            </div>
          </div>

          {/* Budget Progress + Financial Health */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 pw-card p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink dark:text-white">
                    Budget Progress
                  </h2>
                  <p className="text-xs text-muted">Alerts trigger at 70%, 85%, and 100% utilisation</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/budgets')}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
                >
                  Manage <ArrowRight size={13} />
                </button>
              </div>

              {budgetProgress.length === 0 ? (
                <EmptyState
                  icon={Target}
                  title="No active budgets"
                  description="Set an overall monthly budget or category limits to get smart warning alerts."
                  actionLabel="Create Budget"
                  onAction={() => navigate('/budgets')}
                />
              ) : (
                <div className="space-y-4">
                  {budgetProgress.map((b) => (
                    <div key={b._id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: b.categoryColor }}
                          />
                          <span className="font-semibold text-ink dark:text-white truncate">{b.name}</span>
                          <span className={`pw-badge text-[10px] ${badgeTone(b.statusTone)}`}>
                            {b.statusLabel}
                          </span>
                        </div>
                        <div className="tabular-nums text-xs text-muted flex-shrink-0">
                          <strong className="text-ink dark:text-white">{format(b.spentMajor)}</strong> / {format(b.budgetMajor)}
                        </div>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barTone(b.statusTone)}`}
                          style={{ width: `${Math.min(100, b.utilisationPct)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-muted tabular-nums">
                        <span>{b.utilisationPct}% used</span>
                        <span>
                          {b.remainingMajor >= 0
                            ? `${format(b.remainingMajor)} remaining`
                            : `Exceeded by ${format(Math.abs(b.remainingMajor))}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Financial Health Summary */}
            <div className="lg:col-span-5 pw-card p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-mint text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 flex items-center justify-center">
                      <ShieldCheck size={17} />
                    </div>
                    <h2 className="font-display text-base font-bold text-ink dark:text-white">
                      Financial Health Summary
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/insights')}
                    className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-1"
                  >
                    <Sparkles size={12} /> Insights
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                    <div className="text-[11px] text-muted font-medium">Savings Rate</div>
                    <div className="font-display text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                      {health.savingsRate ?? 0}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                    <div className="text-[11px] text-muted font-medium">Expense / Income</div>
                    <div className="font-display text-lg font-bold text-ink dark:text-white tabular-nums mt-0.5">
                      {health.expenseToIncomeRatio ?? 0}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                    <div className="text-[11px] text-muted font-medium">Budget Used</div>
                    <div className="font-display text-lg font-bold text-ink dark:text-white tabular-nums mt-0.5">
                      {health.budgetUtilisationPct ?? 0}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                    <div className="text-[11px] text-muted font-medium">Spending Consistency</div>
                    <div className="font-display text-lg font-bold text-navy dark:text-sky-300 tabular-nums mt-0.5">
                      {health.spendingConsistency ?? 0}/100
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {(health.messages || []).map((msg, i) => (
                    <div
                      key={i}
                      className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 bg-mint/40 dark:bg-emerald-500/10 border border-emerald-200/50 dark:border-emerald-500/20 rounded-xl px-3.5 py-2.5"
                    >
                      {msg}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-muted">Overall Savings Goal Progress</span>
                  <span className="font-bold text-ink dark:text-white tabular-nums">
                    {health.savingsGoalProgressPct ?? 0}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-navy dark:bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${Math.min(100, health.savingsGoalProgressPct ?? 0)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Recent Transactions & Upcoming Recurring */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 pw-card overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-ink dark:text-white">
                  Recent Transactions
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/transactions')}
                  className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-1"
                >
                  View All <ArrowRight size={13} />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {recentTx.map((tx) => (
                  <button
                    key={tx._id}
                    type="button"
                    onClick={() => setSelectedTx(tx)}
                    className="w-full px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIcon
                        name={tx.categoryId?.icon}
                        color={tx.categoryId?.color || '#EC4899'}
                        size={16}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink dark:text-white truncate">
                          {tx.title}
                        </div>
                        <div className="text-xs text-muted truncate">
                          {tx.categoryId?.name || 'Other'} · {formatDate(tx.transactionDate)} · {tx.paymentMethod}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`text-sm font-bold tabular-nums flex-shrink-0 ${
                        tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-ink dark:text-white'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {format(tx.amountMajor)}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 pw-card p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Repeat size={17} className="text-emerald-500" />
                  <h2 className="font-display text-base font-bold text-ink dark:text-white">
                    Upcoming Payments
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/recurring')}
                  className="text-xs font-semibold text-emerald-600"
                >
                  All
                </button>
              </div>
              {upcomingRecurring.length === 0 ? (
                <p className="text-xs text-muted py-6 text-center">
                  No recurring bills or subscriptions scheduled yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {upcomingRecurring.map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink dark:text-white truncate">
                          {r.title}
                        </div>
                        <div className="text-[11px] text-muted capitalize">
                          Due {formatDate(r.nextDueDate)} · {r.frequency}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          r.type === 'income' ? 'text-emerald-600' : 'text-ink dark:text-white'
                        }`}
                      >
                        {r.type === 'income' ? '+' : '-'}
                        {format(r.amountMajor)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Transaction Detail Modal */}
      <Modal
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title={selectedTx?.title || 'Transaction Details'}
        subtitle={selectedTx ? `${selectedTx.type === 'income' ? 'Income' : 'Expense'} · ${formatDate(selectedTx.transactionDate)}` : ''}
      >
        {selectedTx && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
              <span className="text-muted">Amount</span>
              <span className={`font-display text-2xl font-extrabold tabular-nums ${selectedTx.type === 'income' ? 'text-emerald-600' : 'text-ink dark:text-white'}`}>
                {selectedTx.type === 'income' ? '+' : '-'}
                {format(selectedTx.amountMajor)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-muted">Category</div>
                <div className="font-semibold text-ink dark:text-white mt-0.5">{selectedTx.categoryId?.name || 'Other'}</div>
              </div>
              <div>
                <div className="text-muted">Payment Method</div>
                <div className="font-semibold text-ink dark:text-white mt-0.5">{selectedTx.paymentMethod}</div>
              </div>
              {selectedTx.merchant && (
                <div>
                  <div className="text-muted">Merchant</div>
                  <div className="font-semibold text-ink dark:text-white mt-0.5">{selectedTx.merchant}</div>
                </div>
              )}
              <div>
                <div className="text-muted">Classification</div>
                <div className="font-semibold text-ink dark:text-white mt-0.5">
                  {SPENDING_CLASSIFICATIONS.find((c) => c.value === selectedTx.spendingClassification)?.label || 'Essential'}
                </div>
              </div>
            </div>
            {selectedTx.description && (
              <div className="text-xs">
                <div className="text-muted mb-1">Notes</div>
                <p className="text-ink dark:text-slate-200 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">{selectedTx.description}</p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelectedTx(null)} className="pw-btn-secondary">
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTx(null);
                  navigate('/transactions');
                }}
                className="pw-btn-primary"
              >
                Open Transactions
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

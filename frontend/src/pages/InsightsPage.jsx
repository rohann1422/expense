import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  AlertTriangle,
  Info,
  CheckCircle2,
  AlertCircle,
  Send,
  Loader2,
  Utensils,
  Coins,
  TrendingUp,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { insightApi, transactionApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate } from '../utils/format.js';
import { SPENDING_CLASSIFICATIONS } from '../utils/constants.js';

export default function InsightsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { format } = useCurrency();

  const [data, setData] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaHistory, setQaHistory] = useState([]);

  const loadInsights = useCallback(async () => {
    setLoading(true);
    try {
      const [insRes, cmpRes] = await Promise.all([
        insightApi.get(),
        insightApi.categoryComparison(3),
      ]);
      setData(insRes.data.data);
      setComparison(cmpRes.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const handleReclassify = async (txId, newCls) => {
    try {
      await transactionApi.update(txId, { spendingClassification: newCls });
      toast.success('Classification updated.');
      loadInsights();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setAsking(true);
    try {
      const res = await insightApi.ask(q);
      setQaHistory((prev) => [{ question: q, ...res.data.data }, ...prev.slice(0, 4)]);
      setQuestion('');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setAsking(false);
    }
  };

  const sevConfig = (sev) => {
    if (sev === 'danger') return { icon: AlertCircle, cls: 'border-red-200 bg-red-50/70 dark:bg-red-500/10 dark:border-red-500/30', iconCls: 'text-red-500' };
    if (sev === 'warning') return { icon: AlertTriangle, cls: 'border-amber-200 bg-amber-50/70 dark:bg-amber-500/10 dark:border-amber-500/30', iconCls: 'text-amber-500' };
    if (sev === 'positive') return { icon: CheckCircle2, cls: 'border-emerald-200 bg-mint/50 dark:bg-emerald-500/10 dark:border-emerald-500/30', iconCls: 'text-emerald-600' };
    return { icon: Info, cls: 'border-slate-200 bg-white dark:bg-[#2A1421] dark:border-pink-900/50', iconCls: 'text-navy dark:text-sky-400' };
  };

  if (loading && !data) {
    return <div className="pw-card p-10 text-center text-sm text-muted">Analyzing your spending behaviour…</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white flex items-center gap-2">
          <Sparkles size={22} className="text-emerald-500" /> Your Spending Behaviour
        </h1>
        <p className="text-sm text-muted mt-0.5">
          Data-backed spending patterns calculated strictly from your real transaction history.
        </p>
      </div>

      {/* Assistant Q&A Panel */}
      <div className="pw-card p-5 sm:p-6 bg-gradient-to-br from-navy to-navy-700 text-white border-none">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display text-base font-bold">Ask PennyWise Assistant</h2>
            <p className="text-xs text-slate-300">
              {data?.aiEnabled
                ? 'Powered by secure AI using only your aggregated monthly metrics.'
                : 'Powered by PennyWise rule-based analytics engine (no external API key required).'}
            </p>
          </div>
        </div>
        <form onSubmit={handleAsk} className="flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder='Ask e.g. "How much am I saving?" or "What about food delivery?"'
            className="flex-1 rounded-xl bg-white/10 border border-white/20 px-4 py-2.5 text-sm text-white placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <button type="submit" disabled={asking} className="pw-btn-emerald">
            {asking ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />} Ask
          </button>
        </form>
        {qaHistory.length > 0 && (
          <div className="mt-4 space-y-2.5">
            {qaHistory.map((item, idx) => (
              <div key={idx} className="rounded-xl bg-white/10 p-3.5 text-xs space-y-1">
                <div className="font-semibold text-emerald-300">Q: {item.question}</div>
                <div className="text-slate-100 whitespace-pre-line leading-relaxed">{item.answer}</div>
                {item.note && <div className="text-[10px] text-slate-300/80 pt-1">{item.note}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {!data?.hasData ? (
        <div className="pw-card">
          <EmptyState
            icon={Sparkles}
            title="Not enough spending data yet"
            description="Record a few expenses this month so PennyWise can surface real patterns like small purchases, food delivery habits, and budget trends."
            actionLabel="Add Expense"
            onAction={() => navigate('/add-expense')}
          />
        </div>
      ) : (
        <>
          {/* Highlight Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="pw-card p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
                <Coins size={15} className="text-amber-500" /> Small Purchases
              </div>
              <div className="font-display text-2xl font-extrabold text-ink dark:text-white mt-2 tabular-nums">
                {data.patterns.smallTransactions.count} txns
              </div>
              <p className="text-xs text-muted mt-1 tabular-nums">
                {format(data.patterns.smallTransactions.totalMajor)} below {format(data.patterns.smallTransactions.thresholdMajor)}
              </p>
            </div>
            <div className="pw-card p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
                <Utensils size={15} className="text-orange-500" /> Food Delivery
              </div>
              <div className="font-display text-2xl font-extrabold text-ink dark:text-white mt-2 tabular-nums">
                {format(data.patterns.foodDelivery.totalMajor)}
              </div>
              <p className="text-xs text-muted mt-1">
                Across {data.patterns.foodDelivery.count} detected delivery order(s)
              </p>
            </div>
            <div className="pw-card p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
                <TrendingUp size={15} className="text-emerald-500" /> Savings Potential
              </div>
              <div className="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
                {format(data.patterns.nonEssentialSpend.potentialSavingsMajor)}
              </div>
              <p className="text-xs text-muted mt-1">
                If optional/non-essential spend drops by 30%
              </p>
            </div>
          </div>

          {/* Insight Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.insights.map((ins, idx) => {
              const cfg = sevConfig(ins.severity);
              const Icon = cfg.icon;
              return (
                <div key={idx} className={`rounded-2xl border p-4 flex items-start gap-3.5 ${cfg.cls}`}>
                  <Icon size={20} className={`mt-0.5 flex-shrink-0 ${cfg.iconCls}`} />
                  <div>
                    <h3 className="font-display font-bold text-sm text-ink dark:text-white">{ins.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{ins.message}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Classification Review Table */}
          <div className="pw-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="font-display text-base font-bold text-ink dark:text-white">
                Review Spending Classifications
              </h2>
              <p className="text-xs text-muted mt-0.5">
                You stay in control — label purchases as Essential, Non-Essential, Optional, or Planned Purchase.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-[11px] font-semibold uppercase tracking-wider text-muted bg-slate-50/70 dark:bg-slate-800/40">
                    <th className="py-3 px-4">Transaction</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {(data.reviewTransactions || []).map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-semibold text-ink dark:text-white">{t.title}</td>
                      <td className="py-3 px-4 text-xs text-muted">{t.categoryName}</td>
                      <td className="py-3 px-4 text-xs text-muted whitespace-nowrap">{formatDate(t.transactionDate)}</td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">{format(t.amountMajor)}</td>
                      <td className="py-3 px-4 text-right">
                        <select
                          value={t.spendingClassification || 'essential'}
                          onChange={(e) => handleReclassify(t._id, e.target.value)}
                          className="rounded-lg border border-slate-200 dark:border-pink-900/60 bg-white dark:bg-[#24121D] px-2.5 py-1.5 text-xs font-medium"
                        >
                          {SPENDING_CLASSIFICATIONS.map((c) => (
                            <option key={c.value} value={c.value}>{c.label}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Month-over-Month Category Comparison Table */}
          {comparison?.rows?.length > 0 && (
            <div className="pw-card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="font-display text-base font-bold text-ink dark:text-white">Category Comparison</h2>
                <p className="text-xs text-muted">How each spending category evolved across recent months.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-[11px] font-semibold uppercase tracking-wider text-muted bg-slate-50/70 dark:bg-slate-800/40">
                      <th className="py-3 px-4">Category</th>
                      {comparison.buckets.map((b) => (
                        <th key={b.key} className="py-3 px-4 text-right">{b.shortLabel}</th>
                      ))}
                      <th className="py-3 px-4 text-right">MoM Change</th>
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
        </>
      )}
    </div>
  );
}

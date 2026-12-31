import React, { useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import {
  ShoppingBag,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Trash2,
  Loader2,
} from 'lucide-react';
import { purchaseApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate } from '../utils/format.js';

export default function PurchaseAssistantPage() {
  const toast = useToast();
  const { format, symbol } = useCurrency();
  const expenseCategories = useSelector((s) => s.auth.categories.filter((c) => c.type === 'expense'));

  const [form, setForm] = useState({
    productName: '',
    amount: '',
    categoryId: expenseCategories[0]?._id || '',
    isNecessary: false,
    isPlanned: false,
    canWait: true,
    availableMonthlyBudget: '',
    notes: '',
  });
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await purchaseApi.history();
      setHistory(res.data.data);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (!form.categoryId) {
      toast.error('Please select a category.');
      return;
    }
    setEvaluating(true);
    try {
      const payload = {
        productName: form.productName,
        amount: Number(form.amount),
        categoryId: form.categoryId,
        isNecessary: form.isNecessary,
        isPlanned: form.isPlanned,
        canWait: form.canWait,
        availableMonthlyBudget:
          form.availableMonthlyBudget !== '' ? Number(form.availableMonthlyBudget) : null,
        notes: form.notes,
        saveDecision: true,
      };
      const res = await purchaseApi.evaluate(payload);
      setResult(res.data.data);
      toast.success('Purchase evaluated and saved for review.');
      loadHistory();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setEvaluating(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await purchaseApi.updateStatus(id, status);
      toast.success('Decision updated.');
      loadHistory();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await purchaseApi.remove(id);
      setHistory((prev) => prev.filter((x) => x._id !== id));
      toast.success('Evaluation removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const recMeta = (rec) => {
    if (rec === 'good_to_buy') {
      return { label: 'Good to Buy', icon: CheckCircle2, cls: 'bg-mint/70 border-emerald-300 text-emerald-800 dark:bg-emerald-500/15 dark:border-emerald-500/40 dark:text-emerald-300' };
    }
    if (rec === 'avoid_for_now') {
      return { label: 'Avoid for Now', icon: ShieldAlert, cls: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-500/15 dark:border-red-500/40 dark:text-red-300' };
    }
    return { label: 'Consider Waiting', icon: Clock, cls: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/15 dark:border-amber-500/40 dark:text-amber-300' };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white flex items-center gap-2">
          <ShoppingBag size={22} className="text-emerald-500" /> Should I Buy This?
        </h1>
        <p className="text-sm text-muted mt-0.5">
          Check the real impact on your remaining budget, category cap, and savings before buying.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form */}
        <form onSubmit={handleEvaluate} className="lg:col-span-6 pw-card p-6 space-y-4">
          <h2 className="font-display font-bold text-base text-ink dark:text-white">Evaluate a Purchase</h2>
          <div>
            <label className="pw-label">Product or Item Name *</label>
            <input
              required
              value={form.productName}
              onChange={(e) => setForm({ ...form, productName: e.target.value })}
              placeholder="e.g. Wireless Headphones, Smartwatch"
              className="pw-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Price ({symbol}) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="3000"
                className="pw-input tabular-nums"
              />
            </div>
            <div>
              <label className="pw-label">Category *</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="pw-input"
              >
                {expenseCategories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="pw-label">Available Monthly Budget (leave blank to auto-calculate)</label>
            <input
              type="number"
              min="0"
              value={form.availableMonthlyBudget}
              onChange={(e) => setForm({ ...form, availableMonthlyBudget: e.target.value })}
              placeholder="Auto-fetched from your live budget & balance"
              className="pw-input tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            {[
              { key: 'isNecessary', label: 'Is this necessary?' },
              { key: 'isPlanned', label: 'Was this planned?' },
              { key: 'canWait', label: 'Can this wait?' },
            ].map((q) => (
              <label
                key={q.key}
                className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                  form[q.key]
                    ? 'border-emerald-500 bg-mint/50 dark:bg-emerald-500/15 text-ink dark:text-white'
                    : 'border-slate-200 dark:border-slate-700 text-muted'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form[q.key]}
                  onChange={(e) => setForm({ ...form, [q.key]: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-500"
                />
                {q.label}
              </label>
            ))}
          </div>

          <div>
            <label className="pw-label">Additional Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Why do you want this right now?"
              className="pw-input"
            />
          </div>

          <button type="submit" disabled={evaluating} className="pw-btn-emerald w-full py-3">
            {evaluating ? <Loader2 size={16} className="animate-spin" /> : 'Evaluate Purchase'}
          </button>
        </form>

        {/* Result Panel */}
        <div className="lg:col-span-6 pw-card p-6 flex flex-col justify-between">
          {result ? (
            <div className="space-y-5">
              {(() => {
                const meta = recMeta(result.recommendation);
                const Icon = meta.icon;
                return (
                  <div className={`rounded-2xl border p-5 ${meta.cls}`}>
                    <div className="flex items-center gap-2.5">
                      <Icon size={24} />
                      <h3 className="font-display text-xl font-extrabold">{meta.label}</h3>
                    </div>
                    <p className="text-sm mt-2 leading-relaxed">{result.recommendationText}</p>
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <div className="text-muted">Remaining Budget (Before)</div>
                  <div className="font-display text-lg font-bold text-ink dark:text-white mt-0.5 tabular-nums">
                    {format(result.evaluationDetails.remainingMonthlyBudgetMajor)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <div className="text-muted">Remaining Budget (After)</div>
                  <div className={`font-display text-lg font-bold mt-0.5 tabular-nums ${result.evaluationDetails.projectedRemainingBudgetMajor < 0 ? 'text-danger' : 'text-emerald-600'}`}>
                    {format(result.evaluationDetails.projectedRemainingBudgetMajor)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <div className="text-muted">Savings Impact</div>
                  <div className="font-display text-lg font-bold text-ink dark:text-white mt-0.5 tabular-nums">
                    -{format(result.evaluationDetails.savingsImpactMajor)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
                  <div className="text-muted">{result.categoryName} Budget Impact</div>
                  <div className="font-display text-lg font-bold text-ink dark:text-white mt-0.5 tabular-nums">
                    {result.evaluationDetails.categoryBudgetMajor > 0
                      ? `${result.evaluationDetails.categoryUtilisationBefore}% → ${result.evaluationDetails.categoryUtilisationAfter}%`
                      : 'No cat. cap'}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted mb-2">
                  Actionable Suggestions
                </h4>
                <ul className="space-y-1.5 text-sm text-ink dark:text-slate-200">
                  {result.suggestions.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 flex-shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-[11px] text-muted border-t border-slate-100 dark:border-slate-800 pt-3">
                {result.disclaimer}
              </p>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-14 h-14 rounded-2xl bg-mint dark:bg-emerald-500/15 text-emerald-600 flex items-center justify-center mb-4">
                <ShoppingBag size={26} />
              </div>
              <h3 className="font-display font-bold text-base text-ink dark:text-white">
                Pause before you click “Buy Now”
              </h3>
              <p className="text-xs text-muted max-w-xs mt-1.5 leading-relaxed">
                Enter an item and price on the left to see how it affects your real remaining monthly budget and category limits.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Saved History */}
      {history.length > 0 && (
        <div className="pw-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display font-bold text-base text-ink dark:text-white">Saved Purchase Decisions</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-[11px] font-semibold uppercase text-muted bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Recommendation</th>
                  <th className="py-3 px-4 text-right">Outcome</th>
                  <th className="py-3 px-4 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {history.map((h) => {
                  const meta = recMeta(h.recommendation);
                  return (
                    <tr key={h._id}>
                      <td className="py-3 px-4 font-semibold text-ink dark:text-white">
                        {h.productName}
                        <div className="text-[11px] text-muted font-normal">{h.categoryId?.name}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-muted whitespace-nowrap">{formatDate(h.createdAt)}</td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">{format(h.amountMajor)}</td>
                      <td className="py-3 px-4">
                        <span className={`pw-badge border text-[11px] ${meta.cls}`}>{meta.label}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <select
                          value={h.decisionStatus}
                          onChange={(e) => handleStatusChange(h._id, e.target.value)}
                          className="rounded-lg border border-slate-200 dark:border-pink-900/60 bg-white dark:bg-[#24121D] px-2 py-1 text-xs"
                        >
                          <option value="pending">Pending</option>
                          <option value="waiting">Waiting</option>
                          <option value="bought">Bought</option>
                          <option value="skipped">Skipped</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button type="button" onClick={() => handleDelete(h._id)} className="p-1.5 text-slate-400 hover:text-danger">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

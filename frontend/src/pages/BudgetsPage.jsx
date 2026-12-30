import React, { useEffect, useState, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Plus, PiggyBank, Edit2, Trash2, TrendingUp, TrendingDown } from 'lucide-react';
import { Modal } from '../components/Modal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { CategoryIcon } from '../components/CategoryIcon.jsx';
import { budgetApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { triggerRefresh } from '../redux/slices/uiSlice.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { toInputDate } from '../utils/format.js';

const EMPTY = {
  name: '',
  categoryId: '',
  budgetAmount: '',
  periodType: 'monthly',
  startDate: '',
  endDate: '',
  alertThresholds: '70,85,100',
};

export default function BudgetsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { format } = useCurrency();
  const expenseCategories = useSelector((s) => s.auth.categories.filter((c) => c.type === 'expense'));

  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await budgetApi.list();
      setBudgets(res.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditingId(b._id);
    setForm({
      name: b.name,
      categoryId: b.categoryId?._id || '',
      budgetAmount: String(b.budgetAmountMajor),
      periodType: b.periodType,
      startDate: toInputDate(b.startDate),
      endDate: toInputDate(b.endDate),
      alertThresholds: (b.alertThresholds || [70, 85, 100]).join(','),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const thresholds = form.alertThresholds
        .split(',')
        .map((n) => Number(n.trim()))
        .filter((n) => Number.isFinite(n) && n > 0 && n <= 200);

      const payload = {
        name: form.name,
        categoryId: form.categoryId || null,
        budgetAmount: Number(form.budgetAmount),
        periodType: form.periodType,
        ...(form.periodType === 'custom'
          ? { startDate: form.startDate, endDate: form.endDate }
          : {}),
        alertThresholds: thresholds.length ? thresholds : [70, 85, 100],
      };

      if (editingId) {
        await budgetApi.update(editingId, payload);
        toast.success('Budget updated.');
      } else {
        await budgetApi.create(payload);
        toast.success('Budget created!');
      }
      setModalOpen(false);
      dispatch(triggerRefresh());
      loadBudgets();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (b) => {
    if (!window.confirm(`Delete budget "${b.name}"?`)) return;
    try {
      await budgetApi.remove(b._id);
      toast.success('Budget deleted.');
      dispatch(triggerRefresh());
      loadBudgets();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const barColor = (tone) =>
    tone === 'danger' ? 'bg-red-500' : tone === 'warning' ? 'bg-amber-500' : 'bg-emerald-500';
  const badgeClass = (tone) =>
    tone === 'danger'
      ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300'
      : tone === 'warning'
        ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
        : 'bg-mint text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300';

  const overallBudget = budgets.find((b) => !b.categoryId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">Smart Budgets</h1>
          <p className="text-sm text-muted">Plan overall monthly caps and category-specific limits with automatic alerts.</p>
        </div>
        <button type="button" onClick={openCreate} className="pw-btn-emerald">
          <Plus size={16} /> Create Budget
        </button>
      </div>

      {/* Encouraging Overall Status Banner */}
      {overallBudget && (
        <div
          className={`rounded-2xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            overallBudget.status === 'exceeded'
              ? 'bg-red-50/80 border-red-200 dark:bg-red-500/10 dark:border-red-500/30'
              : 'bg-mint/60 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30'
          }`}
        >
          <div>
            <div className="font-display font-bold text-base text-ink dark:text-white">
              {overallBudget.status === 'exceeded'
                ? 'Your monthly spending has crossed your planned budget.'
                : "Great job! You're managing your spending well this month."}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
              Spent {format(overallBudget.spentMajor)} of {format(overallBudget.budgetAmountMajor)} ({overallBudget.utilisationPct}% used)
              {overallBudget.remainingMajor >= 0
                ? ` · ${format(overallBudget.remainingMajor)} remaining`
                : ` · ${format(Math.abs(overallBudget.remainingMajor))} over limit`}
            </p>
          </div>
          <span className={`pw-badge ${badgeClass(overallBudget.statusTone)}`}>
            {overallBudget.statusLabel}
          </span>
        </div>
      )}

      {loading ? (
        <div className="pw-card p-10 text-center text-sm text-muted">Loading budgets…</div>
      ) : budgets.length === 0 ? (
        <div className="pw-card">
          <EmptyState
            icon={PiggyBank}
            title="No budgets configured yet"
            description="Set an overall monthly budget or category budgets (Food, Shopping, Travel) to stay comfortably ahead of your spending."
            actionLabel="Create Your First Budget"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((b) => (
            <div key={b._id} className="pw-card-hover p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryIcon
                    name={b.categoryId?.icon || 'PiggyBank'}
                    color={b.categoryId?.color || '#14213D'}
                    size={18}
                  />
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-ink dark:text-white truncate">{b.name}</h3>
                    <p className="text-xs text-muted capitalize">
                      {b.categoryId?.name || 'All Categories'} · {b.periodType}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <span className={`pw-badge mr-1 ${badgeClass(b.statusTone)}`}>{b.statusLabel}</span>
                  <button type="button" onClick={() => openEdit(b)} className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50">
                    <Edit2 size={14} />
                  </button>
                  <button type="button" onClick={() => handleDelete(b)} className="p-1.5 rounded-lg text-slate-400 hover:text-danger hover:bg-red-50">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-baseline mb-1.5 tabular-nums">
                  <span className="font-display text-xl font-extrabold text-ink dark:text-white">
                    {format(b.spentMajor)}
                  </span>
                  <span className="text-xs text-muted">of {format(b.budgetAmountMajor)}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor(b.statusTone)}`}
                    style={{ width: `${Math.min(100, b.utilisationPct)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="tabular-nums text-muted">
                  {b.remainingMajor >= 0 ? (
                    <>Remaining: <strong className="text-ink dark:text-white">{format(b.remainingMajor)}</strong></>
                  ) : (
                    <>Overspent by: <strong className="text-danger">{format(b.overspentMajor)}</strong></>
                  )}
                </span>
                <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${b.changeVsPreviousPct > 0 ? 'text-danger' : 'text-emerald-600'}`}>
                  {b.changeVsPreviousPct > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {b.changeVsPreviousPct > 0 ? '+' : ''}{b.changeVsPreviousPct}% vs last mo
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Budget' : 'Create Budget'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="pw-label">Budget Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Monthly Overall Budget, Food Budget" className="pw-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Category (optional)</label>
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="pw-input">
                <option value="">Overall (All Categories)</option>
                {expenseCategories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="pw-label">Budget Limit *</label>
              <input type="number" step="0.01" min="1" required value={form.budgetAmount} onChange={(e) => setForm({ ...form, budgetAmount: e.target.value })} className="pw-input tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Period Type</label>
              <select value={form.periodType} onChange={(e) => setForm({ ...form, periodType: e.target.value })} className="pw-input">
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>
            <div>
              <label className="pw-label">Alert Thresholds (%)</label>
              <input value={form.alertThresholds} onChange={(e) => setForm({ ...form, alertThresholds: e.target.value })} placeholder="70,85,100" className="pw-input" />
            </div>
          </div>
          {form.periodType === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="pw-label">Start Date</label>
                <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="pw-input" />
              </div>
              <div>
                <label className="pw-label">End Date</label>
                <input type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="pw-input" />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="pw-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="pw-btn-emerald">{saving ? 'Saving…' : 'Save Budget'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Plus, Repeat, Pause, Play, XCircle, Trash2, RefreshCw } from 'lucide-react';
import { Modal } from '../components/Modal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { CategoryIcon } from '../components/CategoryIcon.jsx';
import { recurringApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { triggerRefresh } from '../redux/slices/uiSlice.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate, toInputDate } from '../utils/format.js';
import { PAYMENT_METHODS, RECURRING_FREQUENCIES } from '../utils/constants.js';

const EMPTY = {
  title: '',
  amount: '',
  type: 'expense',
  categoryId: '',
  paymentMethod: 'UPI',
  merchant: '',
  description: '',
  frequency: 'monthly',
  startDate: toInputDate(),
  endDate: '',
};

export default function RecurringPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { format } = useCurrency();
  const categories = useSelector((s) => s.auth.categories);

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ activeCount: 0, pausedCount: 0, estimatedMonthlyExpenseMajor: 0 });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await recurringApi.list();
      setItems(res.data.data.items);
      setSummary(res.data.data.summary);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredCats = categories.filter((c) => c.type === form.type);

  const openCreate = () => {
    const firstExp = categories.find((c) => c.type === 'expense');
    setForm({ ...EMPTY, categoryId: firstExp?._id || '' });
    setModalOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await recurringApi.create({
        ...form,
        amount: Number(form.amount),
        endDate: form.endDate || null,
      });
      toast.success('Recurring payment scheduled.');
      setModalOpen(false);
      dispatch(triggerRefresh());
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (item, status) => {
    try {
      await recurringApi.update(item._id, { status });
      toast.success(`Marked "${item.title}" as ${status}.`);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete recurring payment "${item.title}"?`)) return;
    try {
      await recurringApi.remove(item._id);
      toast.success('Recurring payment deleted.');
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleProcessDue = async () => {
    setProcessing(true);
    try {
      const res = await recurringApi.processDue();
      toast.success(res.data.message);
      dispatch(triggerRefresh());
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  const statusBadge = (status) => {
    if (status === 'active') return 'bg-mint text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300';
    if (status === 'paused') return 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300';
    return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">
            Recurring Payments & Subscriptions
          </h1>
          <p className="text-sm text-muted">
            Automate bills, rent, salary, and subscriptions with duplicate-proof processing.
          </p>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          <button type="button" disabled={processing} onClick={handleProcessDue} className="pw-btn-secondary">
            <RefreshCw size={15} className={processing ? 'animate-spin' : ''} /> Process Due Now
          </button>
          <button type="button" onClick={openCreate} className="pw-btn-emerald">
            <Plus size={16} /> Add Recurring
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Est. Monthly Commitment" value={format(summary.estimatedMonthlyExpenseMajor)} icon={Repeat} accent="navy" />
        <StatCard label="Active Schedules" value={summary.activeCount} icon={Repeat} accent="emerald" />
        <StatCard label="Paused" value={summary.pausedCount} icon={Pause} accent="warning" />
      </div>

      {loading ? (
        <div className="pw-card p-10 text-center text-sm text-muted">Loading schedules…</div>
      ) : items.length === 0 ? (
        <div className="pw-card">
          <EmptyState
            icon={Repeat}
            title="No recurring payments yet"
            description="Track rent, electricity bills, mobile recharge, OTT subscriptions, gym memberships, or monthly salary."
            actionLabel="Schedule First Payment"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div key={item._id} className="pw-card p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryIcon name={item.categoryId?.icon} color={item.categoryId?.color || '#6366F1'} size={18} />
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-ink dark:text-white truncate">{item.title}</h3>
                    <p className="text-xs text-muted capitalize">
                      {item.categoryId?.name} · {item.frequency} · {item.paymentMethod}
                    </p>
                  </div>
                </div>
                <span className={`pw-badge capitalize ${statusBadge(item.status)}`}>{item.status}</span>
              </div>

              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[11px] text-muted">Next Due Date</div>
                  <div className="text-sm font-semibold text-ink dark:text-white">{formatDate(item.nextDueDate)}</div>
                  {item.isDueSoon && (
                    <div className="text-[11px] font-semibold text-amber-600 mt-0.5">
                      Due in {item.daysUntilDue === 0 ? 'today' : `${item.daysUntilDue} day(s)`}
                    </div>
                  )}
                </div>
                <div className={`font-display text-xl font-extrabold tabular-nums ${item.type === 'income' ? 'text-emerald-600' : 'text-ink dark:text-white'}`}>
                  {item.type === 'income' ? '+' : '-'}{format(item.amountMajor)}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                {item.status === 'active' && (
                  <button type="button" onClick={() => updateStatus(item, 'paused')} className="pw-btn-ghost text-xs">
                    <Pause size={13} /> Pause
                  </button>
                )}
                {item.status === 'paused' && (
                  <button type="button" onClick={() => updateStatus(item, 'active')} className="pw-btn-ghost text-xs text-emerald-600">
                    <Play size={13} /> Resume
                  </button>
                )}
                {item.status !== 'cancelled' && (
                  <button type="button" onClick={() => updateStatus(item, 'cancelled')} className="pw-btn-ghost text-xs text-amber-600">
                    <XCircle size={13} /> Cancel
                  </button>
                )}
                <button type="button" onClick={() => handleDelete(item)} className="pw-btn-ghost text-xs text-danger">
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Recurring Transaction">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {['expense', 'income'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  const first = categories.find((c) => c.type === t);
                  setForm({ ...form, type: t, categoryId: first?._id || '' });
                }}
                className={`py-2 rounded-xl text-sm font-semibold capitalize border transition-all ${
                  form.type === t
                    ? 'bg-navy text-white border-navy dark:bg-emerald-500 dark:border-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 text-muted'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div>
            <label className="pw-label">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Rent, Netflix, Monthly Salary" className="pw-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Amount *</label>
              <input type="number" step="0.01" min="1" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="pw-input tabular-nums" />
            </div>
            <div>
              <label className="pw-label">Frequency *</label>
              <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="pw-input">
                {RECURRING_FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Category *</label>
              <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="pw-input">
                {filteredCats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="pw-label">Payment Method</label>
              <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="pw-input">
                {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Start Date *</label>
              <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="pw-input" />
            </div>
            <div>
              <label className="pw-label">End Date (optional)</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="pw-input" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="pw-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="pw-btn-emerald">{saving ? 'Saving…' : 'Schedule'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

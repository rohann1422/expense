import React, { useEffect, useState, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Wallet, TrendingUp, Edit2, Trash2, Search } from 'lucide-react';
import { StatCard } from '../components/StatCard.jsx';
import { Modal } from '../components/Modal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { incomeApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { triggerRefresh } from '../redux/slices/uiSlice.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate, toInputDate } from '../utils/format.js';
import { INCOME_SOURCES, PAYMENT_METHODS, RECURRING_FREQUENCIES } from '../utils/constants.js';

const EMPTY_FORM = {
  title: '',
  amount: '',
  source: 'Salary',
  transactionDate: toInputDate(),
  paymentMethod: 'Net Banking',
  description: '',
  isRecurring: false,
  frequency: 'monthly',
};

export default function IncomePage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { format } = useCurrency();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ monthlyIncome: 0, yearlyIncome: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadIncome = useCallback(async () => {
    setLoading(true);
    try {
      const res = await incomeApi.list({ search: search || undefined, limit: 50 });
      setItems(res.data.data.items);
      setSummary(res.data.data.summary);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadIncome();
  }, [loadIncome]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title,
      amount: String(item.amountMajor),
      source: item.source || 'Salary',
      transactionDate: toInputDate(item.transactionDate),
      paymentMethod: item.paymentMethod || 'Net Banking',
      description: item.description || '',
      isRecurring: Boolean(item.isRecurring),
      frequency: 'monthly',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount) };
      if (editingId) {
        await incomeApi.update(editingId, payload);
        toast.success('Income updated.');
      } else {
        await incomeApi.create(payload);
        toast.success('Income recorded!');
      }
      setModalOpen(false);
      dispatch(triggerRefresh());
      loadIncome();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete income "${item.title}"?`)) return;
    try {
      await incomeApi.remove(item._id);
      toast.success('Income deleted.');
      dispatch(triggerRefresh());
      loadIncome();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">Income Management</h1>
          <p className="text-sm text-muted">Track salary, freelance earnings, bonuses, and other inflows separately from expenses.</p>
        </div>
        <button type="button" onClick={openCreate} className="pw-btn-emerald">
          <Plus size={16} /> Record Income
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="This Month's Income" value={format(summary.monthlyIncome)} icon={Wallet} accent="emerald" />
        <StatCard label="This Year's Income" value={format(summary.yearlyIncome)} icon={TrendingUp} accent="navy" />
        <StatCard label="Income Records" value={items.length} subtext="Total matching entries" icon={Wallet} accent="blue" />
      </div>

      <div className="pw-card p-4">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search income title, source, notes…"
            className="pw-input pl-10"
          />
        </div>
      </div>

      <div className="pw-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-muted">Loading income history…</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No income records yet"
            description="Add your monthly salary, freelance payments, or bonuses to unlock savings rate analytics."
            actionLabel="Record Your First Income"
            onAction={openCreate}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-[11px] font-semibold uppercase tracking-wider text-muted bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3.5 px-4 text-xs text-muted whitespace-nowrap">{formatDate(item.transactionDate)}</td>
                    <td className="py-3.5 px-4 font-semibold text-ink dark:text-white">{item.title}</td>
                    <td className="py-3.5 px-4">
                      <span className="pw-badge bg-mint text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        {item.source || item.categoryId?.name || 'Income'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted">{item.paymentMethod}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      +{format(item.amountMajor)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => openEdit(item)} className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50">
                          <Edit2 size={15} />
                        </button>
                        <button type="button" onClick={() => handleDelete(item)} className="p-1.5 rounded-lg text-slate-400 hover:text-danger hover:bg-red-50">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Income' : 'Record Income'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="pw-label">Income Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. December Salary, Freelance Project" className="pw-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Amount *</label>
              <input type="number" step="0.01" min="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="pw-input tabular-nums" />
            </div>
            <div>
              <label className="pw-label">Date *</label>
              <input type="date" required value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} className="pw-input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Source</label>
              <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="pw-input">
                {INCOME_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="pw-label">Payment Method</label>
              <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="pw-input">
                {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
              </select>
            </div>
          </div>
          {!editingId && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isRecurring}
                  onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-500"
                />
                Recurring income
              </label>
              {form.isRecurring && (
                <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="pw-input !w-36 !py-1.5">
                  {RECURRING_FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              )}
            </div>
          )}
          <div>
            <label className="pw-label">Notes</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="pw-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="pw-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="pw-btn-emerald">{saving ? 'Saving…' : 'Save Income'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

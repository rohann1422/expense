import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Target, ArrowUpCircle, ArrowDownCircle, Edit2, Trash2 } from 'lucide-react';
import { Modal } from '../components/Modal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { savingsApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate, toInputDate } from '../utils/format.js';

const EMPTY_GOAL = {
  goalName: '',
  targetAmount: '',
  currentAmount: '',
  targetDate: '',
  priority: 'medium',
  description: '',
};

export default function SavingsGoalsPage() {
  const toast = useToast();
  const { format } = useCurrency();

  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({ totalTargetMajor: 0, totalSavedMajor: 0, overallProgressPct: 0, completedCount: 0 });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_GOAL);
  const [saving, setSaving] = useState(false);

  const [contribGoal, setContribGoal] = useState(null);
  const [contribForm, setContribForm] = useState({ amount: '', type: 'deposit', note: '' });

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await savingsApi.list();
      setGoals(res.data.data.items);
      setSummary(res.data.data.summary);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_GOAL);
    setModalOpen(true);
  };

  const openEdit = (g) => {
    setEditingId(g._id);
    setForm({
      goalName: g.goalName,
      targetAmount: String(g.targetAmountMajor),
      currentAmount: String(g.currentAmountMajor),
      targetDate: g.targetDate ? toInputDate(g.targetDate) : '',
      priority: g.priority,
      description: g.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        goalName: form.goalName,
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount || 0),
        targetDate: form.targetDate || null,
        priority: form.priority,
        description: form.description,
      };
      if (editingId) {
        await savingsApi.update(editingId, payload);
        toast.success('Savings goal updated.');
      } else {
        await savingsApi.create(payload);
        toast.success('Savings goal created!');
      }
      setModalOpen(false);
      loadGoals();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleContribution = async (e) => {
    e.preventDefault();
    try {
      await savingsApi.contribute(contribGoal._id, {
        amount: Number(contribForm.amount),
        type: contribForm.type,
        note: contribForm.note,
      });
      toast.success(
        contribForm.type === 'deposit'
          ? 'Contribution added! (Not counted as an expense.)'
          : 'Amount withdrawn from goal.'
      );
      setContribGoal(null);
      setContribForm({ amount: '', type: 'deposit', note: '' });
      loadGoals();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (g) => {
    if (!window.confirm(`Delete savings goal "${g.goalName}"?`)) return;
    try {
      await savingsApi.remove(g._id);
      toast.success('Goal deleted.');
      loadGoals();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const priorityCls = (p) =>
    p === 'high'
      ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300'
      : p === 'medium'
        ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">Savings Goals</h1>
          <p className="text-sm text-muted">Track milestones without double-counting goal allocations as expenses.</p>
        </div>
        <button type="button" onClick={openCreate} className="pw-btn-emerald">
          <Plus size={16} /> New Goal
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Saved Across Goals" value={format(summary.totalSavedMajor)} icon={Target} accent="emerald" />
        <StatCard label="Combined Target" value={format(summary.totalTargetMajor)} icon={Target} accent="navy" />
        <StatCard label="Overall Progress" value={`${summary.overallProgressPct}%`} subtext={`${summary.completedCount} completed`} icon={Target} accent="purple" />
      </div>

      {loading ? (
        <div className="pw-card p-10 text-center text-sm text-muted">Loading savings goals…</div>
      ) : goals.length === 0 ? (
        <div className="pw-card">
          <EmptyState
            icon={Target}
            title="Create your first savings goal"
            description="Plan for an emergency fund, new laptop, vacation, or any personal milestone."
            actionLabel="Create Savings Goal"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => (
            <div key={g._id} className="pw-card-hover p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-base text-ink dark:text-white">{g.goalName}</h3>
                    <span className={`pw-badge text-[10px] capitalize ${priorityCls(g.priority)}`}>{g.priority}</span>
                    {g.status === 'completed' && (
                      <span className="pw-badge text-[10px] bg-mint text-emerald-700">Completed</span>
                    )}
                  </div>
                  {g.description && <p className="text-xs text-muted mt-1">{g.description}</p>}
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => openEdit(g)} className="p-1.5 text-slate-400 hover:text-emerald-600"><Edit2 size={14} /></button>
                  <button type="button" onClick={() => handleDelete(g)} className="p-1.5 text-slate-400 hover:text-danger"><Trash2 size={14} /></button>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-baseline mb-1.5 tabular-nums">
                  <span className="font-display text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {format(g.currentAmountMajor)}
                  </span>
                  <span className="text-xs text-muted">of {format(g.targetAmountMajor)} ({g.progressPct}%)</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, g.progressPct)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-muted">
                <div>Remaining: <strong className="text-ink dark:text-white tabular-nums">{format(g.remainingMajor)}</strong></div>
                <div className="text-right">
                  {g.targetDate ? `Target: ${formatDate(g.targetDate)}` : 'No target date'}
                </div>
                {g.requiredMonthlyMajor > 0 && g.status !== 'completed' && (
                  <div className="col-span-2 text-emerald-700 dark:text-emerald-400 font-medium">
                    Need {format(g.requiredMonthlyMajor)}/month to hit your target on time.
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => { setContribGoal(g); setContribForm({ amount: '', type: 'deposit', note: '' }); }}
                  className="pw-btn-emerald flex-1 !py-2 text-xs"
                >
                  <ArrowUpCircle size={14} /> Add Money
                </button>
                <button
                  type="button"
                  disabled={g.currentAmountMajor <= 0}
                  onClick={() => { setContribGoal(g); setContribForm({ amount: '', type: 'withdrawal', note: '' }); }}
                  className="pw-btn-secondary flex-1 !py-2 text-xs disabled:opacity-40"
                >
                  <ArrowDownCircle size={14} /> Withdraw
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Goal Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Savings Goal' : 'New Savings Goal'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="pw-label">Goal Name *</label>
            <input required value={form.goalName} onChange={(e) => setForm({ ...form, goalName: e.target.value })} placeholder="e.g. New Laptop, Emergency Fund" className="pw-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Target Amount *</label>
              <input type="number" step="0.01" min="1" required value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} className="pw-input tabular-nums" />
            </div>
            <div>
              <label className="pw-label">Current Saved</label>
              <input type="number" step="0.01" min="0" value={form.currentAmount} onChange={(e) => setForm({ ...form, currentAmount: e.target.value })} className="pw-input tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pw-label">Target Date</label>
              <input type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} className="pw-input" />
            </div>
            <div>
              <label className="pw-label">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="pw-input">
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="pw-label">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="pw-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="pw-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="pw-btn-emerald">{saving ? 'Saving…' : 'Save Goal'}</button>
          </div>
        </form>
      </Modal>

      {/* Contribution Modal */}
      <Modal
        open={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={contribForm.type === 'deposit' ? `Add Money to ${contribGoal?.goalName}` : `Withdraw from ${contribGoal?.goalName}`}
      >
        <form onSubmit={handleContribution} className="space-y-4">
          <div>
            <label className="pw-label">Amount *</label>
            <input type="number" step="0.01" min="1" required value={contribForm.amount} onChange={(e) => setContribForm({ ...contribForm, amount: e.target.value })} className="pw-input tabular-nums text-lg font-bold" />
          </div>
          <div>
            <label className="pw-label">Note</label>
            <input value={contribForm.note} onChange={(e) => setContribForm({ ...contribForm, note: e.target.value })} placeholder="e.g. Monthly savings allocation" className="pw-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setContribGoal(null)} className="pw-btn-secondary">Cancel</button>
            <button type="submit" className={contribForm.type === 'deposit' ? 'pw-btn-emerald' : 'pw-btn-primary'}>
              {contribForm.type === 'deposit' ? 'Add Contribution' : 'Confirm Withdrawal'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

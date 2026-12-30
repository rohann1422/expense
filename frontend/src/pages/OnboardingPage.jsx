import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ArrowRight, ArrowLeft, Plus, X, Loader2 } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { authApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { setAuthBundle } from '../redux/slices/authSlice.js';
import { useToast } from '../hooks/useToast.js';
import { CURRENCIES, FINANCIAL_GOALS } from '../utils/constants.js';
import { formatMoney } from '../utils/format.js';

const DEFAULT_CAT_NAMES = [
  'Food',
  'Transportation',
  'Shopping',
  'Rent',
  'Bills',
  'Entertainment',
  'Health',
  'Education',
  'Groceries',
  'Travel',
  'Subscriptions',
  'Investments',
  'Other',
];

export default function OnboardingPage() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState(user?.name || '');
  const [occupation, setOccupation] = useState(user?.occupation || '');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState(user?.preferredCurrency || 'INR');
  const [salaryDate, setSalaryDate] = useState(1);
  const [financialGoals, setFinancialGoals] = useState(['Save more money', 'Reduce unnecessary spending']);
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [customCategories, setCustomCategories] = useState([]);
  const [newCatName, setNewCatName] = useState('');

  const toggleGoal = (goal) => {
    setFinancialGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const addCustomCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    if (
      DEFAULT_CAT_NAMES.some((c) => c.toLowerCase() === trimmed.toLowerCase()) ||
      customCategories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      toast.info('That category is already included.');
      return;
    }
    setCustomCategories((prev) => [...prev, { name: trimmed, icon: 'Tag', color: '#10B981' }]);
    setNewCatName('');
  };

  const incomeNum = Number(monthlyIncome) || 0;
  const budgetNum = Number(monthlyBudget) || 0;
  const targetSavings = Math.max(0, incomeNum - budgetNum);

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      const res = await authApi.onboarding({
        name: name || user?.name,
        occupation,
        monthlyIncome: incomeNum,
        preferredCurrency,
        salaryDate: Number(salaryDate) || 1,
        financialGoals,
        monthlyBudget: budgetNum,
        customCategories,
      });
      dispatch(setAuthBundle(res.data.data));
      toast.success('You’re all set! Welcome to PennyWise.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const steps = ['Personal Info', 'Financial Goals', 'Monthly Budget', 'Categories'];

  return (
    <div className="min-h-screen bg-canvas dark:bg-[#0B1120] py-10 px-4 flex flex-col items-center">
      <div className="mb-8">
        <Logo size="lg" showTagline />
      </div>

      {/* Stepper */}
      <div className="w-full max-w-2xl mb-6">
        <div className="flex items-center justify-between">
          {steps.map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <div key={label} className="flex-1 flex flex-col items-center relative">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all z-10 ${
                    done
                      ? 'bg-emerald-500 text-white'
                      : active
                        ? 'bg-navy text-white ring-4 ring-navy/10 dark:bg-emerald-500 dark:ring-emerald-500/20'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {done ? <Check size={16} /> : num}
                </div>
                <span className={`text-[11px] mt-1.5 font-semibold hidden sm:block ${active ? 'text-ink dark:text-white' : 'text-muted'}`}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="w-full max-w-2xl pw-card p-6 sm:p-9">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-ink dark:text-white">
                  Tell us about yourself
                </h2>
                <p className="text-sm text-muted mt-1">We’ll customize currencies, formatting, and salary tracking.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="pw-label">Full Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="pw-input" placeholder="Your name" />
                </div>
                <div>
                  <label className="pw-label">Occupation</label>
                  <input value={occupation} onChange={(e) => setOccupation(e.target.value)} className="pw-input" placeholder="e.g. Student, Engineer, Freelancer" />
                </div>
                <div>
                  <label className="pw-label">Monthly Income</label>
                  <input
                    type="number"
                    min="0"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    className="pw-input tabular-nums"
                    placeholder="e.g. 30000"
                  />
                </div>
                <div>
                  <label className="pw-label">Preferred Currency</label>
                  <select value={preferredCurrency} onChange={(e) => setPreferredCurrency(e.target.value)} className="pw-input">
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.symbol} {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="pw-label">Monthly Salary Date (Day of Month)</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={salaryDate}
                    onChange={(e) => setSalaryDate(e.target.value)}
                    className="pw-input max-w-[140px]"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-ink dark:text-white">
                  What are your financial goals?
                </h2>
                <p className="text-sm text-muted mt-1">Select as many as apply — you can update these anytime.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FINANCIAL_GOALS.map((goal) => {
                  const selected = financialGoals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      className={`flex items-center justify-between gap-3 p-4 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-emerald-500 bg-mint/50 dark:bg-emerald-500/15 text-ink dark:text-white'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span className="text-sm font-semibold">{goal}</span>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                          selected ? 'bg-emerald-500 text-white' : 'border border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-ink dark:text-white">
                  Set your initial monthly budget
                </h2>
                <p className="text-sm text-muted mt-1">This is completely flexible and can be changed anytime.</p>
              </div>

              <div>
                <label className="pw-label">Monthly Budget Limit ({preferredCurrency})</label>
                <input
                  type="number"
                  min="0"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  className="pw-input text-lg font-bold tabular-nums"
                  placeholder={incomeNum ? String(Math.round(incomeNum * 0.8)) : 'e.g. 25000'}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
                  <div className="text-[11px] font-semibold uppercase text-muted">Monthly Income</div>
                  <div className="font-display text-lg font-bold text-ink dark:text-white mt-1 tabular-nums">
                    {formatMoney(incomeNum, preferredCurrency)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
                  <div className="text-[11px] font-semibold uppercase text-muted">Planned Budget</div>
                  <div className="font-display text-lg font-bold text-navy dark:text-sky-300 mt-1 tabular-nums">
                    {formatMoney(budgetNum, preferredCurrency)}
                  </div>
                </div>
                <div className="rounded-xl bg-mint/60 dark:bg-emerald-500/15 p-4">
                  <div className="text-[11px] font-semibold uppercase text-emerald-700 dark:text-emerald-300">Target Savings</div>
                  <div className="font-display text-lg font-bold text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">
                    {formatMoney(targetSavings, preferredCurrency)}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-ink dark:text-white">
                  Expense categories
                </h2>
                <p className="text-sm text-muted mt-1">
                  We’ve prepared 13 smart default categories. Add any custom ones below.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {DEFAULT_CAT_NAMES.map((c) => (
                  <span key={c} className="pw-badge bg-slate-100 dark:bg-slate-800 text-ink dark:text-slate-200 py-1.5 px-3">
                    {c}
                  </span>
                ))}
                {customCategories.map((c) => (
                  <span key={c.name} className="pw-badge bg-mint text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 py-1.5 px-3">
                    {c.name}
                    <button
                      type="button"
                      onClick={() => setCustomCategories((prev) => prev.filter((x) => x.name !== c.name))}
                      className="ml-1 hover:text-danger"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomCategory())}
                  placeholder="Add custom category (e.g. Pets, Gym)"
                  className="pw-input"
                />
                <button type="button" onClick={addCustomCategory} className="pw-btn-secondary whitespace-nowrap">
                  <Plus size={16} /> Add
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-100 dark:border-slate-800">
          {step > 1 ? (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="pw-btn-secondary">
              <ArrowLeft size={16} /> Back
            </button>
          ) : (
            <span />
          )}

          {step < 4 ? (
            <button type="button" onClick={() => setStep((s) => s + 1)} className="pw-btn-primary">
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button type="button" onClick={handleFinish} disabled={submitting} className="pw-btn-emerald">
              {submitting ? <Loader2 size={16} className="animate-spin" /> : 'Launch Dashboard'}
              {!submitting && <ArrowRight size={16} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Wallet,
  Palette,
  Bell,
  Shield,
  Tags,
  Plus,
  Trash2,
  Download,
  LogOut,
  Loader2,
} from 'lucide-react';
import { settingsApi, authApi, categoryApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { setAuthBundle, clearAuth, setCategoriesLocal } from '../redux/slices/authSlice.js';
import { useTheme } from '../hooks/useTheme.js';
import { useToast } from '../hooks/useToast.js';
import { CURRENCIES, FINANCIAL_GOALS } from '../utils/constants.js';
import { downloadBlob } from '../utils/format.js';

const TABS = [
  { id: 'profile', label: 'Personal Profile', icon: User },
  { id: 'finance', label: 'Financial Preferences', icon: Wallet },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
];

export default function SettingsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const categories = useSelector((s) => s.auth.categories);

  const [tab, setTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    occupation: '',
    preferredCurrency: 'INR',
    monthlyIncome: 0,
    salaryDate: 1,
    financialGoals: [],
    dateFormat: 'DD MMM YYYY',
    smallTransactionThreshold: 200,
    notificationPreferences: {
      emailNotifications: true,
      budgetAlerts: true,
      spendingAlerts: true,
      recurringReminders: true,
      savingsMilestones: true,
      monthlyReports: true,
    },
  });

  const [newCat, setNewCat] = useState({ name: '', type: 'expense', color: '#10B981' });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [deletePwd, setDeletePwd] = useState('');

  useEffect(() => {
    settingsApi
      .get()
      .then((res) => {
        const { user, settings } = res.data.data;
        setProfile({
          name: user.name || '',
          email: user.email || '',
          phone: user.phone || '',
          occupation: user.occupation || '',
          preferredCurrency: user.preferredCurrency || 'INR',
          monthlyIncome: (user.monthlyIncome || 0) / 100,
          salaryDate: user.salaryDate || 1,
          financialGoals: user.financialGoals || [],
          dateFormat: settings.dateFormat || 'DD MMM YYYY',
          smallTransactionThreshold: settings.smallTransactionThresholdMajor || 200,
          notificationPreferences: settings.notificationPreferences || {},
        });
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const saveSettings = async (patch) => {
    setSaving(true);
    try {
      const res = await settingsApi.update(patch);
      dispatch(setAuthBundle({ user: res.data.data.user, settings: res.data.data.settings }));
      toast.success('Settings saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleGoal = (goal) => {
    setProfile((p) => ({
      ...p,
      financialGoals: p.financialGoals.includes(goal)
        ? p.financialGoals.filter((g) => g !== goal)
        : [...p.financialGoals, goal],
    }));
  };

  const addCategory = async (e) => {
    e.preventDefault();
    if (!newCat.name.trim()) return;
    try {
      const res = await categoryApi.create(newCat);
      dispatch(setCategoriesLocal([...categories, res.data.data]));
      setNewCat({ name: '', type: 'expense', color: '#10B981' });
      toast.success('Category added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const removeCategory = async (cat) => {
    try {
      const res = await categoryApi.remove(cat._id);
      const list = await categoryApi.list();
      dispatch(setCategoriesLocal(list.data.data));
      toast.success(res.data.message || 'Category removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    try {
      const res = await authApi.changePassword(pwd);
      if (res.data.data?.accessToken) {
        dispatch(setAuthBundle({ accessToken: res.data.data.accessToken }));
      }
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleLogoutAll = async () => {
    try {
      await authApi.logoutAll();
      dispatch(clearAuth());
      toast.success('Logged out of all sessions.');
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDownloadData = async () => {
    try {
      const res = await authApi.exportData();
      downloadBlob(res.data, 'pennywise-personal-data.json');
      toast.success('Personal data export downloaded.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!window.confirm('Permanently delete your PennyWise account and ALL financial records? This cannot be undone.')) return;
    try {
      await authApi.deleteAccount(deletePwd);
      dispatch(clearAuth());
      toast.success('Account deleted.');
      navigate('/register');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <div className="pw-card p-10 text-center text-sm text-muted">Loading settings…</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">Profile & Settings</h1>
        <p className="text-sm text-muted">Manage your personal info, currency, theme, notifications, and account security.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-3 pw-card p-2 h-fit space-y-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-navy text-white dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon size={16} /> {t.label}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-9 pw-card p-6 space-y-6">
          {tab === 'profile' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveSettings({ name: profile.name, phone: profile.phone, occupation: profile.occupation });
              }}
              className="space-y-4 max-w-lg"
            >
              <h2 className="font-display font-bold text-lg text-ink dark:text-white">Personal Profile</h2>
              <div>
                <label className="pw-label">Full Name</label>
                <input required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="pw-input" />
              </div>
              <div>
                <label className="pw-label">Email Address</label>
                <input disabled value={profile.email} className="pw-input opacity-70 cursor-not-allowed" />
              </div>
              <div>
                <label className="pw-label">Mobile Number</label>
                <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+91 98765 43210" className="pw-input" />
              </div>
              <div>
                <label className="pw-label">Occupation</label>
                <input value={profile.occupation} onChange={(e) => setProfile({ ...profile, occupation: e.target.value })} className="pw-input" />
              </div>
              <button type="submit" disabled={saving} className="pw-btn-emerald">
                {saving ? <Loader2 size={15} className="animate-spin" /> : 'Save Profile'}
              </button>
            </form>
          )}

          {tab === 'finance' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveSettings({
                  preferredCurrency: profile.preferredCurrency,
                  currency: profile.preferredCurrency,
                  monthlyIncome: Number(profile.monthlyIncome),
                  salaryDate: Number(profile.salaryDate),
                  dateFormat: profile.dateFormat,
                  smallTransactionThreshold: Number(profile.smallTransactionThreshold),
                  financialGoals: profile.financialGoals,
                });
              }}
              className="space-y-5 max-w-xl"
            >
              <h2 className="font-display font-bold text-lg text-ink dark:text-white">Financial Preferences</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="pw-label">Default Currency</label>
                  <select value={profile.preferredCurrency} onChange={(e) => setProfile({ ...profile, preferredCurrency: e.target.value })} className="pw-input">
                    {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.symbol} {c.code} — {c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="pw-label">Date Format</label>
                  <select value={profile.dateFormat} onChange={(e) => setProfile({ ...profile, dateFormat: e.target.value })} className="pw-input">
                    <option value="DD MMM YYYY">DD MMM YYYY (30 Dec 2026)</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div>
                  <label className="pw-label">Expected Monthly Income</label>
                  <input type="number" min="0" value={profile.monthlyIncome} onChange={(e) => setProfile({ ...profile, monthlyIncome: e.target.value })} className="pw-input tabular-nums" />
                </div>
                <div>
                  <label className="pw-label">Salary Date (Day)</label>
                  <input type="number" min="1" max="31" value={profile.salaryDate} onChange={(e) => setProfile({ ...profile, salaryDate: e.target.value })} className="pw-input" />
                </div>
                <div className="sm:col-span-2">
                  <label className="pw-label">Small Transaction Insight Threshold</label>
                  <input type="number" min="10" value={profile.smallTransactionThreshold} onChange={(e) => setProfile({ ...profile, smallTransactionThreshold: e.target.value })} className="pw-input max-w-xs tabular-nums" />
                </div>
              </div>
              <div>
                <label className="pw-label">Financial Goals</label>
                <div className="flex flex-wrap gap-2">
                  {FINANCIAL_GOALS.map((g) => {
                    const active = profile.financialGoals.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGoal(g)}
                        className={`pw-badge py-1.5 px-3 border transition-all ${
                          active ? 'bg-mint text-emerald-800 border-emerald-400' : 'border-slate-200 dark:border-slate-700 text-muted'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button type="submit" disabled={saving} className="pw-btn-emerald">Save Preferences</button>
            </form>
          )}

          {tab === 'categories' && (
            <div className="space-y-5">
              <h2 className="font-display font-bold text-lg text-ink dark:text-white">Manage Categories</h2>
              <form onSubmit={addCategory} className="flex flex-wrap gap-2.5 items-end">
                <div className="flex-1 min-w-[180px]">
                  <label className="pw-label">New Category Name</label>
                  <input required value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="e.g. Pets, Gym, Gifts" className="pw-input" />
                </div>
                <div>
                  <label className="pw-label">Type</label>
                  <select value={newCat.type} onChange={(e) => setNewCat({ ...newCat, type: e.target.value })} className="pw-input">
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
                <div>
                  <label className="pw-label">Color</label>
                  <input type="color" value={newCat.color} onChange={(e) => setNewCat({ ...newCat, color: e.target.value })} className="h-[42px] w-14 rounded-xl border border-slate-200 p-1 cursor-pointer" />
                </div>
                <button type="submit" className="pw-btn-emerald"><Plus size={15} /> Add</button>
              </form>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {categories.map((c) => (
                  <div key={c._id} className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: c.color }} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-ink dark:text-white truncate">{c.name}</div>
                        <div className="text-[10px] text-muted capitalize">{c.type}</div>
                      </div>
                    </div>
                    {!c.isDefault && (
                      <button type="button" onClick={() => removeCategory(c)} className="text-slate-400 hover:text-danger">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg text-ink dark:text-white">Appearance</h2>
              <p className="text-sm text-muted">Choose your preferred theme across PennyWise.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg">
                {[
                  { id: 'light', label: 'Light Mode', desc: 'Crisp & bright' },
                  { id: 'dark', label: 'Dark Mode', desc: 'Easy on the eyes' },
                  { id: 'system', label: 'System Theme', desc: 'Matches your OS' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTheme(opt.id);
                      saveSettings({ theme: opt.id });
                    }}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      theme === opt.id
                        ? 'border-emerald-500 bg-mint/50 dark:bg-emerald-500/15'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-semibold text-sm text-ink dark:text-white">{opt.label}</div>
                    <div className="text-xs text-muted mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4 max-w-lg">
              <h2 className="font-display font-bold text-lg text-ink dark:text-white">Notification Preferences</h2>
              {[
                { key: 'emailNotifications', label: 'Email Notifications' },
                { key: 'budgetAlerts', label: 'Budget Alerts (70%, 85%, 100%)' },
                { key: 'spendingAlerts', label: 'Unusual Spending Alerts' },
                { key: 'recurringReminders', label: 'Recurring Payment Reminders' },
                { key: 'savingsMilestones', label: 'Savings Goal Milestones' },
                { key: 'monthlyReports', label: 'Monthly Financial Report Ready' },
              ].map((pref) => (
                <label key={pref.key} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 cursor-pointer">
                  <span className="text-sm font-medium text-ink dark:text-white">{pref.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(profile.notificationPreferences[pref.key])}
                    onChange={(e) => {
                      const updated = {
                        ...profile.notificationPreferences,
                        [pref.key]: e.target.checked,
                      };
                      setProfile({ ...profile, notificationPreferences: updated });
                      saveSettings({ notificationPreferences: updated });
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-500"
                  />
                </label>
              ))}
            </div>
          )}

          {tab === 'security' && (
            <div className="space-y-6 max-w-lg">
              <h2 className="font-display font-bold text-lg text-ink dark:text-white">Security & Data</h2>

              <form onSubmit={handleChangePassword} className="space-y-3 pb-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-ink dark:text-white">Change Password</h3>
                <input type="password" required placeholder="Current password" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} className="pw-input" />
                <input type="password" required minLength={8} placeholder="New password (min 8 chars, letter & number)" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} className="pw-input" />
                <input type="password" required placeholder="Confirm new password" value={pwd.confirmPassword} onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })} className="pw-input" />
                <button type="submit" className="pw-btn-primary">Update Password</button>
              </form>

              <div className="flex flex-wrap gap-3 pb-6 border-b border-slate-100 dark:border-slate-800">
                <button type="button" onClick={handleDownloadData} className="pw-btn-secondary">
                  <Download size={15} /> Download Personal Data (JSON)
                </button>
                <button type="button" onClick={handleLogoutAll} className="pw-btn-secondary text-amber-700 dark:text-amber-400">
                  <LogOut size={15} /> Logout All Sessions
                </button>
              </div>

              <form onSubmit={handleDeleteAccount} className="space-y-3 p-4 rounded-2xl bg-red-50/70 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30">
                <h3 className="text-sm font-bold text-danger">Danger Zone — Delete Account</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Enter your password to permanently erase your account and all financial records.
                </p>
                <input type="password" required placeholder="Confirm your password" value={deletePwd} onChange={(e) => setDeletePwd(e.target.value)} className="pw-input" />
                <button type="submit" className="pw-btn-danger">Delete Account Permanently</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

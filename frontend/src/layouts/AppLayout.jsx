import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PlusCircle,
  Wallet,
  PiggyBank,
  Sparkles,
  ShoppingBag,
  Target,
  Repeat,
  BarChart3,
  Calendar,
  Bell,
  Settings,
  Search,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User as UserIcon,
} from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { useTheme } from '../hooks/useTheme.js';
import { useToast } from '../hooks/useToast.js';
import {
  setDateRange,
  setCustomDates,
  setGlobalSearch,
  setSidebarOpen,
  setUnreadNotifications,
} from '../redux/slices/uiSlice.js';
import { clearAuth } from '../redux/slices/authSlice.js';
import { authApi, notificationApi } from '../services/endpoints.js';
import { DATE_RANGES } from '../utils/constants.js';
import { cn } from '../utils/format.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/add-expense', label: 'Add Expense', icon: PlusCircle },
  { to: '/income', label: 'Income', icon: Wallet },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/insights', label: 'Spending Insights', icon: Sparkles },
  { to: '/purchase-assistant', label: 'Purchase Assistant', icon: ShoppingBag },
  { to: '/savings-goals', label: 'Savings Goals', icon: Target },
  { to: '/recurring', label: 'Recurring Payments', icon: Repeat },
  { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/calendar', label: 'Financial Calendar', icon: Calendar },
  { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { toggleTheme } = useTheme();

  const { user } = useSelector((s) => s.auth);
  const { dateRange, customStartDate, customEndDate, globalSearch, sidebarOpen, unreadNotifications, refreshKey } =
    useSelector((s) => s.ui);

  const [profileOpen, setProfileOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [tempStart, setTempStart] = useState(customStartDate);
  const [tempEnd, setTempEnd] = useState(customEndDate);

  useEffect(() => {
    notificationApi
      .list({ limit: 1 })
      .then((res) => dispatch(setUnreadNotifications(res.data.data.unreadCount || 0)))
      .catch(() => {});
  }, [dispatch, refreshKey, location.pathname]);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // continue clearing local state
    }
    dispatch(clearAuth());
    toast.success('Signed out safely.');
    navigate('/login');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (location.pathname !== '/transactions') {
      navigate('/transactions');
    }
  };

  const handleDateChange = (val) => {
    if (val === 'custom') {
      setCustomModalOpen(true);
    } else {
      dispatch(setDateRange(val));
    }
  };

  const applyCustomDates = (e) => {
    e.preventDefault();
    if (tempStart && tempEnd) {
      dispatch(setCustomDates({ startDate: tempStart, endDate: tempEnd }));
      setCustomModalOpen(false);
    }
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#280F20] border-r border-slate-200/80 dark:border-pink-900/40">
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
        <Logo size="md" />
        <button
          type="button"
          onClick={() => dispatch(setSidebarOpen(false))}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => dispatch(setSidebarOpen(false))}
              className={({ isActive }) =>
                cn(
                  'group flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all',
                  isActive
                    ? 'bg-navy text-white shadow-sm dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-ink dark:hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      size={18}
                      strokeWidth={isActive ? 2.2 : 1.9}
                      className={cn(
                        'flex-shrink-0',
                        isActive ? 'text-emerald-400 dark:text-emerald-300' : 'text-slate-400 group-hover:text-ink dark:group-hover:text-white'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && unreadNotifications > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500 text-white min-w-[20px] text-center">
                      {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100 dark:border-slate-800/80">
        <div className="rounded-xl bg-mint/60 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20 p-3">
          <div className="text-xs font-bold text-navy dark:text-emerald-300">Should I Buy This?</div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
            Check budget impact before your next purchase.
          </p>
          <button
            type="button"
            onClick={() => {
              navigate('/purchase-assistant');
              dispatch(setSidebarOpen(false));
            }}
            className="mt-2 w-full rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold py-1.5 transition-colors"
          >
            Evaluate Purchase
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas dark:bg-[#210F19]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[252px] flex-shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-900/50 backdrop-blur-[2px]"
            onClick={() => dispatch(setSidebarOpen(false))}
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#280F20]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-pink-900/40 px-4 lg:px-7 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => dispatch(setSidebarOpen(true))}
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>

            <form onSubmit={handleSearchSubmit} className="hidden sm:flex items-center relative max-w-sm w-full">
              <Search size={16} className="absolute left-3 text-slate-400" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => dispatch(setGlobalSearch(e.target.value))}
                placeholder="Search transactions, merchants, tags..."
                className="w-full rounded-xl bg-slate-100/80 dark:bg-pink-950/40 border border-transparent focus:border-emerald-500/40 focus:bg-white dark:focus:bg-[#2A1421] pl-9 pr-3 py-2 text-sm text-ink dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Date Range Selector */}
            <div className="hidden md:block">
              <select
                value={dateRange}
                onChange={(e) => handleDateChange(e.target.value)}
                aria-label="Select date range"
                className="rounded-xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-ink dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
              >
                {DATE_RANGES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle color theme"
            >
              <Sun size={18} className="hidden dark:block" />
              <Moon size={18} className="block dark:hidden" />
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="View notifications"
            >
              <Bell size={18} />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#280F20]" />
              )}
            </button>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-navy text-white dark:bg-emerald-500 flex items-center justify-center text-xs font-bold">
                  {initials}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold text-ink dark:text-white max-w-[110px] truncate">
                    {user?.name || 'Account'}
                  </div>
                  <div className="text-[10px] text-muted">{user?.preferredCurrency || 'INR'}</div>
                </div>
                <ChevronDown size={14} className="hidden sm:block text-slate-400" />
              </button>

              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-52 z-20 rounded-2xl bg-white dark:bg-[#2A1421] border border-slate-200 dark:border-pink-900/50 shadow-soft p-1.5">
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                      <p className="text-xs font-semibold text-ink dark:text-white truncate">{user?.name}</p>
                      <p className="text-[11px] text-muted truncate">{user?.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-ink dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <UserIcon size={14} /> Profile & Settings
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Custom Date Range Popover */}
      {customModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/50">
          <form onSubmit={applyCustomDates} className="pw-card p-6 w-full max-w-sm space-y-4">
            <h3 className="font-display font-bold text-base text-ink dark:text-white">Custom Date Range</h3>
            <div>
              <label className="pw-label">Start Date</label>
              <input type="date" required value={tempStart} onChange={(e) => setTempStart(e.target.value)} className="pw-input" />
            </div>
            <div>
              <label className="pw-label">End Date</label>
              <input type="date" required value={tempEnd} onChange={(e) => setTempEnd(e.target.value)} className="pw-input" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCustomModalOpen(false)} className="pw-btn-secondary">
                Cancel
              </button>
              <button type="submit" className="pw-btn-emerald">
                Apply Range
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

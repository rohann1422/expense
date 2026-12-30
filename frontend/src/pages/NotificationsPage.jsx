import React, { useEffect, useState, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertTriangle,
  AlertCircle,
  Repeat,
  Target,
  Info,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { notificationApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { setUnreadNotifications } from '../redux/slices/uiSlice.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate } from '../utils/format.js';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationApi.list({ unreadOnly, limit: 50 });
      setItems(res.data.data.items);
      dispatch(setUnreadNotifications(res.data.data.unreadCount || 0));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, dispatch]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await notificationApi.markRead(id);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const markAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      toast.success('All notifications marked as read.');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const remove = async (id) => {
    try {
      await notificationApi.remove(id);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const iconFor = (type) => {
    if (type === 'budget_exceeded') return { icon: AlertCircle, cls: 'bg-red-50 text-red-500 dark:bg-red-500/15' };
    if (type === 'budget_warning' || type === 'unusual_spending') return { icon: AlertTriangle, cls: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15' };
    if (type === 'recurring_due') return { icon: Repeat, cls: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15' };
    if (type === 'savings_milestone') return { icon: Target, cls: 'bg-mint text-emerald-600 dark:bg-emerald-500/15' };
    return { icon: Info, cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800' };
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">Notifications</h1>
          <p className="text-sm text-muted">Budget alerts, unusual spending notices, and recurring payment reminders.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setUnreadOnly((v) => !v)}
            className={`pw-btn-secondary !py-2 text-xs ${unreadOnly ? 'border-emerald-500 text-emerald-600' : ''}`}
          >
            {unreadOnly ? 'Showing Unread' : 'Filter Unread'}
          </button>
          <button type="button" onClick={markAllRead} className="pw-btn-primary !py-2 text-xs">
            <CheckCheck size={14} /> Mark All Read
          </button>
        </div>
      </div>

      <div className="pw-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-muted">Loading notifications…</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up!"
            description="Smart budget alerts and payment reminders will appear here when triggered."
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((n) => {
              const meta = iconFor(n.type);
              const Icon = meta.icon;
              return (
                <div
                  key={n._id}
                  className={`p-4 sm:p-5 flex items-start gap-3.5 transition-colors ${
                    !n.isRead ? 'bg-mint/25 dark:bg-emerald-500/5' : ''
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${meta.cls}`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm text-ink dark:text-white flex items-center gap-2">
                        {n.title}
                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                      </h3>
                      <span className="text-[11px] text-muted whitespace-nowrap">{formatDate(n.createdAt)}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                    <div className="flex gap-3 mt-2.5">
                      {!n.isRead && (
                        <button type="button" onClick={() => markRead(n._id)} className="text-xs font-semibold text-emerald-600 hover:underline">
                          Mark as read
                        </button>
                      )}
                      <button type="button" onClick={() => remove(n._id)} className="text-xs font-medium text-muted hover:text-danger inline-flex items-center gap-1">
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

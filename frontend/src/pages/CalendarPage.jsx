import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalIcon, Repeat, Target, Wallet } from 'lucide-react';
import { analyticsApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarPage() {
  const toast = useToast();
  const { format } = useCurrency();

  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [data, setData] = useState(null);
  const [selectedKey, setSelectedKey] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  );

  useEffect(() => {
    analyticsApi
      .calendar({ year: cursor.year, month: cursor.month })
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(getApiErrorMessage(err)));
  }, [cursor]);

  const moveMonth = (delta) => {
    const d = new Date(cursor.year, cursor.month - 1 + delta, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() + 1 });
  };

  const firstDay = new Date(cursor.year, cursor.month - 1, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(cursor.year, cursor.month, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  const selectedDay = data?.days?.[selectedKey] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white flex items-center gap-2">
            <CalIcon size={22} className="text-emerald-500" /> Financial Calendar
          </h1>
          <p className="text-sm text-muted">Visualize income dates, daily expenses, recurring bills, and savings milestones.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => moveMonth(-1)} className="pw-btn-secondary !p-2">
            <ChevronLeft size={16} />
          </button>
          <div className="font-display font-bold text-sm px-4 min-w-[140px] text-center text-ink dark:text-white">
            {data?.monthLabel || ''}
          </div>
          <button type="button" onClick={() => moveMonth(1)} className="pw-btn-secondary !p-2">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Income</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Expense</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Scheduled Payment</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Milestone / Salary Date</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Calendar Grid */}
        <div className="lg:col-span-8 pw-card p-4 sm:p-5">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {WEEKDAYS.map((w) => (
              <div key={w} className="text-center text-[11px] font-semibold uppercase text-muted py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((day, idx) => {
              if (!day) return <div key={`e-${idx}`} className="h-16 sm:h-20" />;
              const key = `${cursor.year}-${String(cursor.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const info = data?.days?.[key];
              const isSelected = key === selectedKey;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  className={`h-16 sm:h-20 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                    isSelected
                      ? 'border-emerald-500 bg-mint/50 dark:bg-emerald-500/15 ring-1 ring-emerald-500'
                      : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span className="text-xs font-bold text-ink dark:text-slate-200">{day}</span>
                  <div className="flex flex-wrap gap-1">
                    {info?.incomeTotal > 0 && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                    {info?.expenseTotal > 0 && <span className="w-2 h-2 rounded-full bg-red-500" />}
                    {info?.recurring?.length > 0 && <span className="w-2 h-2 rounded-full bg-indigo-500" />}
                    {info?.milestones?.length > 0 && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                  </div>
                  {info?.expenseTotal > 0 && (
                    <span className="hidden sm:block text-[10px] font-semibold text-red-500 truncate tabular-nums">
                      -{format(info.expenseTotal)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details */}
        <div className="lg:col-span-4 pw-card p-5 space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="text-xs font-semibold uppercase text-muted">Selected Date</div>
            <div className="font-display text-lg font-extrabold text-ink dark:text-white">{selectedKey}</div>
          </div>

          {!selectedDay ? (
            <p className="text-xs text-muted py-8 text-center">No transactions or scheduled events on this date.</p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-mint/50 dark:bg-emerald-500/10 p-3">
                  <div className="text-emerald-700 dark:text-emerald-300">Income</div>
                  <div className="font-display font-bold text-sm text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                    +{format(selectedDay.incomeTotal)}
                  </div>
                </div>
                <div className="rounded-xl bg-red-50 dark:bg-red-500/10 p-3">
                  <div className="text-red-600 dark:text-red-300">Expenses</div>
                  <div className="font-display font-bold text-sm text-red-600 dark:text-red-300 tabular-nums mt-0.5">
                    -{format(selectedDay.expenseTotal)}
                  </div>
                </div>
              </div>

              {selectedDay.milestones?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-muted uppercase text-[10px]">Milestones</div>
                  {selectedDay.milestones.map((m, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300">
                      {m.kind === 'salary_date' ? <Wallet size={13} /> : <Target size={13} />}
                      <span className="font-medium">{m.title}</span>
                    </div>
                  ))}
                </div>
              )}

              {selectedDay.recurring?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-muted uppercase text-[10px]">Upcoming Recurring</div>
                  {selectedDay.recurring.map((r) => (
                    <div key={r._id} className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
                      <span className="inline-flex items-center gap-1.5 font-medium"><Repeat size={12} /> {r.title}</span>
                      <span className="font-bold tabular-nums">{format(r.amountMajor)}</span>
                    </div>
                  ))}
                </div>
              )}

              {selectedDay.transactions?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-muted uppercase text-[10px]">Transactions</div>
                  {selectedDay.transactions.map((t) => (
                    <div key={t._id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                      <div>
                        <div className="font-semibold text-ink dark:text-white">{t.title}</div>
                        <div className="text-[10px] text-muted">{t.categoryName} · {t.paymentMethod}</div>
                      </div>
                      <span className={`font-bold tabular-nums ${t.type === 'income' ? 'text-emerald-600' : 'text-ink dark:text-white'}`}>
                        {t.type === 'income' ? '+' : '-'}{format(t.amountMajor)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

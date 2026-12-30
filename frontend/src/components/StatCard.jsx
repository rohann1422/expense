import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '../utils/format.js';

export function StatCard({
  label,
  value,
  subtext,
  changePct,
  invertTrend = false,
  icon: Icon,
  accent = 'emerald',
  onClick,
}) {
  const accentStyles = {
    emerald: 'bg-mint text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    navy: 'bg-navy-50 text-navy dark:bg-slate-800 dark:text-sky-300',
    danger: 'bg-red-50 text-red-500 dark:bg-red-500/15 dark:text-red-400',
    warning: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    purple: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
  };

  const hasChange = changePct !== undefined && changePct !== null;
  const isPositive = changePct >= 0;
  const isGood = invertTrend ? !isPositive : isPositive;

  return (
    <div
      onClick={onClick}
      className={cn(
        'pw-card-hover p-5 flex flex-col justify-between gap-3',
        onClick && 'cursor-pointer'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
          <p className="font-display text-2xl font-extrabold text-ink dark:text-white mt-1.5 tabular-nums tracking-tight">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', accentStyles[accent])}>
            <Icon size={20} strokeWidth={2} />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        {hasChange ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full',
              isGood
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300'
            )}
          >
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {isPositive ? '+' : ''}
            {changePct}%
          </span>
        ) : (
          <span />
        )}
        {subtext && <span className="text-muted truncate">{subtext}</span>}
      </div>
    </div>
  );
}

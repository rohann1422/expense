import React from 'react';

export function CardSkeleton({ className = '' }) {
  return (
    <div className={`pw-card p-5 animate-pulse ${className}`}>
      <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
      <div className="h-7 w-32 bg-slate-200 dark:bg-slate-800 rounded mb-2" />
      <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/60 rounded" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-8 w-52 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-10 w-36 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
      <div className="pw-card h-72 bg-slate-100 dark:bg-slate-800/40" />
    </div>
  );
}

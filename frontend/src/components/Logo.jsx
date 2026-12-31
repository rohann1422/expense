import React from 'react';

export function BowIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 48 32" className={className} fill="none" aria-hidden="true">
      <path d="M23 16C18 8 10 3 5 7C0 11 4 20 23 16Z" fill="currentColor" />
      <path d="M25 16C30 8 38 3 43 7C48 11 44 20 25 16Z" fill="currentColor" />
      <circle cx="24" cy="16" r="4.5" fill="currentColor" />
      <path d="M22 19L17 29L23 26L26 29L26 19Z" fill="currentColor" />
    </svg>
  );
}

export function BowDecorations() {
  return (
    <div aria-hidden="true">
      <BowIcon className="bow-decoration bow-decoration-left" />
      <BowIcon className="bow-decoration bow-decoration-right" />
    </div>
  );
}

export function Logo({ size = 'md', light = false, showTagline = false }) {
  const iconSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-navy to-navy-700 dark:from-emerald-500 dark:to-emerald-600 flex items-center justify-center shadow-sm flex-shrink-0`}
      >
        <BowIcon className="w-6 h-6 text-white" />
      </div>
      <div className="leading-tight">
        <div
          className={`font-display font-extrabold tracking-tight ${textSize} ${
            light ? 'text-white' : 'text-navy dark:text-white'
          }`}
        >
          Penny<span className="text-emerald-500">Wise</span>
        </div>
        {showTagline && (
          <p className={`text-[11px] font-medium ${light ? 'text-slate-300' : 'text-muted'}`}>
            Spend Smarter. Save Better. Live Freely.
          </p>
        )}
      </div>
    </div>
  );
}

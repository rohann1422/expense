import React from 'react';

export function Logo({ size = 'md', light = false, showTagline = false }) {
  const iconSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-navy to-navy-700 dark:from-emerald-500 dark:to-emerald-600 flex items-center justify-center shadow-sm flex-shrink-0`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L4 6v6c0 5.5 3.8 10 8 11 4.2-1 8-5.5 8-11V6l-8-4z" strokeOpacity="0.35" />
          <path d="M8 14.5l3-3 2 2 4-4.5" stroke="#10B981" className="dark:stroke-white" strokeWidth="2.4" />
          <circle cx="17" cy="9" r="1.2" fill="#10B981" className="dark:fill-white" />
        </svg>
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

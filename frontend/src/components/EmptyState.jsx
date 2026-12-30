import React from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-14 h-14 rounded-2xl bg-mint dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
        <Icon size={26} strokeWidth={1.8} />
      </div>
      <h3 className="font-display font-bold text-base text-ink dark:text-white">{title}</h3>
      {description && (
        <p className="text-sm text-muted max-w-sm mt-1.5 leading-relaxed">{description}</p>
      )}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="pw-btn-emerald mt-5">
          {actionLabel}
        </button>
      )}
    </div>
  );
}

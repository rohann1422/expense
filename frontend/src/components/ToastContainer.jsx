import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { removeToast } from '../redux/slices/uiSlice.js';

const STYLES = {
  success: {
    icon: CheckCircle2,
    classes: 'border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-[#2A1421]',
    iconClass: 'text-emerald-500',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-red-200 dark:border-red-500/30 bg-white dark:bg-[#2A1421]',
    iconClass: 'text-red-500',
  },
  warning: {
    icon: AlertTriangle,
    classes: 'border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#2A1421]',
    iconClass: 'text-amber-500',
  },
  info: {
    icon: Info,
    classes: 'border-slate-200 dark:border-pink-900/50 bg-white dark:bg-[#2A1421]',
    iconClass: 'text-navy dark:text-sky-400',
  },
};

function ToastItem({ toast }) {
  const dispatch = useDispatch();
  const cfg = STYLES[toast.type] || STYLES.info;
  const Icon = cfg.icon;

  useEffect(() => {
    const timer = setTimeout(() => dispatch(removeToast(toast.id)), 4000);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.96 }}
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-soft min-w-[280px] max-w-sm ${cfg.classes}`}
    >
      <Icon size={18} className={`mt-0.5 flex-shrink-0 ${cfg.iconClass}`} />
      <div className="flex-1 text-sm">
        {toast.title && <div className="font-semibold text-ink dark:text-white">{toast.title}</div>}
        <div className="text-slate-600 dark:text-slate-300 leading-snug">{toast.message}</div>
      </div>
      <button
        type="button"
        onClick={() => dispatch(removeToast(toast.id))}
        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        aria-label="Dismiss notification"
      >
        <X size={15} />
      </button>
    </motion.div>
  );
}

export function ToastContainer() {
  const toasts = useSelector((s) => s.ui.toasts);
  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  );
}

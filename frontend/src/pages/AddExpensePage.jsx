import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload, X, Loader2, CheckCircle2, ArrowLeft } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon.jsx';
import { transactionApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { triggerRefresh } from '../redux/slices/uiSlice.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { PAYMENT_METHODS, SPENDING_CLASSIFICATIONS } from '../utils/constants.js';
import { toInputDate } from '../utils/format.js';

const schema = z.object({
  title: z.string().trim().min(1, 'Expense title is required').max(120),
  amount: z.coerce.number().positive('Amount must be greater than zero'),
  categoryId: z.string().min(1, 'Please select a category'),
  transactionDate: z.string().min(1, 'Date is required'),
  paymentMethod: z.enum(PAYMENT_METHODS),
  merchant: z.string().trim().max(100).optional(),
  description: z.string().trim().max(600).optional(),
  spendingClassification: z.enum(['essential', 'non_essential', 'optional', 'planned_purchase']),
  tags: z.string().optional(),
});

export default function AddExpensePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();
  const { symbol } = useCurrency();
  const categories = useSelector((s) => s.auth.categories.filter((c) => c.type === 'expense'));

  const [receiptFile, setReceiptFile] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      amount: '',
      categoryId: categories[0]?._id || '',
      transactionDate: toInputDate(),
      paymentMethod: 'UPI',
      merchant: '',
      description: '',
      spendingClassification: 'essential',
      tags: '',
    },
  });

  const selectedCatId = watch('categoryId');

  const onSubmit = async (values) => {
    try {
      const fd = new FormData();
      fd.append('title', values.title);
      fd.append('type', 'expense');
      fd.append('amount', String(values.amount));
      fd.append('categoryId', values.categoryId);
      fd.append('transactionDate', values.transactionDate);
      fd.append('paymentMethod', values.paymentMethod);
      fd.append('merchant', values.merchant || '');
      fd.append('description', values.description || '');
      fd.append('spendingClassification', values.spendingClassification);
      fd.append('tags', values.tags || '');
      if (receiptFile) fd.append('receipt', receiptFile);

      await transactionApi.create(fd, true);
      dispatch(triggerRefresh());
      toast.success('Expense recorded successfully!');
      navigate('/transactions');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink mb-1"
          >
            <ArrowLeft size={13} /> Back
          </button>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">
            Add New Expense
          </h1>
          <p className="text-sm text-muted">Keep your daily spending accurate and categorized.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="pw-card p-6 sm:p-8 space-y-6" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label className="pw-label">Expense Title *</label>
            <input
              type="text"
              placeholder="e.g. Groceries at BigBasket, Metro Pass, Dinner"
              className="pw-input"
              {...register('title')}
            />
            {errors.title && <p className="text-xs text-danger mt-1">{errors.title.message}</p>}
          </div>

          <div>
            <label className="pw-label">Amount ({symbol}) *</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-muted">
                {symbol}
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                className="pw-input pl-8 text-lg font-bold tabular-nums"
                {...register('amount')}
              />
            </div>
            {errors.amount && <p className="text-xs text-danger mt-1">{errors.amount.message}</p>}
          </div>

          <div>
            <label className="pw-label">Transaction Date *</label>
            <input type="date" className="pw-input" {...register('transactionDate')} />
            {errors.transactionDate && <p className="text-xs text-danger mt-1">{errors.transactionDate.message}</p>}
          </div>
        </div>

        {/* Category Quick Picker */}
        <div>
          <label className="pw-label">Category *</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {categories.map((cat) => {
              const active = selectedCatId === cat._id;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setValue('categoryId', cat._id, { shouldValidate: true })}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                    active
                      ? 'border-emerald-500 bg-mint/60 dark:bg-emerald-500/15 ring-1 ring-emerald-500'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  <CategoryIcon name={cat.icon} color={cat.color} size={14} className="!w-7 !h-7 !rounded-lg" />
                  <span className="text-xs font-semibold text-ink dark:text-slate-100 truncate">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.categoryId && <p className="text-xs text-danger mt-1">{errors.categoryId.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="pw-label">Payment Method</label>
            <select className="pw-input" {...register('paymentMethod')}>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>{pm}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="pw-label">Spending Classification</label>
            <select className="pw-input" {...register('spendingClassification')}>
              {SPENDING_CLASSIFICATIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="pw-label">Merchant / Shop Name</label>
            <input type="text" placeholder="e.g. Swiggy, Amazon, Shell" className="pw-input" {...register('merchant')} />
          </div>

          <div>
            <label className="pw-label">Tags (comma separated)</label>
            <input type="text" placeholder="e.g. work, weekend, delivery" className="pw-input" {...register('tags')} />
          </div>
        </div>

        <div>
          <label className="pw-label">Notes / Description</label>
          <textarea rows={3} placeholder="Add any helpful details about this expense…" className="pw-input" {...register('description')} />
        </div>

        {/* Receipt Attachment */}
        <div>
          <label className="pw-label">Optional Receipt (PNG, JPEG, WebP or PDF — max 5MB)</label>
          {receiptFile ? (
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-mint/50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
                <span className="text-sm font-medium truncate text-ink dark:text-white">{receiptFile.name}</span>
                <span className="text-xs text-muted">({(receiptFile.size / 1024).toFixed(0)} KB)</span>
              </div>
              <button type="button" onClick={() => setReceiptFile(null)} className="text-slate-400 hover:text-danger">
                <X size={16} />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-400 cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/30">
              <Upload size={22} className="text-muted" />
              <span className="text-xs font-medium text-muted">Click to attach receipt image or PDF</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
              />
            </label>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={() => navigate('/transactions')} className="pw-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="pw-btn-emerald px-6">
            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Save Expense'}
          </button>
        </div>
      </form>
    </div>
  );
}

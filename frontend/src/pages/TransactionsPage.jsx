import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Search,
  Plus,
  Download,
  Edit2,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  ArrowLeftRight,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Modal } from '../components/Modal.jsx';
import { transactionApi, reportApi } from '../services/endpoints.js';
import { getApiErrorMessage } from '../services/api.js';
import { triggerRefresh } from '../redux/slices/uiSlice.js';
import { useCurrency } from '../hooks/useCurrency.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate, toInputDate, downloadBlob } from '../utils/format.js';
import { PAYMENT_METHODS, SPENDING_CLASSIFICATIONS } from '../utils/constants.js';

export default function TransactionsPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();
  const { format } = useCurrency();
  const [searchParams] = useSearchParams();

  const categories = useSelector((s) => s.auth.categories);
  const globalSearch = useSelector((s) => s.ui.globalSearch);

  const [items, setItems] = useState([]);
  const [totals, setTotals] = useState({ totalIncomeMajor: 0, totalExpenseMajor: 0, netMajor: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(globalSearch || '');
  const [type, setType] = useState('');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState('transactionDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(Boolean(searchParams.get('categoryId')));

  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await transactionApi.list({
        search: search || undefined,
        type: type || undefined,
        categoryId: categoryId || undefined,
        paymentMethod: paymentMethod || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        minAmount: minAmount || undefined,
        maxAmount: maxAmount || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 15,
      });
      setItems(res.data.data.items);
      setTotals(res.data.data.totals);
      setPagination(res.data.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, type, categoryId, paymentMethod, startDate, endDate, minAmount, maxAmount, sortBy, sortOrder, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (globalSearch !== search) {
      setSearch(globalSearch);
      setPage(1);
    }
  }, [globalSearch]);

  const handleDelete = async (tx) => {
    if (!window.confirm(`Delete "${tx.title}"? This action cannot be undone.`)) return;
    try {
      await transactionApi.remove(tx._id);
      toast.success('Transaction deleted.');
      dispatch(triggerRefresh());
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await transactionApi.update(editing._id, {
        title: editing.title,
        type: editing.type,
        amount: Number(editing.amountMajor),
        categoryId: editing.categoryId?._id || editing.categoryId,
        paymentMethod: editing.paymentMethod,
        merchant: editing.merchant || '',
        description: editing.description || '',
        transactionDate: editing.transactionDate,
        spendingClassification: editing.spendingClassification,
      });
      toast.success('Transaction updated.');
      setEditing(null);
      dispatch(triggerRefresh());
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await reportApi.exportCsv({ startDate: startDate || undefined, endDate: endDate || undefined, type: type || undefined });
      downloadBlob(res.data, 'pennywise-transactions.csv');
      toast.success('CSV exported successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const resetFilters = () => {
    setSearch('');
    setType('');
    setCategoryId('');
    setPaymentMethod('');
    setStartDate('');
    setEndDate('');
    setMinAmount('');
    setMaxAmount('');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">Transactions</h1>
          <p className="text-sm text-muted">Search, filter, edit, and export all your financial records.</p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button type="button" onClick={handleExportCsv} className="pw-btn-secondary">
            <Download size={15} /> Export CSV
          </button>
          <button type="button" onClick={() => navigate('/add-expense')} className="pw-btn-emerald">
            <Plus size={16} /> Add Expense
          </button>
        </div>
      </div>

      {/* Mini Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="pw-card px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-muted">Filtered Income</span>
          <span className="font-display font-bold text-emerald-600 tabular-nums">+{format(totals.totalIncomeMajor)}</span>
        </div>
        <div className="pw-card px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-muted">Filtered Expenses</span>
          <span className="font-display font-bold text-danger tabular-nums">-{format(totals.totalExpenseMajor)}</span>
        </div>
        <div className="pw-card px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-muted">Net Cash Flow</span>
          <span className="font-display font-bold text-ink dark:text-white tabular-nums">{format(totals.netMajor)}</span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="pw-card p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search title, merchant, notes, tags…"
              className="pw-input pl-10"
            />
          </div>
          <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="pw-input sm:w-40">
            <option value="">All Types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </select>
          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [f, o] = e.target.value.split(':');
              setSortBy(f);
              setSortOrder(o);
            }}
            className="pw-input sm:w-44"
          >
            <option value="transactionDate:desc">Newest First</option>
            <option value="transactionDate:asc">Oldest First</option>
            <option value="amount:desc">Highest Amount</option>
            <option value="amount:asc">Lowest Amount</option>
          </select>
          <button type="button" onClick={() => setShowFilters((v) => !v)} className="pw-btn-secondary">
            <SlidersHorizontal size={15} /> Filters
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="pw-label">Category</label>
              <select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }} className="pw-input">
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name} ({c.type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="pw-label">Payment Method</label>
              <select value={paymentMethod} onChange={(e) => { setPaymentMethod(e.target.value); setPage(1); }} className="pw-input">
                <option value="">All Methods</option>
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>{pm}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="pw-label">From Date</label>
              <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} className="pw-input" />
            </div>
            <div>
              <label className="pw-label">To Date</label>
              <input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} className="pw-input" />
            </div>
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="pw-label">Min / Max</label>
                <div className="flex gap-1.5">
                  <input type="number" placeholder="Min" value={minAmount} onChange={(e) => { setMinAmount(e.target.value); setPage(1); }} className="pw-input !px-2.5" />
                  <input type="number" placeholder="Max" value={maxAmount} onChange={(e) => { setMaxAmount(e.target.value); setPage(1); }} className="pw-input !px-2.5" />
                </div>
              </div>
              <button type="button" onClick={resetFilters} className="pw-btn-ghost text-xs whitespace-nowrap">
                Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="pw-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-muted">Loading transactions…</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No matching transactions"
            description="Try adjusting your filters or record your first expense."
            actionLabel="Add Expense"
            onAction={() => navigate('/add-expense')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-[11px] font-semibold uppercase tracking-wider text-muted bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {items.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-muted">
                      {formatDate(tx.transactionDate)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-ink dark:text-white">{tx.title}</div>
                      {tx.merchant && <div className="text-xs text-muted">{tx.merchant}</div>}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-2">
                        <CategoryIcon name={tx.categoryId?.icon} color={tx.categoryId?.color || '#64748B'} size={13} className="!w-7 !h-7 !rounded-lg" />
                        <span className="text-xs font-medium text-ink dark:text-slate-200">{tx.categoryId?.name || 'Other'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted whitespace-nowrap">{tx.paymentMethod}</td>
                    <td className={`py-3.5 px-4 text-right font-bold tabular-nums whitespace-nowrap ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-ink dark:text-white'}`}>
                      {tx.type === 'income' ? '+' : '-'}{format(tx.amountMajor)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setViewing(tx)} className="p-1.5 rounded-lg text-slate-400 hover:text-navy hover:bg-slate-100 dark:hover:bg-slate-800" title="View">
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...tx,
                              transactionDate: toInputDate(tx.transactionDate),
                              categoryId: tx.categoryId?._id || tx.categoryId,
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                          title="Edit"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button type="button" onClick={() => handleDelete(tx)} className="p-1.5 rounded-lg text-slate-400 hover:text-danger hover:bg-red-50 dark:hover:bg-red-500/10" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-muted">
            <span>
              Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong> ({pagination.total} records)
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="pw-btn-secondary !py-1.5 !px-2.5 disabled:opacity-40"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="pw-btn-secondary !py-1.5 !px-2.5 disabled:opacity-40"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Modal */}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.title || 'Details'} subtitle={viewing ? formatDate(viewing.transactionDate) : ''}>
        {viewing && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between items-center">
              <span className="text-muted capitalize">{viewing.type}</span>
              <span className={`font-display text-2xl font-extrabold tabular-nums ${viewing.type === 'income' ? 'text-emerald-600' : 'text-ink dark:text-white'}`}>
                {viewing.type === 'income' ? '+' : '-'}{format(viewing.amountMajor)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><div className="text-muted">Category</div><div className="font-semibold mt-0.5">{viewing.categoryId?.name}</div></div>
              <div><div className="text-muted">Payment Method</div><div className="font-semibold mt-0.5">{viewing.paymentMethod}</div></div>
              <div><div className="text-muted">Merchant</div><div className="font-semibold mt-0.5">{viewing.merchant || '—'}</div></div>
              <div><div className="text-muted">Classification</div><div className="font-semibold mt-0.5 capitalize">{String(viewing.spendingClassification || '').replace('_', ' ')}</div></div>
            </div>
            {viewing.description && (
              <div className="text-xs"><div className="text-muted mb-1">Notes</div><p className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">{viewing.description}</p></div>
            )}
            {viewing.receiptUrl && (
              <a
                href={viewing.receiptUrl.startsWith('http') ? viewing.receiptUrl : `${import.meta.env.VITE_API_URL?.replace(/\/api$/, '') || 'http://localhost:5000'}${viewing.receiptUrl}`}
                target="_blank"
                rel="noreferrer"
                className="pw-btn-secondary w-full"
              >
                View Attached Receipt
              </a>
            )}
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Transaction">
        {editing && (
          <form onSubmit={handleEditSave} className="space-y-4">
            <div>
              <label className="pw-label">Title</label>
              <input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="pw-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="pw-label">Amount</label>
                <input type="number" step="0.01" min="0.01" required value={editing.amountMajor} onChange={(e) => setEditing({ ...editing, amountMajor: e.target.value })} className="pw-input tabular-nums" />
              </div>
              <div>
                <label className="pw-label">Date</label>
                <input type="date" required value={editing.transactionDate} onChange={(e) => setEditing({ ...editing, transactionDate: e.target.value })} className="pw-input" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="pw-label">Category</label>
                <select value={editing.categoryId} onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })} className="pw-input">
                  {categories.filter((c) => c.type === editing.type).map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="pw-label">Payment Method</label>
                <select value={editing.paymentMethod} onChange={(e) => setEditing({ ...editing, paymentMethod: e.target.value })} className="pw-input">
                  {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="pw-label">Merchant</label>
                <input value={editing.merchant || ''} onChange={(e) => setEditing({ ...editing, merchant: e.target.value })} className="pw-input" />
              </div>
              <div>
                <label className="pw-label">Classification</label>
                <select value={editing.spendingClassification || 'essential'} onChange={(e) => setEditing({ ...editing, spendingClassification: e.target.value })} className="pw-input">
                  {SPENDING_CLASSIFICATIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="pw-label">Notes</label>
              <textarea rows={2} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="pw-input" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="pw-btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="pw-btn-emerald">{saving ? 'Saving…' : 'Save Changes'}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

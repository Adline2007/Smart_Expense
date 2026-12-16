import { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  Download,
  Pencil,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  Transaction,
} from '../types/finance';
import {
  exportTransactionsToCSV,
  formatCurrency,
  formatShortDate,
} from '../utils/calculations';
import { ConfirmDialog } from '../components/ConfirmDialog';

type SortField = 'date' | 'amount';
type SortOrder = 'desc' | 'asc';

export function TransactionHistoryPage() {
  const {
    transactions,
    settings,
    deleteTransaction,
    openEditModal,
    addToast,
  } = useFinance();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const allCategories = useMemo(() => {
    const set = new Set<string>([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]);
    return Array.from(set);
  }, []);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (
        q &&
        !tx.description.toLowerCase().includes(q) &&
        !tx.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortField === 'date') {
        const cmp = a.date.localeCompare(b.date);
        return sortOrder === 'asc' ? cmp : -cmp;
      }
      const cmp = a.amount - b.amount;
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [
    transactions,
    search,
    typeFilter,
    categoryFilter,
    dateFrom,
    dateTo,
    sortField,
    sortOrder,
  ]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
    setSortField('date');
    setSortOrder('desc');
  };

  const handleExportCSV = () => {
    const csv = exportTransactionsToCSV(filteredAndSorted);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions-history.csv';
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      type: 'success',
      title: 'CSV exported',
      message: `Exported ${filteredAndSorted.length} transaction records.`,
    });
  };

  const totalNet = useMemo(() => {
    return filteredAndSorted.reduce(
      (acc, tx) => acc + (tx.type === 'income' ? tx.amount : -tx.amount),
      0
    );
  }, [filteredAndSorted]);

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by description or category..."
              aria-label="Search transaction history"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Type Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                    typeFilter === t
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'all' ? 'All' : t === 'income' ? 'Income' : 'Expenses'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredAndSorted.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 rounded-xl shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Secondary Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          <div>
            <label
              htmlFor="history-cat"
              className="block text-[11px] font-medium text-slate-500 mb-1"
            >
              Category
            </label>
            <select
              id="history-cat"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="all">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="history-from"
              className="block text-[11px] font-medium text-slate-500 mb-1"
            >
              From Date
            </label>
            <input
              id="history-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="history-to"
              className="block text-[11px] font-medium text-slate-500 mb-1"
            >
              To Date
            </label>
            <input
              id="history-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="history-sort"
              className="block text-[11px] font-medium text-slate-500 mb-1"
            >
              Sort By
            </label>
            <select
              id="history-sort"
              value={`${sortField}-${sortOrder}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split('-') as [SortField, SortOrder];
                setSortField(f);
                setSortOrder(o);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="date-desc">Date (Newest First)</option>
              <option value="date-asc">Date (Oldest First)</option>
              <option value="amount-desc">Amount (Highest First)</option>
              <option value="amount-asc">Amount (Lowest First)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-600">
            Showing{' '}
            <span className="font-mono-num font-semibold text-slate-900">
              {filteredAndSorted.length}
            </span>{' '}
            transactions
          </p>
          <p className="text-xs text-slate-600">
            Filtered Net:{' '}
            <span
              className={`font-mono-num font-bold ${
                totalNet >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {totalNet >= 0 ? '+' : ''}
              {formatCurrency(totalNet, settings.currency)}
            </span>
          </p>
        </div>

        {filteredAndSorted.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No transactions match your current filters
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing your search or widening your date range.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-3 px-6">Description</th>
                  <th className="py-3 px-4">Type & Category</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 font-medium"
                    >
                      Date
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 font-medium ml-auto"
                    >
                      Amount
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAndSorted.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {tx.description}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <span
                        className={
                          tx.type === 'income'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-700 font-medium'
                        }
                      >
                        {tx.type === 'income' ? 'Income' : 'Expense'}
                      </span>{' '}
                      · {tx.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono-num text-slate-500 whitespace-nowrap">
                      {formatShortDate(tx.date)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono-num font-semibold whitespace-nowrap ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, settings.currency)}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(tx)}
                          aria-label={`Edit ${tx.description}`}
                          className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tx)}
                          aria-label={`Delete ${tx.description}`}
                          className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete transaction?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.description}" (${formatCurrency(deleteTarget.amount, settings.currency)})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteTransaction(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Plus,
  Pencil,
  Trash2,
  Search,
  Calendar,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { INCOME_CATEGORIES, Transaction } from '../types/finance';
import {
  formatCurrency,
  formatShortDate,
  getMonthKey,
  getTodayISO,
} from '../utils/calculations';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function IncomePage() {
  const {
    transactions,
    settings,
    selectedMonth,
    addTransaction,
    deleteTransaction,
    openEditModal,
  } = useFinance();

  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(INCOME_CATEGORIES[0]);
  const [date, setDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const incomeRecords = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'income')
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [transactions]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incomeRecords.filter((tx) => {
      const matchesCat =
        categoryFilter === 'all' || tx.category === categoryFilter;
      const matchesQuery =
        !q ||
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [incomeRecords, search, categoryFilter]);

  const stats = useMemo(() => {
    const totalAll = incomeRecords.reduce((acc, t) => acc + t.amount, 0);
    const monthTotal = incomeRecords
      .filter((t) => getMonthKey(t.date) === selectedMonth)
      .reduce((acc, t) => acc + t.amount, 0);
    const avg = incomeRecords.length > 0 ? totalAll / incomeRecords.length : 0;

    const byCat = new Map<string, number>();
    for (const t of incomeRecords) {
      byCat.set(t.category, (byCat.get(t.category) || 0) + t.amount);
    }
    let topCategory = 'None';
    let topValue = 0;
    byCat.forEach((val, key) => {
      if (val > topValue) {
        topValue = val;
        topCategory = key;
      }
    });

    return { totalAll, monthTotal, avg, topCategory };
  }, [incomeRecords, selectedMonth]);

  const validate = () => {
    const next: Record<string, string> = {};
    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      next.amount = 'Enter an amount greater than 0.';
    }
    if (!category) next.category = 'Select a category.';
    if (!date) next.date = 'Choose a date.';
    if (!description.trim()) {
      next.description = 'Enter a short description.';
    } else if (description.trim().length > 120) {
      next.description = 'Maximum 120 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    addTransaction({
      type: 'income',
      amount: Math.round(Number(amount) * 100) / 100,
      category,
      date,
      description: description.trim(),
    });
    setAmount('');
    setDescription('');
    setErrors({});
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">All-Time Income</p>
          <p className="text-2xl font-bold font-mono-num text-emerald-600 mt-2">
            {formatCurrency(stats.totalAll, settings.currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {incomeRecords.length} recorded deposits
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Selected Month Income</p>
          <p className="text-2xl font-bold font-mono-num text-slate-900 mt-2">
            {formatCurrency(stats.monthTotal, settings.currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono-num">{selectedMonth}</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Average Income Entry</p>
          <p className="text-2xl font-bold font-mono-num text-slate-900 mt-2">
            {formatCurrency(stats.avg, settings.currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Across all entries</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Top Income Source</p>
          <p className="text-2xl font-bold text-slate-900 mt-2">{stats.topCategory}</p>
          <p className="text-xs text-slate-500 mt-1">Highest cumulative category</p>
        </div>
      </div>

      {/* Add Income Form Card */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Add Income Record</h2>
            <p className="text-xs text-slate-500">
              Log salary, freelance earnings, dividends, or other inflows.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddIncome}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-start"
          noValidate
        >
          <div className="lg:col-span-2">
            <label
              htmlFor="income-amount"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Income Amount
            </label>
            <input
              id="income-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            {errors.amount && (
              <p className="text-xs text-rose-600 mt-1">{errors.amount}</p>
            )}
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="income-category"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Income Category
            </label>
            <select
              id="income-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {INCOME_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="text-xs text-rose-600 mt-1">{errors.category}</p>
            )}
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="income-date"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Date
            </label>
            <input
              id="income-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            {errors.date && (
              <p className="text-xs text-rose-600 mt-1">{errors.date}</p>
            )}
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="income-description"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Short Description
            </label>
            <input
              id="income-description"
              type="text"
              maxLength={120}
              placeholder="e.g., Monthly salary"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            {errors.description && (
              <p className="text-xs text-rose-600 mt-1">{errors.description}</p>
            )}
          </div>

          <div className="lg:col-span-2 lg:pt-6">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Income
            </button>
          </div>
        </form>
      </div>

      {/* Income Records Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Income Records</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredRecords.length} of {incomeRecords.length} income entries
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search income..."
                aria-label="Search income records"
                className="pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 w-full sm:w-48"
              />
            </div>

            <select
              aria-label="Filter by income category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="all">All Categories</option>
              {INCOME_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No matching income records
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Use the form above to record a new income entry or clear your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-3 px-6">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {tx.description}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {tx.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono-num text-slate-500 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatShortDate(tx.date)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-emerald-600 whitespace-nowrap">
                      +{formatCurrency(tx.amount, settings.currency)}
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
        title="Delete income record?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.description}" (${formatCurrency(deleteTarget.amount, settings.currency)})? Your dashboard balance will update immediately.`
            : ''
        }
        confirmLabel="Delete Record"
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

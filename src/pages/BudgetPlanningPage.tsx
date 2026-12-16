import React, { useEffect, useMemo, useState } from 'react';
import {
  Target,
  AlertTriangle,
  CheckCircle2,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  CATEGORY_COLORS,
  CategoryBudgets,
  EXPENSE_CATEGORIES,
} from '../types/finance';
import {
  calculateFinancialSummary,
  formatCurrency,
  formatMonthLabel,
  getCategorySpending,
  getMonthKey,
} from '../utils/calculations';

export function BudgetPlanningPage() {
  const {
    transactions,
    budgetConfig,
    settings,
    selectedMonth,
    updateBudgetConfig,
    addToast,
  } = useFinance();

  const [monthlyInput, setMonthlyInput] = useState(
    String(budgetConfig.monthlyBudget)
  );
  const [categoryInputs, setCategoryInputs] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const cat of EXPENSE_CATEGORIES) {
      map[cat] = String(budgetConfig.categoryBudgets[cat]);
    }
    return map;
  });
  const [error, setError] = useState('');

  useEffect(() => {
    setMonthlyInput(String(budgetConfig.monthlyBudget));
    const map: Record<string, string> = {};
    for (const cat of EXPENSE_CATEGORIES) {
      map[cat] = String(budgetConfig.categoryBudgets[cat]);
    }
    setCategoryInputs(map);
  }, [budgetConfig]);

  const monthTransactions = useMemo(
    () => transactions.filter((t) => getMonthKey(t.date) === selectedMonth),
    [transactions, selectedMonth]
  );

  const summary = useMemo(
    () => calculateFinancialSummary(monthTransactions, budgetConfig.monthlyBudget),
    [monthTransactions, budgetConfig.monthlyBudget]
  );

  const categorySpend = useMemo(
    () => getCategorySpending(monthTransactions),
    [monthTransactions]
  );

  const allocatedCategorySum = useMemo(() => {
    return EXPENSE_CATEGORIES.reduce((acc, cat) => {
      const val = Number(categoryInputs[cat]);
      return acc + (Number.isNaN(val) ? 0 : val);
    }, 0);
  }, [categoryInputs]);

  const alerts = useMemo(() => {
    const items: { label: string; pct: number; spent: number; limit: number; type: 'exceeded' | 'warning' }[] = [];
    if (summary.budgetUsagePercentage > 100) {
      items.push({
        label: 'Overall Monthly Budget',
        pct: summary.budgetUsagePercentage,
        spent: summary.totalExpenses,
        limit: budgetConfig.monthlyBudget,
        type: 'exceeded',
      });
    } else if (summary.budgetUsagePercentage >= settings.warningThreshold) {
      items.push({
        label: 'Overall Monthly Budget',
        pct: summary.budgetUsagePercentage,
        spent: summary.totalExpenses,
        limit: budgetConfig.monthlyBudget,
        type: 'warning',
      });
    }

    for (const cat of EXPENSE_CATEGORIES) {
      const limit = budgetConfig.categoryBudgets[cat];
      const spent = categorySpend[cat];
      if (limit > 0) {
        const pct = (spent / limit) * 100;
        if (pct > 100) {
          items.push({ label: cat, pct, spent, limit, type: 'exceeded' });
        } else if (pct >= settings.warningThreshold) {
          items.push({ label: cat, pct, spent, limit, type: 'warning' });
        }
      }
    }
    return items;
  }, [summary, budgetConfig, categorySpend, settings.warningThreshold]);

  const handleSaveBudgets = (e: React.FormEvent) => {
    e.preventDefault();
    const monthlyVal = Number(monthlyInput);
    if (!monthlyInput || Number.isNaN(monthlyVal) || monthlyVal <= 0) {
      setError('Monthly budget must be a valid amount greater than 0.');
      addToast({
        type: 'error',
        title: 'Invalid monthly budget',
        message: 'Please enter a positive number.',
      });
      return;
    }

    const nextCategories = {} as CategoryBudgets;
    for (const cat of EXPENSE_CATEGORIES) {
      const val = Number(categoryInputs[cat]);
      if (categoryInputs[cat] === '' || Number.isNaN(val) || val < 0) {
        setError(`Enter a valid non-negative budget for ${cat}.`);
        return;
      }
      nextCategories[cat] = Math.round(val * 100) / 100;
    }

    setError('');
    updateBudgetConfig({
      monthlyBudget: Math.round(monthlyVal * 100) / 100,
      categoryBudgets: nextCategories,
    });
  };

  const overallExceeded = summary.budgetUsagePercentage > 100;
  const overallWarning =
    summary.budgetUsagePercentage >= settings.warningThreshold && !overallExceeded;

  return (
    <div className="space-y-6">
      {/* Overall Monthly Budget Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-indigo-600">
                Active Period · {formatMonthLabel(selectedMonth)}
              </p>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                Monthly Budget Status
              </h2>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
              {overallExceeded ? (
                <span className="inline-flex items-center gap-1.5 text-rose-600">
                  <ShieldAlert className="w-4 h-4" />
                  Exceeded
                </span>
              ) : overallWarning ? (
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                  Approaching Limit
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                  On Track
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-500">Monthly Budget</p>
              <p className="text-xl font-bold font-mono-num text-slate-900 mt-1">
                {formatCurrency(budgetConfig.monthlyBudget, settings.currency)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-500">Amount Spent</p>
              <p className="text-xl font-bold font-mono-num text-slate-900 mt-1">
                {formatCurrency(summary.totalExpenses, settings.currency)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-500">Remaining Budget</p>
              <p
                className={`text-xl font-bold font-mono-num mt-1 ${
                  summary.remainingBudget < 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {formatCurrency(summary.remainingBudget, settings.currency)}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-slate-700">Budget Usage</span>
              <span className="font-mono-num font-semibold text-slate-900">
                {summary.budgetUsagePercentage.toFixed(1)}%
              </span>
            </div>
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  overallExceeded
                    ? 'bg-rose-600'
                    : overallWarning
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                }`}
                style={{
                  width: `${Math.min(100, Math.max(0, summary.budgetUsagePercentage))}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Budget Alerts Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <h3 className="text-base font-bold text-slate-900">Budget Alerts</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Triggers when spending reaches {settings.warningThreshold}% or exceeds 100%
          </p>

          <div className="mt-4 space-y-3">
            {alerts.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    All budgets are healthy
                  </p>
                  <p className="text-xs text-emerald-800/80 mt-0.5">
                    No category is approaching or exceeding its spending limit for{' '}
                    {formatMonthLabel(selectedMonth)}.
                  </p>
                </div>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.label}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                    alert.type === 'exceeded'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {alert.type === 'exceeded' ? (
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">
                        {alert.label}
                      </span>
                      <span className="text-xs font-mono-num font-semibold shrink-0">
                        {alert.pct.toFixed(0)}%
                      </span>
                    </div>
                    <p className="text-xs opacity-90 mt-0.5 font-mono-num">
                      {formatCurrency(alert.spent, settings.currency)} of{' '}
                      {formatCurrency(alert.limit, settings.currency)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Budget Configuration Form + Category Progress */}
      <form
        onSubmit={handleSaveBudgets}
        className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
        noValidate
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Configure Monthly & Category Budgets
              </h3>
              <p className="text-xs text-slate-500">
                Category allocations sum to{' '}
                <span className="font-mono-num font-semibold text-slate-700">
                  {formatCurrency(allocatedCategorySum, settings.currency)}
                </span>
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" />
            Save Budget Plan
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        {/* Monthly Total Input */}
        <div className="mt-5 max-w-sm">
          <label
            htmlFor="monthly-budget-input"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Total Monthly Spending Budget ({settings.currency})
          </label>
          <input
            id="monthly-budget-input"
            type="number"
            min="1"
            step="10"
            value={monthlyInput}
            onChange={(e) => setMonthlyInput(e.target.value)}
            className="w-full px-4 py-2.5 text-sm font-mono-num font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        {/* 8 Category Budget Rows */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXPENSE_CATEGORIES.map((cat) => {
            const limit = budgetConfig.categoryBudgets[cat];
            const spent = categorySpend[cat];
            const remaining = limit - spent;
            const pct = limit > 0 ? (spent / limit) * 100 : 0;
            const exceeded = pct > 100;
            const warning = pct >= settings.warningThreshold && !exceeded;

            return (
              <div
                key={cat}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                    />
                    <label
                      htmlFor={`budget-${cat}`}
                      className="text-sm font-bold text-slate-900 truncate"
                    >
                      {cat}
                    </label>
                  </div>

                  <div className="w-32 shrink-0">
                    <input
                      id={`budget-${cat}`}
                      type="number"
                      min="0"
                      step="10"
                      aria-label={`${cat} monthly budget`}
                      value={categoryInputs[cat] ?? ''}
                      onChange={(e) =>
                        setCategoryInputs((prev) => ({
                          ...prev,
                          [cat]: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-1.5 text-right text-sm font-mono-num bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-2 w-full bg-slate-200/70 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, pct)}%`,
                        backgroundColor: exceeded
                          ? '#DC2626'
                          : warning
                            ? '#D97706'
                            : CATEGORY_COLORS[cat],
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs mt-2">
                    <span className="text-slate-600 font-mono-num">
                      Spent: {formatCurrency(spent, settings.currency)}
                    </span>
                    <span
                      className={`font-mono-num font-medium ${
                        remaining < 0 ? 'text-rose-600' : 'text-slate-600'
                      }`}
                    >
                      {remaining < 0
                        ? `Over by ${formatCurrency(Math.abs(remaining), settings.currency)}`
                        : `Left: ${formatCurrency(remaining, settings.currency)}`}{' '}
                      ({pct.toFixed(0)}%)
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </form>
    </div>
  );
}

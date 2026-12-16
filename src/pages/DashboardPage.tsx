import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Target,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import {
  calculateFinancialSummary,
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getCategorySpending,
  getMonthKey,
  getMonthlySeries,
} from '../utils/calculations';
import { CATEGORY_COLORS, EXPENSE_CATEGORIES } from '../types/finance';
import heroFinanceImg from '../assets/images/hero_finance_abstract_1797417297356.jpg';

export function DashboardPage() {
  const {
    transactions,
    budgetConfig,
    settings,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    setActiveNav,
    openAddModal,
  } = useFinance();

  const monthTransactions = transactions.filter(
    (tx) => getMonthKey(tx.date) === selectedMonth
  );

  const summary = calculateFinancialSummary(
    monthTransactions,
    budgetConfig.monthlyBudget
  );

  const categorySpend = getCategorySpending(monthTransactions);
  const monthlySeries = getMonthlySeries(transactions).slice(-6);

  const recentTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  const topCategories = EXPENSE_CATEGORIES.map((cat) => ({
    category: cat,
    spent: categorySpend[cat],
    limit: budgetConfig.categoryBudgets[cat],
    pct:
      budgetConfig.categoryBudgets[cat] > 0
        ? (categorySpend[cat] / budgetConfig.categoryBudgets[cat]) * 100
        : 0,
  }))
    .filter((item) => item.spent > 0 || item.limit > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5);

  const isOverBudget = summary.budgetUsagePercentage > 100;
  const isNearBudget =
    summary.budgetUsagePercentage >= settings.warningThreshold &&
    summary.budgetUsagePercentage <= 100;

  return (
    <div className="space-y-6">
      {/* Mobile Month Selector + Hero Overview Strip */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-indigo-600">
                Personal Finance Overview · {formatMonthLabel(selectedMonth)}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tracking-tight">
                Welcome back, {settings.userName.split(' ')[0]}
              </h2>
              <p className="text-sm text-slate-600 mt-2 max-w-xl leading-relaxed">
                Track daily income, manage spending categories, and monitor your{' '}
                {formatCurrency(budgetConfig.monthlyBudget, settings.currency)} monthly
                budget at a glance.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-5">
              <button
                type="button"
                onClick={() => openAddModal('expense')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Log Expense
              </button>
              <button
                type="button"
                onClick={() => openAddModal('income')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4 text-emerald-600" />
                Log Income
              </button>

              <div className="sm:hidden">
                <select
                  aria-label="Select Month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {availableMonths.map((m) => (
                    <option key={m} value={m}>
                      {formatMonthLabel(m)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Visual Accent Artwork */}
          <div className="lg:col-span-5 relative min-h-[160px] lg:min-h-[210px] bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700">
            <img
              src={heroFinanceImg}
              alt="Abstract financial growth visual"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-90"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-indigo-950/35 to-transparent" />
            <div className="relative z-10 h-full p-6 flex flex-col justify-end text-white">
              <p className="text-xs text-blue-100 font-medium">
                Remaining Monthly Budget
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-mono-num mt-0.5">
                {formatCurrency(summary.remainingBudget, settings.currency)}
              </p>
              <p className="text-xs text-blue-100/90 mt-1 font-mono-num">
                {summary.budgetUsagePercentage.toFixed(1)}% of{' '}
                {formatCurrency(budgetConfig.monthlyBudget, settings.currency)} used
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Alert Banner if Approaching or Exceeded */}
      {(isOverBudget || isNearBudget) && (
        <div
          role="alert"
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border ${
            isOverBudget
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle
              className={`w-5 h-5 shrink-0 ${
                isOverBudget ? 'text-rose-600' : 'text-amber-600'
              }`}
            />
            <div>
              <p className="text-sm font-semibold">
                {isOverBudget
                  ? 'Monthly budget exceeded'
                  : 'Approaching monthly budget limit'}
              </p>
              <p className="text-xs opacity-90 mt-0.5">
                You have spent{' '}
                <span className="font-mono-num font-semibold">
                  {summary.budgetUsagePercentage.toFixed(1)}%
                </span>{' '}
                ({formatCurrency(summary.totalExpenses, settings.currency)}) of your{' '}
                {formatCurrency(budgetConfig.monthlyBudget, settings.currency)} budget.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('budget')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 transition-colors ${
              isOverBudget
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-amber-600 text-white hover:bg-amber-700'
            }`}
          >
            Review Budget
          </button>
        </div>
      )}

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {/* Total Balance */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 transition-transform">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-100">Total Balance</span>
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono-num mt-3">
            {formatCurrency(summary.totalBalance, settings.currency)}
          </p>
          <p className="text-xs text-blue-100/90 mt-1.5">
            Income minus expenses
          </p>
        </div>

        {/* Total Income */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 transition-transform">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Income</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono-num text-slate-900 mt-3">
            {formatCurrency(summary.totalIncome, settings.currency)}
          </p>
          <p className="text-xs text-emerald-600 font-medium mt-1.5">
            {monthTransactions.filter((t) => t.type === 'income').length} income entries
          </p>
        </div>

        {/* Total Expenses */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 transition-transform">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Expenses</span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center">
              <TrendingDown className="w-4 h-4 text-rose-600" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono-num text-slate-900 mt-3">
            {formatCurrency(summary.totalExpenses, settings.currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {monthTransactions.filter((t) => t.type === 'expense').length} expense entries
          </p>
        </div>

        {/* Total Savings */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 transition-transform">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Savings</span>
            <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center">
              <PiggyBank className="w-4 h-4 text-violet-600" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono-num text-slate-900 mt-3">
            {formatCurrency(summary.savings, settings.currency)}
          </p>
          <p className="text-xs text-violet-700 font-medium mt-1.5 font-mono-num">
            {summary.savingsRate.toFixed(1)}% savings rate
          </p>
        </div>

        {/* Monthly Budget */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 transition-transform">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Monthly Budget</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
              <Target className="w-4 h-4 text-blue-600" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono-num text-slate-900 mt-3">
            {formatCurrency(budgetConfig.monthlyBudget, settings.currency)}
          </p>
          <div className="mt-2">
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isOverBudget
                    ? 'bg-rose-600'
                    : isNearBudget
                      ? 'bg-amber-500'
                      : 'bg-blue-600'
                }`}
                style={{
                  width: `${Math.min(100, Math.max(0, summary.budgetUsagePercentage))}%`,
                }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-1 font-mono-num">
              {summary.budgetUsagePercentage.toFixed(0)}% used
            </p>
          </div>
        </div>
      </div>

      {/* Main Analytics + Budget Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Income vs Expenses Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Cash Flow Trend
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Monthly income compared against expenses
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav('reports')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Full Reports
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            {monthlySeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                Add transactions to view your cash flow trend.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                  />
                  <Tooltip
                    formatter={(value: unknown) =>
                      formatCurrency(Number(value) || 0, settings.currency)
                    }
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="income" name="Income" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  <Bar
                    dataKey="expenses"
                    name="Expenses"
                    fill="#7C3AED"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Budget Progress */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Category Budgets
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Top spending categories for {formatMonthLabel(selectedMonth)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav('budget')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Adjust Limits
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {topCategories.map((item) => {
              const exceeded = item.pct > 100;
              const warning = item.pct >= settings.warningThreshold && !exceeded;
              return (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-800">{item.category}</span>
                    <span className="font-mono-num text-slate-600">
                      {formatCurrency(item.spent, settings.currency)} /{' '}
                      {formatCurrency(item.limit, settings.currency)}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, item.pct)}%`,
                        backgroundColor: exceeded
                          ? '#DC2626'
                          : warning
                            ? '#D97706'
                            : CATEGORY_COLORS[item.category],
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      {exceeded ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                          <span className="text-rose-600 font-medium">Over budget</span>
                        </>
                      ) : warning ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span className="text-amber-700 font-medium">
                            Approaching limit
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>On track</span>
                        </>
                      )}
                    </span>
                    <span className="font-mono-num text-slate-500">
                      {item.pct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Transactions</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest recorded income and expense activity
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            View All
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">No transactions yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Add your first income or expense record to begin tracking.
            </p>
            <button
              type="button"
              onClick={() => openAddModal('expense')}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
            >
              Add First Transaction
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-3 px-6">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {tx.description}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {tx.category} · {tx.type === 'income' ? 'Income' : 'Expense'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono-num text-slate-500 whitespace-nowrap">
                      {formatShortDate(tx.date)}
                    </td>
                    <td
                      className={`py-3.5 px-6 text-right font-mono-num font-semibold whitespace-nowrap ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

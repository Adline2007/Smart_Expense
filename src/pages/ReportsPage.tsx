import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  exportTransactionsToCSV,
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getCategorySpending,
  getMonthKey,
  getMonthlySeries,
  getWeeklySpendingSeries,
} from '../utils/calculations';
import { CATEGORY_COLORS, EXPENSE_CATEGORIES } from '../types/finance';

export function ReportsPage() {
  const { transactions, settings, selectedMonth, addToast } = useFinance();
  const [pieScope, setPieScope] = useState<'month' | 'all'>('month');

  const monthlySeries = useMemo(
    () => getMonthlySeries(transactions),
    [transactions]
  );

  const scopedExpenseTransactions = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    if (pieScope === 'all') return expenses;
    return expenses.filter((t) => getMonthKey(t.date) === selectedMonth);
  }, [transactions, pieScope, selectedMonth]);

  const categoryPieData = useMemo(() => {
    const spendMap = getCategorySpending(scopedExpenseTransactions);
    const total = Object.values(spendMap).reduce((a, b) => a + b, 0);
    return EXPENSE_CATEGORIES.map((cat) => ({
      name: cat,
      value: Math.round(spendMap[cat] * 100) / 100,
      color: CATEGORY_COLORS[cat],
      pct: total > 0 ? (spendMap[cat] / total) * 100 : 0,
    }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [scopedExpenseTransactions]);

  const weeklyData = useMemo(
    () => getWeeklySpendingSeries(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const monthExpenseHistory = useMemo(() => {
    return transactions
      .filter(
        (t) => t.type === 'expense' && getMonthKey(t.date) === selectedMonth
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, selectedMonth]);

  const handleDownloadCSV = () => {
    const csv = exportTransactionsToCSV(monthExpenseHistory);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expense-report-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      type: 'success',
      title: 'Expense report exported',
      message: `Downloaded expense-report-${selectedMonth}.csv`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Monthly Income vs Expense & Category Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Income vs Expense Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900">
              Monthly Income vs. Expenses
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare monthly inflows against spending over time
            </p>
          </div>

          <div className="h-72 w-full">
            {monthlySeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No transaction data available for comparison.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} barGap={8}>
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
                    formatter={(val: unknown) =>
                      formatCurrency(Number(val) || 0, settings.currency)
                    }
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="income"
                    name="Income"
                    fill="#2563EB"
                    radius={[6, 6, 0, 0]}
                  />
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

        {/* Category-wise Expense Pie Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Category-Wise Expenses
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {pieScope === 'month'
                  ? formatMonthLabel(selectedMonth)
                  : 'All-time breakdown'}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setPieScope('month')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  pieScope === 'month'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => setPieScope('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  pieScope === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Time
              </button>
            </div>
          </div>

          {categoryPieData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No expenses recorded for this period.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 items-center gap-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {categoryPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) =>
                        formatCurrency(Number(val) || 0, settings.currency)
                      }
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {categoryPieData.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-slate-700 font-medium truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-mono-num text-slate-900 font-semibold shrink-0 ml-2">
                      {item.pct.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Weekly Spending Analysis & Monthly Savings Report */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Spending Analysis */}
        <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900">
              Weekly Spending Analysis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Spending distribution across weeks in {formatMonthLabel(selectedMonth)}
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  formatter={(val: unknown) =>
                    formatCurrency(Number(val) || 0, settings.currency)
                  }
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="amount"
                  name="Weekly Spend"
                  fill="#4F46E5"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Savings Report */}
        <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900">
              Monthly Savings Report
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Net monthly savings (Total Income minus Total Expenses)
            </p>
          </div>

          <div className="h-64 w-full">
            {monthlySeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                Add income and expense records to track monthly savings.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySeries}>
                  <defs>
                    <linearGradient id="savingsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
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
                    formatter={(val: unknown) =>
                      formatCurrency(Number(val) || 0, settings.currency)
                    }
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="savings"
                    name="Net Savings"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#savingsGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Expense History Summary Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Expense History · {formatMonthLabel(selectedMonth)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {monthExpenseHistory.length} itemized expenses recorded in selected month
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCSV}
            disabled={monthExpenseHistory.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Export Month CSV
          </button>
        </div>

        {monthExpenseHistory.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No expenses recorded in {formatMonthLabel(selectedMonth)}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {monthExpenseHistory.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-6 text-xs font-mono-num text-slate-500 whitespace-nowrap">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {tx.description}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{tx.category}</td>
                    <td className="py-3 px-6 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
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

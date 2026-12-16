import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  Transaction,
} from '../types/finance';

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  }).format(abs);
  return isNegative ? `-${formatted}` : formatted;
}

export function formatShortDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'all') return 'All Time';
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  });
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getAvailableMonths(transactions: Transaction[]): string[] {
  const set = new Set<string>();
  const currentMonth = getMonthKey(getTodayISO());
  set.add(currentMonth);
  for (const tx of transactions) {
    if (tx.date && tx.date.length >= 7) {
      set.add(getMonthKey(tx.date));
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function calculateFinancialSummary(
  transactions: Transaction[],
  monthlyBudget: number
) {
  let totalIncome = 0;
  let totalExpenses = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
    } else {
      totalExpenses += tx.amount;
    }
  }

  // Exact formulas required:
  // Total Balance = Total Income - Total Expenses
  const totalBalance = totalIncome - totalExpenses;
  // Savings = Total Income - Total Expenses
  const savings = totalIncome - totalExpenses;
  // Remaining Budget = Monthly Budget - Total Expenses
  const remainingBudget = monthlyBudget - totalExpenses;
  // Budget Usage Percentage = (Total Expenses / Monthly Budget) × 100
  const budgetUsagePercentage =
    monthlyBudget > 0 ? (totalExpenses / monthlyBudget) * 100 : 0;
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;

  return {
    totalIncome,
    totalExpenses,
    totalBalance,
    savings,
    remainingBudget,
    budgetUsagePercentage,
    savingsRate,
  };
}

export function getCategorySpending(
  transactions: Transaction[]
): Record<ExpenseCategory, number> {
  const totals = {} as Record<ExpenseCategory, number>;
  for (const cat of EXPENSE_CATEGORIES) {
    totals[cat] = 0;
  }
  for (const tx of transactions) {
    if (tx.type === 'expense') {
      const key = EXPENSE_CATEGORIES.includes(tx.category as ExpenseCategory)
        ? (tx.category as ExpenseCategory)
        : 'Other';
      totals[key] += tx.amount;
    }
  }
  return totals;
}

export function getMonthlySeries(transactions: Transaction[]) {
  const map = new Map<string, { monthKey: string; income: number; expenses: number }>();

  for (const tx of transactions) {
    const key = getMonthKey(tx.date);
    if (!map.has(key)) {
      map.set(key, { monthKey: key, income: 0, expenses: 0 });
    }
    const entry = map.get(key)!;
    if (tx.type === 'income') {
      entry.income += tx.amount;
    } else {
      entry.expenses += tx.amount;
    }
  }

  return Array.from(map.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((item) => ({
      ...item,
      label: formatShortMonth(item.monthKey),
      savings: item.income - item.expenses,
      savingsRate:
        item.income > 0
          ? Math.round(((item.income - item.expenses) / item.income) * 100)
          : 0,
    }));
}

export function getWeeklySpendingSeries(
  transactions: Transaction[],
  monthKey: string
) {
  const filtered =
    monthKey === 'all'
      ? transactions.filter((t) => t.type === 'expense')
      : transactions.filter(
          (t) => t.type === 'expense' && getMonthKey(t.date) === monthKey
        );

  const buckets = [
    { week: 'Week 1 (1–7)', amount: 0, count: 0 },
    { week: 'Week 2 (8–14)', amount: 0, count: 0 },
    { week: 'Week 3 (15–21)', amount: 0, count: 0 },
    { week: 'Week 4 (22–31)', amount: 0, count: 0 },
  ];

  for (const tx of filtered) {
    const day = Number(tx.date.split('-')[2]) || 1;
    const idx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
    buckets[idx].amount += tx.amount;
    buckets[idx].count += 1;
  }

  return buckets.map((b) => ({
    ...b,
    amount: Math.round(b.amount * 100) / 100,
  }));
}

export function exportTransactionsToCSV(transactions: Transaction[]): string {
  const headers = ['Date', 'Type', 'Category', 'Description', 'Amount'];
  const rows = transactions.map((tx) => [
    tx.date,
    tx.type,
    `"${tx.category.replace(/"/g, '""')}"`,
    `"${tx.description.replace(/"/g, '""')}"`,
    tx.amount.toFixed(2),
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

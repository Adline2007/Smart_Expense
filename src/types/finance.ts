export type TransactionType = 'income' | 'expense';

export const EXPENSE_CATEGORIES = [
  'Food',
  'Transportation',
  'Education',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Bills',
  'Other',
] as const;

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Business',
  'Rental',
  'Bonus',
  'Gift',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type TransactionCategory = ExpenseCategory | IncomeCategory;

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
}

export type CategoryBudgets = Record<ExpenseCategory, number>;

export interface BudgetConfig {
  monthlyBudget: number;
  categoryBudgets: CategoryBudgets;
}

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD' | 'JPY';

export interface UserSettings {
  userName: string;
  currency: CurrencyCode;
  warningThreshold: number; // e.g. 80 (%)
}

export type NavSection =
  | 'dashboard'
  | 'income'
  | 'expenses'
  | 'budget'
  | 'reports'
  | 'history'
  | 'settings';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

export const CURRENCY_OPTIONS: { code: CurrencyCode; symbol: string; label: string }[] = [
  { code: 'USD', symbol: '$', label: 'US Dollar (USD)' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP)' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)' },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar (CAD)' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (AUD)' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (JPY)' },
];

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Food: '#2563EB',
  Transportation: '#4F46E5',
  Education: '#7C3AED',
  Shopping: '#0284C7',
  Entertainment: '#9333EA',
  Healthcare: '#0D9488',
  Bills: '#3B82F6',
  Other: '#64748B',
};

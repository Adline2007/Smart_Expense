import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  BudgetConfig,
  EXPENSE_CATEGORIES,
  NavSection,
  ToastMessage,
  Transaction,
  TransactionType,
  UserSettings,
} from '../types/finance';
import {
  DEFAULT_BUDGET_CONFIG,
  DEFAULT_SETTINGS,
  SAMPLE_TRANSACTIONS,
} from '../data/sampleData';
import { getAvailableMonths, getMonthKey, getTodayISO } from '../utils/calculations';

const STORAGE_KEYS = {
  TRANSACTIONS: 'smart_budget_tracker_transactions_v1',
  BUDGETS: 'smart_budget_tracker_budgets_v1',
  SETTINGS: 'smart_budget_tracker_settings_v1',
  INITIALIZED: 'smart_budget_tracker_initialized_v1',
};

interface FinanceContextValue {
  transactions: Transaction[];
  budgetConfig: BudgetConfig;
  settings: UserSettings;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  selectedMonth: string;
  setSelectedMonth: (monthKey: string) => void;
  availableMonths: string[];
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  addTransaction: (data: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, data: Omit<Transaction, 'id' | 'createdAt'>) => void;
  deleteTransaction: (id: string) => void;
  updateBudgetConfig: (config: BudgetConfig) => void;
  updateSettings: (settings: UserSettings) => void;
  restoreSampleData: () => void;
  clearAllData: () => void;
  modalState: {
    open: boolean;
    defaultType: TransactionType;
    editingTransaction: Transaction | null;
  };
  openAddModal: (type?: TransactionType) => void;
  openEditModal: (tx: Transaction) => void;
  closeModal: () => void;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
      if (!initialized) {
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(SAMPLE_TRANSACTIONS));
        return SAMPLE_TRANSACTIONS;
      }
      return loadFromStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, SAMPLE_TRANSACTIONS);
    } catch {
      return SAMPLE_TRANSACTIONS;
    }
  });

  const [budgetConfig, setBudgetConfig] = useState<BudgetConfig>(() => {
    const stored = loadFromStorage<BudgetConfig>(
      STORAGE_KEYS.BUDGETS,
      DEFAULT_BUDGET_CONFIG
    );
    // Ensure all 8 categories exist cleanly
    const mergedCategories = { ...DEFAULT_BUDGET_CONFIG.categoryBudgets };
    for (const cat of EXPENSE_CATEGORIES) {
      if (typeof stored.categoryBudgets?.[cat] === 'number') {
        mergedCategories[cat] = stored.categoryBudgets[cat];
      }
    }
    return {
      monthlyBudget:
        typeof stored.monthlyBudget === 'number' && stored.monthlyBudget > 0
          ? stored.monthlyBudget
          : DEFAULT_BUDGET_CONFIG.monthlyBudget,
      categoryBudgets: mergedCategories,
    };
  });

  const [settings, setSettings] = useState<UserSettings>(() =>
    loadFromStorage<UserSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS)
  );

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getMonthKey(getTodayISO())
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [modalState, setModalState] = useState<{
    open: boolean;
    defaultType: TransactionType;
    editingTransaction: Transaction | null;
  }>({
    open: false,
    defaultType: 'expense',
    editingTransaction: null,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
    } catch {
      // ignore quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgetConfig));
    } catch {
      // ignore quota errors
    }
  }, [budgetConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore quota errors
    }
  }, [settings]);

  const availableMonths = useMemo(
    () => getAvailableMonths(transactions),
    [transactions]
  );

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      dismissToast(id);
    }, 3600);
  };

  const addTransaction = (data: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...data,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    addToast({
      type: 'success',
      title: data.type === 'income' ? 'Income recorded' : 'Expense recorded',
      message: `${data.description} (${data.category})`,
    });
  };

  const updateTransaction = (id: string, data: Omit<Transaction, 'id' | 'createdAt'>) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...tx, ...data } : tx))
    );
    addToast({
      type: 'success',
      title: 'Transaction updated',
      message: `${data.description} saved successfully.`,
    });
  };

  const deleteTransaction = (id: string) => {
    const target = transactions.find((t) => t.id === id);
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
    addToast({
      type: 'info',
      title: 'Transaction deleted',
      message: target ? `${target.description} removed.` : undefined,
    });
  };

  const updateBudgetConfig = (config: BudgetConfig) => {
    setBudgetConfig(config);
    addToast({
      type: 'success',
      title: 'Budget plan saved',
      message: 'Monthly and category spending limits updated.',
    });
  };

  const updateSettings = (next: UserSettings) => {
    setSettings(next);
    addToast({
      type: 'success',
      title: 'Settings updated',
      message: 'Your preferences have been saved.',
    });
  };

  const restoreSampleData = () => {
    setTransactions(SAMPLE_TRANSACTIONS);
    setBudgetConfig(DEFAULT_BUDGET_CONFIG);
    setSelectedMonth(getMonthKey(getTodayISO()));
    addToast({
      type: 'success',
      title: 'Sample dataset restored',
      message: 'Loaded sample transactions and budget limits.',
    });
  };

  const clearAllData = () => {
    setTransactions([]);
    addToast({
      type: 'info',
      title: 'All transactions cleared',
      message: 'Your ledger is now empty.',
    });
  };

  const openAddModal = (type: TransactionType = 'expense') => {
    setModalState({
      open: true,
      defaultType: type,
      editingTransaction: null,
    });
  };

  const openEditModal = (tx: Transaction) => {
    setModalState({
      open: true,
      defaultType: tx.type,
      editingTransaction: tx,
    });
  };

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, open: false, editingTransaction: null }));
  };

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        budgetConfig,
        settings,
        activeNav,
        setActiveNav,
        selectedMonth,
        setSelectedMonth,
        availableMonths,
        toasts,
        addToast,
        dismissToast,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        updateBudgetConfig,
        updateSettings,
        restoreSampleData,
        clearAllData,
        modalState,
        openAddModal,
        openEditModal,
        closeModal,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}

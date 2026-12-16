import { Menu, Plus, Calendar } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { NavSection } from '../types/finance';
import { formatMonthLabel } from '../utils/calculations';

const PAGE_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  income: 'Income Management',
  expenses: 'Expense Management',
  budget: 'Budget Planning',
  reports: 'Reports & Analytics',
  history: 'Transaction History',
  settings: 'Settings',
};

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const {
    activeNav,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    openAddModal,
  } = useFinance();

  const showMonthSelector =
    activeNav === 'dashboard' ||
    activeNav === 'budget' ||
    activeNav === 'reports';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile Trigger + Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
            {PAGE_TITLES[activeNav]}
          </h1>
        </div>
      </div>

      {/* Right: Period Filter + Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        {showMonthSelector && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
            <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
            <label htmlFor="period-select" className="sr-only">
              Select Month
            </label>
            <select
              id="period-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              {availableMonths.map((monthKey) => (
                <option key={monthKey} value={monthKey}>
                  {formatMonthLabel(monthKey)}
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          type="button"
          onClick={() =>
            openAddModal(activeNav === 'income' ? 'income' : 'expense')
          }
          className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-sm shadow-blue-600/15 transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Add Transaction</span>
        </button>
      </div>
    </header>
  );
}

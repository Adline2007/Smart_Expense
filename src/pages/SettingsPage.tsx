import React, { useState } from 'react';
import {
  Save,
  Download,
  RotateCcw,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCY_OPTIONS, CurrencyCode } from '../types/finance';
import { exportTransactionsToCSV } from '../utils/calculations';
import { ConfirmDialog } from '../components/ConfirmDialog';
import avatarProfileImg from '../assets/images/avatar_user_profile_1797417298267.jpg';

export function SettingsPage() {
  const {
    settings,
    transactions,
    budgetConfig,
    updateSettings,
    restoreSampleData,
    clearAllData,
    addToast,
  } = useFinance();

  const [userName, setUserName] = useState(settings.userName);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [warningThreshold, setWarningThreshold] = useState(
    String(settings.warningThreshold)
  );
  const [confirmAction, setConfirmAction] = useState<'sample' | 'clear' | null>(
    null
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = userName.trim() || 'Alex Morgan';
    const threshold = Math.min(95, Math.max(50, Number(warningThreshold) || 80));
    updateSettings({
      userName: trimmed,
      currency,
      warningThreshold: threshold,
    });
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      budgetConfig,
      transactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smart-budget-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      type: 'success',
      title: 'Backup downloaded',
      message: 'Saved smart-budget-backup.json',
    });
  };

  const handleExportCSV = () => {
    const csv = exportTransactionsToCSV(transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'all-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      type: 'success',
      title: 'CSV exported',
      message: `Exported ${transactions.length} transactions.`,
    });
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Profile & Preferences */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
      >
        <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
          <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
            <img
              src={avatarProfileImg}
              alt={settings.userName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Profile & Display Preferences
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize your display name, currency formatting, and budget warning threshold.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="settings-name"
              type="text"
              maxLength={50}
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="settings-currency"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Currency
            </label>
            <select
              id="settings-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-threshold"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Budget Warning Alert (%)
            </label>
            <select
              id="settings-threshold"
              value={warningThreshold}
              onChange={(e) => setWarningThreshold(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              <option value="70">70% of limit</option>
              <option value="75">75% of limit</option>
              <option value="80">80% of limit</option>
              <option value="85">85% of limit</option>
              <option value="90">90% of limit</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-sm transition-all"
          >
            <Save className="w-4 h-4" />
            Save Preferences
          </button>
        </div>
      </form>

      {/* Data Management */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <h3 className="text-base font-bold text-slate-900">Data & Storage</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          All transactions and budget limits persist automatically in your browser local storage ({transactions.length} records stored).
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors text-left"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">Export CSV Ledger</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Download spreadsheet-compatible CSV
              </p>
            </div>
            <FileSpreadsheet className="w-5 h-5 text-blue-600 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleExportJSON}
            className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors text-left"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">Backup JSON Data</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Save full backup of budgets & entries
              </p>
            </div>
            <Download className="w-5 h-5 text-indigo-600 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('sample')}
            className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors text-left"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Restore Sample Dataset
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Load multi-month demo transactions
              </p>
            </div>
            <RotateCcw className="w-5 h-5 text-slate-600 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('clear')}
            className="flex items-center justify-between p-4 rounded-xl border border-rose-200 hover:bg-rose-50/70 transition-colors text-left"
          >
            <div>
              <p className="text-sm font-semibold text-rose-700">
                Clear All Transactions
              </p>
              <p className="text-xs text-rose-600/80 mt-0.5">
                Remove every recorded transaction
              </p>
            </div>
            <Trash2 className="w-5 h-5 text-rose-600 shrink-0" />
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmAction === 'sample'}
        title="Restore sample dataset?"
        description="This will replace your current transaction list and budgets with the default multi-month sample dataset."
        confirmLabel="Restore Sample Data"
        danger={false}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          restoreSampleData();
          setConfirmAction(null);
        }}
      />

      <ConfirmDialog
        open={confirmAction === 'clear'}
        title="Clear all transactions?"
        description="This will delete all income and expense records from local storage. Consider exporting a backup first."
        confirmLabel="Clear All Data"
        danger={true}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          clearAllData();
          setConfirmAction(null);
        }}
      />
    </div>
  );
}

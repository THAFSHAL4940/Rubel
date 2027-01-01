import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Plus,
  Smartphone,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CATEGORY_COLOR_SWATCHES, CATEGORY_ICON_OPTIONS } from '../constants';
import type { AppState, Category, MonthKey } from '../types';
import { exportBackupJSON, exportExpensesToCSV, parseBackupJSON } from '../utils/export';
import { formatMonthLabel } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: AppState;
  selectedMonth: MonthKey;
  monthExpenseCount: number;
  onAddCategory: (category: { name: string; color: string; icon: string }) => Category | null;
  onDeleteCategory: (id: string) => void;
  onImportState: (imported: AppState, mode: 'replace' | 'merge') => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
  canInstallApp: boolean;
  isAppInstalled: boolean;
  isIOS: boolean;
  onInstallApp: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  state,
  selectedMonth,
  monthExpenseCount,
  onAddCategory,
  onDeleteCategory,
  onImportState,
  onLoadSampleData,
  onClearAllData,
  onNotify,
  canInstallApp,
  isAppInstalled,
  isIOS,
  onInstallApp,
}: SettingsModalProps) {
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState(CATEGORY_COLOR_SWATCHES[5]);
  const [catIcon, setCatIcon] = useState('plane');
  const [catError, setCatError] = useState('');

  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      setCatError('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const customCategories = state.categories.filter((c) => !c.isDefault);
  const monthExpenses = state.expenses.filter((e) => e.date.startsWith(selectedMonth));

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) {
      setCatError('Enter a category name.');
      return;
    }
    const created = onAddCategory({ name: trimmed, color: catColor, icon: catIcon });
    if (!created) {
      setCatError('A category with that name already exists.');
      return;
    }
    setCatName('');
    setCatError('');
  };

  const handleExportMonthCSV = () => {
    if (monthExpenses.length === 0) {
      onNotify(`No expenses in ${formatMonthLabel(selectedMonth)} to export.`, 'info');
      return;
    }
    exportExpensesToCSV(
      monthExpenses,
      state.categories,
      `expenses-${selectedMonth}.csv`
    );
    onNotify(`Exported ${monthExpenses.length} expenses for ${formatMonthLabel(selectedMonth)}.`, 'success');
  };

  const handleExportAllCSV = () => {
    if (state.expenses.length === 0) {
      onNotify('No expenses recorded yet to export.', 'info');
      return;
    }
    exportExpensesToCSV(state.expenses, state.categories, 'expenses-all-months.csv');
    onNotify(`Exported all ${state.expenses.length} expenses to CSV.`, 'success');
  };

  const handleExportJSON = () => {
    exportBackupJSON(state);
    onNotify('JSON backup downloaded.', 'success');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const { state: parsed, error } = parseBackupJSON(text);
      if (error || !parsed) {
        onNotify(error ?? 'Invalid backup file.', 'error');
        return;
      }
      onImportState(parsed, importMode);
      onClose();
    } catch {
      onNotify('Could not read the selected file.', 'error');
    }
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-slide-up flex max-h-[90vh] w-full max-w-2xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id="settings-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Settings & Data Management
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage custom categories, CSV exports, and local backups
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-6 overflow-y-auto p-5">
          {/* Custom Categories */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Tag className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Categories
              </h3>
            </div>

            <form
              onSubmit={handleCreateCategory}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  placeholder="Add custom category (e.g., Travel, Pets, Education)"
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (catError) setCatError('');
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
              {catError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{catError}</p>
              )}

              <div className="space-y-2">
                <div>
                  <span className="mb-1.5 block text-[11px] font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    Color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORY_COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setCatColor(swatch)}
                        className={`h-6 w-6 rounded-full transition-transform ${
                          catColor === swatch
                            ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch }}
                        aria-label={`Color ${swatch}`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    Icon
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORY_ICON_OPTIONS.map((iconName) => {
                      const active = catIcon === iconName;
                      return (
                        <button
                          key={iconName}
                          type="button"
                          onClick={() => setCatIcon(iconName)}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                            active
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                          }`}
                          aria-label={`Icon ${iconName}`}
                        >
                          <CategoryIcon name={iconName} className="h-4 w-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </form>

            {customCategories.length > 0 && (
              <div className="mt-3">
                <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Custom categories ({customCategories.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {customCategories.map((cat) => (
                    <span
                      key={cat.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1 pr-1.5 pl-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span
                        className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} className="h-2.5 w-2.5" />
                      </span>
                      {cat.name}
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id)}
                        className="ml-0.5 rounded-full p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                        aria-label={`Remove category ${cat.name}`}
                        title="Remove category (expenses move to Other)"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Export CSV */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Export CSV
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExportMonthCSV}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition-colors hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {formatMonthLabel(selectedMonth, 'short')} CSV
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {monthExpenseCount} {monthExpenseCount === 1 ? 'expense' : 'expenses'}
                  </p>
                </div>
                <Download className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={handleExportAllCSV}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition-colors hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    All Months CSV
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {state.expenses.length} total{' '}
                    {state.expenses.length === 1 ? 'expense' : 'expenses'}
                  </p>
                </div>
                <Download className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </section>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* JSON Backup & Restore */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Database className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                JSON Backup & Restore
              </h3>
            </div>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
              All data is stored locally in your browser (schema v{state.schemaVersion}). Download a
              JSON backup periodically so you never lose records.
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportJSON}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-4 w-4" />
                Export JSON Backup
              </button>

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800/70">
                <select
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value as 'replace' | 'merge')}
                  aria-label="JSON import mode"
                  className="bg-transparent text-xs font-medium text-slate-600 focus:outline-none dark:text-slate-300"
                >
                  <option value="replace" className="dark:bg-slate-900">
                    Replace current
                  </option>
                  <option value="merge" className="dark:bg-slate-900">
                    Merge with current
                  </option>
                </select>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          </section>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Install as Offline App (PWA) */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Offline App Install
              </h3>
            </div>

            {isAppInstalled ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Rubel is installed and ready to use offline on this device.
              </div>
            ) : canInstallApp ? (
              <div className="flex flex-col gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-indigo-500/30 dark:bg-indigo-500/10">
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  Install Rubel on your phone or computer for full-screen, offline access.
                </p>
                <button
                  type="button"
                  onClick={onInstallApp}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Install App
                </button>
              </div>
            ) : isIOS ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                On iPhone/iPad Safari, tap <strong>Share</strong> →{' '}
                <strong>Add to Home Screen</strong> to install Rubel for offline use.
              </p>
            ) : (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                To install offline, deploy this app to an HTTPS host (like Vercel or Netlify), open
                it in Chrome/Edge/Safari, and choose <strong>Install app</strong> or{' '}
                <strong>Add to Home Screen</strong>.
              </p>
            )}
          </section>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Sample Data & Clear All */}
          <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => {
                onLoadSampleData();
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <Database className="h-3.5 w-3.5" />
              Load Sample Data
            </button>

            {confirmClear ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 dark:border-rose-500/30 dark:bg-rose-500/10">
                <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  Delete all saved data?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setConfirmClear(false);
                    onClose();
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All Data
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

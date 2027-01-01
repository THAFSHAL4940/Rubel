import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Moon,
  Plus,
  Settings,
  Sun,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MONTH_NAMES_SHORT } from '../constants';
import type { MonthKey, ThemeMode } from '../types';
import {
  formatMonthLabel,
  getCurrentMonthKey,
  parseMonthKey,
  shiftMonthKey,
} from '../utils/format';

interface HeaderProps {
  selectedMonth: MonthKey;
  onSelectMonth: (monthKey: MonthKey) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAddExpense: () => void;
  onOpenSettings: () => void;
  canInstallApp?: boolean;
  onInstallApp?: () => void;
}

export function Header({
  selectedMonth,
  onSelectMonth,
  theme,
  onToggleTheme,
  onOpenAddExpense,
  onOpenSettings,
  canInstallApp,
  onInstallApp,
}: HeaderProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const { year: selectedYear, month: selectedMonthNum } = parseMonthKey(selectedMonth);
  const [pickerYear, setPickerYear] = useState(selectedYear);
  const pickerRef = useRef<HTMLDivElement>(null);

  const currentMonthKey = getCurrentMonthKey();
  const isCurrentMonth = selectedMonth === currentMonthKey;

  useEffect(() => {
    setPickerYear(selectedYear);
  }, [selectedYear]);

  useEffect(() => {
    if (!pickerOpen) return;
    function handleOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setPickerOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [pickerOpen]);

  const handleSelectMonthGrid = (monthIndex: number) => {
    const key = `${pickerYear}-${String(monthIndex + 1).padStart(2, '0')}`;
    onSelectMonth(key);
    setPickerOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <img
            src="/rubel-logo.png"
            alt="Rubel logo"
            className="h-9.5 w-9.5 shrink-0 rounded-xl shadow-sm shadow-black/20 ring-1 ring-black/10 dark:ring-white/10"
          />
          <div className="leading-none">
            <h1 className="font-brand text-lg font-semibold tracking-[0.22em] text-slate-900 dark:text-[#efebe2]">
              RUBEL
            </h1>
            <div className="mt-1 hidden items-center gap-1.5 sm:flex">
              <span className="h-[1.5px] w-3.5 rounded-full bg-indigo-500" />
              <p className="text-[9px] font-medium tracking-[0.18em] text-slate-500 uppercase dark:text-slate-400">
                Your Money, Simplified
              </p>
            </div>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2 sm:order-3">
          {canInstallApp && onInstallApp && (
            <button
              type="button"
              onClick={onInstallApp}
              className="hidden h-9 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 sm:inline-flex dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
              title="Install Rubel as an offline app"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Open settings and data options"
            title="Settings, Categories & Backup"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenAddExpense}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500/40 focus:outline-none dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden xs:inline sm:inline">Add Expense</span>
          </button>
        </div>

        {/* Month Switcher */}
        <div
          ref={pickerRef}
          className="relative flex w-full items-center justify-center sm:order-2 sm:w-auto"
        >
          <div className="inline-flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-1 sm:w-auto dark:border-slate-800 dark:bg-slate-900/90">
            <button
              type="button"
              onClick={() => onSelectMonth(shiftMonthKey(selectedMonth, -1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-xs dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setPickerOpen((o) => !o)}
              className="flex items-center gap-2 rounded-lg px-3 py-1 text-sm font-semibold text-slate-800 transition-colors hover:bg-white hover:shadow-xs dark:text-slate-100 dark:hover:bg-slate-800"
              aria-expanded={pickerOpen}
              aria-label="Choose month and year"
            >
              <Calendar className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="min-w-[116px] text-center">
                {formatMonthLabel(selectedMonth, 'long')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectMonth(shiftMonthKey(selectedMonth, 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-xs dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {pickerOpen && (
            <div className="animate-fade-slide-up absolute top-full left-1/2 z-40 mt-2 w-64 -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y - 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label="Previous year"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {pickerYear}
                </span>
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y + 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label="Next year"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {MONTH_NAMES_SHORT.map((name, idx) => {
                  const key = `${pickerYear}-${String(idx + 1).padStart(2, '0')}`;
                  const isSelected = pickerYear === selectedYear && idx + 1 === selectedMonthNum;
                  const isThisMonth = key === currentMonthKey;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => handleSelectMonthGrid(idx)}
                      className={`rounded-lg px-2 py-2 text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                          : isThisMonth
                            ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>

              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectMonth(currentMonthKey);
                    setPickerOpen(false);
                  }}
                  className="mt-3 w-full rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Jump to Current Month
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

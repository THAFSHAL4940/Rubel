import {
  Activity,
  Check,
  Pencil,
  PiggyBank,
  Target,
  TrendingDown,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MonthKey } from '../types';
import { formatINR, getElapsedDaysForMonth } from '../utils/format';

interface SummaryCardsProps {
  monthKey: MonthKey;
  budget: number;
  totalSpent: number;
  transactionCount: number;
  onUpdateBudget: (newBudget: number) => void;
}

export function SummaryCards({
  monthKey,
  budget,
  totalSpent,
  transactionCount,
  onUpdateBudget,
}: SummaryCardsProps) {
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(budget));
  const [budgetError, setBudgetError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBudgetDraft(String(budget));
    setEditingBudget(false);
    setBudgetError('');
  }, [budget, monthKey]);

  useEffect(() => {
    if (editingBudget && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingBudget]);

  const remaining = budget - totalSpent;
  const isOverBudget = budget > 0 && totalSpent > budget;
  const percentUsed = budget > 0 ? (totalSpent / budget) * 100 : totalSpent > 0 ? 100 : 0;
  const clampedPercent = Math.min(100, Math.max(0, percentUsed));

  const { days: elapsedDays, label: elapsedLabel } = getElapsedDaysForMonth(monthKey);
  const dailyAvg = elapsedDays > 0 ? totalSpent / elapsedDays : 0;

  // Progress bar color thresholds: green < 75%, amber 75–99.9%, red >= 100%
  const progressTone =
    percentUsed >= 100
      ? {
          bar: 'bg-rose-500 dark:bg-rose-500',
          badge:
            'bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/20',
          statusText: 'Over budget',
        }
      : percentUsed >= 75
        ? {
            bar: 'bg-amber-500 dark:bg-amber-400',
            badge:
              'bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/20',
            statusText: 'Approaching limit',
          }
        : {
            bar: 'bg-emerald-500 dark:bg-emerald-400',
            badge:
              'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/20',
            statusText: 'On track',
          };

  const handleSaveBudget = () => {
    const cleaned = budgetDraft.replace(/,/g, '').trim();
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0) {
      setBudgetError('Enter a valid amount (0 or more).');
      return;
    }
    onUpdateBudget(Math.round(num * 100) / 100);
    setEditingBudget(false);
    setBudgetError('');
  };

  return (
    <section aria-label="Monthly summary" className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Monthly Budget (Editable) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Monthly Budget
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Target className="h-4 w-4" />
            </span>
          </div>

          {editingBudget ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveBudget();
              }}
              className="mt-2.5"
            >
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm font-medium text-slate-400">
                    ₹
                  </span>
                  <input
                    ref={inputRef}
                    type="number"
                    min="0"
                    step="any"
                    value={budgetDraft}
                    onChange={(e) => {
                      setBudgetDraft(e.target.value);
                      if (budgetError) setBudgetError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setBudgetDraft(String(budget));
                        setEditingBudget(false);
                        setBudgetError('');
                      }
                    }}
                    aria-label="Edit monthly budget amount"
                    className="w-full rounded-lg border border-indigo-400 bg-slate-50 py-1.5 pr-2 pl-6 text-sm font-semibold text-slate-900 tabular-nums focus:ring-2 focus:ring-indigo-500/30 focus:outline-none dark:border-indigo-500 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  aria-label="Save budget"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBudgetDraft(String(budget));
                    setEditingBudget(false);
                    setBudgetError('');
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                  aria-label="Cancel budget edit"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {budgetError && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{budgetError}</p>
              )}
            </form>
          ) : (
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <p className="truncate text-xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl dark:text-white">
                {formatINR(budget)}
              </p>
              <button
                type="button"
                onClick={() => setEditingBudget(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                aria-label="Edit monthly budget"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
            </div>
          )}

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click edit to adjust target
          </p>
        </div>

        {/* Total Spent */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Total Spent
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <TrendingDown className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 truncate text-xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl dark:text-white">
            {formatINR(totalSpent)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {transactionCount} {transactionCount === 1 ? 'expense' : 'expenses'} recorded
          </p>
        </div>

        {/* Remaining Balance */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Remaining Balance
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                isOverBudget
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                  : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
              }`}
            >
              {isOverBudget ? <Wallet className="h-4 w-4" /> : <PiggyBank className="h-4 w-4" />}
            </span>
          </div>
          <p
            className={`mt-2.5 truncate text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${
              isOverBudget
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {remaining < 0 ? `-${formatINR(Math.abs(remaining))}` : formatINR(remaining)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isOverBudget
              ? `Exceeded budget by ${formatINR(Math.abs(remaining))}`
              : budget > 0
                ? `${Math.max(0, 100 - percentUsed).toFixed(1)}% of budget left`
                : 'Set a monthly budget to track'}
          </p>
        </div>

        {/* Daily Average Spend */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Daily Average
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 truncate text-xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl dark:text-white">
            {formatINR(dailyAvg)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{elapsedLabel}</p>
        </div>
      </div>

      {/* Budget Progress Bar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-xs sm:px-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
              Budget Utilization
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${progressTone.badge}`}
            >
              {progressTone.statusText}
            </span>
          </div>
          <div className="text-xs font-medium text-slate-600 tabular-nums sm:text-sm dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">
              {formatINR(totalSpent)}
            </span>{' '}
            <span className="text-slate-400">/</span> {formatINR(budget)}{' '}
            <span className="ml-1 font-semibold text-slate-700 dark:text-slate-200">
              ({percentUsed.toFixed(1)}%)
            </span>
          </div>
        </div>

        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="progressbar"
          aria-valuenow={Math.round(percentUsed)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Monthly budget usage percentage"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${progressTone.bar}`}
            style={{ width: `${clampedPercent}%` }}
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
          <span>0%</span>
          <span className="hidden sm:inline">75% amber threshold</span>
          <span>100%</span>
        </div>
      </div>
    </section>
  );
}

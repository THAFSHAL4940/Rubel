import {
  CalendarDays,
  Check,
  Layers,
  Pencil,
  RotateCcw,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Category, Expense, MonthKey } from '../types';
import { formatINR, formatMonthLabel, getWeeksForMonth } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface BudgetsViewProps {
  monthKey: MonthKey;
  monthExpenses: Expense[];
  categories: Category[];
  monthlyBudget: number;
  weeklyBudget: number;
  hasCustomWeeklyBudget: boolean;
  effectiveCategoryBudgets: Record<string, number>;
  monthCategoryBudgetOverrides: Record<string, number>;
  onUpdateMonthlyBudget: (amount: number) => void;
  onUpdateWeeklyBudget: (amount: number) => void;
  onResetWeeklyBudget: () => void;
  onUpdateCategoryBudget: (categoryId: string, amount: number, saveAsDefault: boolean) => void;
  onRemoveCategoryBudget: (categoryId: string) => void;
}

function getTone(pct: number) {
  if (pct >= 100) {
    return {
      bar: 'bg-rose-500',
      text: 'text-rose-600 dark:text-rose-400',
      badge:
        'bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/20',
      label: 'Over limit',
    };
  }
  if (pct >= 75) {
    return {
      bar: 'bg-amber-500 dark:bg-amber-400',
      text: 'text-amber-600 dark:text-amber-400',
      badge:
        'bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/20',
      label: 'Near limit',
    };
  }
  return {
    bar: 'bg-emerald-500 dark:bg-emerald-400',
    text: 'text-emerald-600 dark:text-emerald-400',
    badge:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/20',
    label: 'On track',
  };
}

export function BudgetsView({
  monthKey,
  monthExpenses,
  categories,
  monthlyBudget,
  weeklyBudget,
  hasCustomWeeklyBudget,
  effectiveCategoryBudgets,
  monthCategoryBudgetOverrides,
  onUpdateMonthlyBudget,
  onUpdateWeeklyBudget,
  onResetWeeklyBudget,
  onUpdateCategoryBudget,
  onRemoveCategoryBudget,
}: BudgetsViewProps) {
  const [editingMonthly, setEditingMonthly] = useState(false);
  const [monthlyDraft, setMonthlyDraft] = useState(String(monthlyBudget));

  const [editingWeekly, setEditingWeekly] = useState(false);
  const [weeklyDraft, setWeeklyDraft] = useState(String(weeklyBudget));

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catDraft, setCatDraft] = useState('');
  const [saveAsDefault, setSaveAsDefault] = useState(true);

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of monthExpenses) {
      map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount);
    }
    return map;
  }, [monthExpenses]);

  const weeks = useMemo(() => {
    const ranges = getWeeksForMonth(monthKey);
    return ranges.map((week) => {
      const spent = monthExpenses.reduce((sum, e) => {
        if (e.date >= week.startDate && e.date <= week.endDate) return sum + e.amount;
        return sum;
      }, 0);
      const count = monthExpenses.filter(
        (e) => e.date >= week.startDate && e.date <= week.endDate
      ).length;
      return { ...week, spent, count };
    });
  }, [monthKey, monthExpenses]);

  const totalAllocatedCategoryBudget = useMemo(
    () => Object.values(effectiveCategoryBudgets).reduce((sum, v) => sum + v, 0),
    [effectiveCategoryBudgets]
  );

  const monthPct = monthlyBudget > 0 ? (totalSpent / monthlyBudget) * 100 : totalSpent > 0 ? 100 : 0;
  const monthTone = getTone(monthPct);

  const currentWeekData = weeks.find((w) => w.isCurrentWeek);
  const activeWeekSpent = currentWeekData ? currentWeekData.spent : weeks[0]?.spent ?? 0;
  const activeWeekPct =
    weeklyBudget > 0 ? (activeWeekSpent / weeklyBudget) * 100 : activeWeekSpent > 0 ? 100 : 0;
  const activeWeekTone = getTone(activeWeekPct);

  const handleSaveMonthly = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(monthlyDraft);
    if (!Number.isFinite(num) || num < 0) return;
    onUpdateMonthlyBudget(Math.round(num * 100) / 100);
    setEditingMonthly(false);
  };

  const handleSaveWeekly = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weeklyDraft);
    if (!Number.isFinite(num) || num < 0) return;
    onUpdateWeeklyBudget(Math.round(num * 100) / 100);
    setEditingWeekly(false);
  };

  const startEditCategory = (catId: string) => {
    const existing = effectiveCategoryBudgets[catId];
    setEditingCatId(catId);
    setCatDraft(existing !== undefined ? String(existing) : '');
    setSaveAsDefault(!(catId in monthCategoryBudgetOverrides));
  };

  const handleSaveCategory = (catId: string) => {
    const num = Number(catDraft);
    if (!Number.isFinite(num) || num <= 0) return;
    onUpdateCategoryBudget(catId, Math.round(num * 100) / 100, saveAsDefault);
    setEditingCatId(null);
    setCatDraft('');
  };

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const aHas = (effectiveCategoryBudgets[a.id] ?? 0) > 0 ? 1 : 0;
      const bHas = (effectiveCategoryBudgets[b.id] ?? 0) > 0 ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      return (spentByCategory.get(b.id) ?? 0) - (spentByCategory.get(a.id) ?? 0);
    });
  }, [categories, effectiveCategoryBudgets, spentByCategory]);

  return (
    <div className="space-y-5">
      {/* Top 2 cards: Monthly Budget & Weekly Budget */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Monthly Budget */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <Target className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Monthly Budget
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatMonthLabel(monthKey)} overall spending limit
                </p>
              </div>
            </div>
            {!editingMonthly && (
              <button
                type="button"
                onClick={() => {
                  setMonthlyDraft(String(monthlyBudget));
                  setEditingMonthly(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
            )}
          </div>

          {editingMonthly ? (
            <form onSubmit={handleSaveMonthly} className="mt-4 flex items-center gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  autoFocus
                  value={monthlyDraft}
                  onChange={(e) => setMonthlyDraft(e.target.value)}
                  aria-label="Monthly budget limit"
                  className="w-full rounded-xl border border-indigo-400 bg-slate-50 py-2 pr-3 pl-7 text-sm font-semibold text-slate-900 tabular-nums focus:ring-2 focus:ring-indigo-500/25 focus:outline-none dark:border-indigo-500 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500"
                aria-label="Save monthly budget"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditingMonthly(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                aria-label="Cancel monthly budget edit"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                {formatINR(monthlyBudget)}
              </p>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${monthTone.badge}`}
              >
                {monthPct.toFixed(1)}% · {monthTone.label}
              </span>
            </div>
          )}

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${monthTone.bar}`}
              style={{ width: `${Math.min(100, Math.max(0, monthPct))}%` }}
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <span>Spent: {formatINR(totalSpent)}</span>
            <span className={monthlyBudget - totalSpent < 0 ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}>
              {monthlyBudget - totalSpent < 0
                ? `Over by ${formatINR(Math.abs(monthlyBudget - totalSpent))}`
                : `Left: ${formatINR(monthlyBudget - totalSpent)}`}
            </span>
          </div>

          {totalAllocatedCategoryBudget > 0 && (
            <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              Category caps total{' '}
              <strong className="tabular-nums text-slate-900 dark:text-white">
                {formatINR(totalAllocatedCategoryBudget, false)}
              </strong>{' '}
              {totalAllocatedCategoryBudget > monthlyBudget
                ? `(${formatINR(totalAllocatedCategoryBudget - monthlyBudget, false)} above monthly budget)`
                : `(${formatINR(monthlyBudget - totalAllocatedCategoryBudget, false)} unallocated)`}
            </div>
          )}
        </section>

        {/* Weekly Budget */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                <CalendarDays className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Weekly Budget
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {hasCustomWeeklyBudget
                    ? 'Custom weekly limit for this month'
                    : 'Auto-calculated (Monthly ÷ 4)'}
                </p>
              </div>
            </div>
            {!editingWeekly && (
              <div className="flex items-center gap-1">
                {hasCustomWeeklyBudget && (
                  <button
                    type="button"
                    onClick={onResetWeeklyBudget}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                    title="Reset to Monthly ÷ 4"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Auto
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setWeeklyDraft(String(weeklyBudget));
                    setEditingWeekly(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </button>
              </div>
            )}
          </div>

          {editingWeekly ? (
            <form onSubmit={handleSaveWeekly} className="mt-4 flex items-center gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  autoFocus
                  value={weeklyDraft}
                  onChange={(e) => setWeeklyDraft(e.target.value)}
                  aria-label="Weekly budget limit"
                  className="w-full rounded-xl border border-indigo-400 bg-slate-50 py-2 pr-3 pl-7 text-sm font-semibold text-slate-900 tabular-nums focus:ring-2 focus:ring-indigo-500/25 focus:outline-none dark:border-indigo-500 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500"
                aria-label="Save weekly budget"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditingWeekly(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                aria-label="Cancel weekly budget edit"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                {formatINR(weeklyBudget)}
                <span className="ml-1 text-xs font-medium text-slate-400">/ week</span>
              </p>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${activeWeekTone.badge}`}
              >
                {currentWeekData ? 'This week: ' : 'Week 1: '}
                {activeWeekPct.toFixed(0)}%
              </span>
            </div>
          )}

          {/* Week-by-week bars */}
          <div className="mt-4 space-y-2.5">
            {weeks.map((week) => {
              const pct =
                weeklyBudget > 0 ? (week.spent / weeklyBudget) * 100 : week.spent > 0 ? 100 : 0;
              const tone = getTone(pct);
              return (
                <div key={week.weekNumber}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {week.label}
                      </span>
                      {week.isCurrentWeek && (
                        <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          Current
                        </span>
                      )}
                    </div>
                    <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatINR(week.spent, false)}
                      <span className="font-normal text-slate-400">
                        {' '}
                        / {formatINR(weeklyBudget, false)}
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Category-Specific Budgets */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
                Category Budgets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set individual limits for categories like Food, Bills, Shopping, or Investments
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sortedCategories.map((cat) => {
            const spent = spentByCategory.get(cat.id) ?? 0;
            const limit = effectiveCategoryBudgets[cat.id];
            const hasLimit = typeof limit === 'number' && limit > 0;
            const pct = hasLimit ? (spent / limit) * 100 : 0;
            const tone = getTone(pct);
            const isEditing = editingCatId === cat.id;
            const isOverride = cat.id in monthCategoryBudgetOverrides;

            return (
              <div
                key={cat.id}
                className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-3.5 transition-colors dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Spent: {formatINR(spent, false)}
                        {hasLimit && isOverride ? ' · This month only' : ''}
                      </p>
                    </div>
                  </div>

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditCategory(cat.id)}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                      >
                        {hasLimit ? 'Edit' : 'Set limit'}
                      </button>
                      {hasLimit && (
                        <button
                          type="button"
                          onClick={() => onRemoveCategoryBudget(cat.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                          aria-label={`Remove budget for ${cat.name}`}
                          title="Remove category limit"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveCategory(cat.id);
                    }}
                    className="mt-3 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-slate-400">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="1"
                          step="any"
                          autoFocus
                          placeholder="Monthly limit"
                          value={catDraft}
                          onChange={(e) => setCatDraft(e.target.value)}
                          className="w-full rounded-lg border border-indigo-400 bg-white py-1.5 pr-2.5 pl-6 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none dark:border-indigo-500 dark:bg-slate-900 dark:text-white"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500"
                        aria-label="Save category limit"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
                        aria-label="Cancel category limit"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={saveAsDefault}
                        onChange={(e) => setSaveAsDefault(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Apply as default for all months
                    </label>
                  </form>
                ) : hasLimit ? (
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-xs tabular-nums">
                      <span className={`font-semibold ${tone.text}`}>
                        {spent > limit
                          ? `Over by ${formatINR(spent - limit, false)}`
                          : `${formatINR(limit - spent, false)} left`}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {pct.toFixed(0)}% of {formatINR(limit, false)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="mt-2.5 text-xs text-slate-400 dark:text-slate-500">
                    No cap set yet — click &ldquo;Set limit&rdquo; to track this category.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

import {
  ArrowUpDown,
  Check,
  Database,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { PAYMENT_MODES } from '../constants';
import type {
  Category,
  Expense,
  FilterState,
  MonthKey,
  PaymentMode,
  SortOption,
} from '../types';
import { formatDisplayDate, formatINR, formatMonthLabel } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface TransactionListProps {
  monthKey: MonthKey;
  allMonthExpensesCount: number;
  expenses: Expense[];
  categories: Category[];
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  onUpdateExpense: (id: string, patch: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onDeleteExpense: (id: string) => void;
  onOpenAddExpense: () => void;
  onLoadSampleData: () => void;
  hasAnyExpensesAnywhere: boolean;
}

const MODE_STYLES: Record<PaymentMode, string> = {
  UPI: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  Card: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  Cash: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  'Net Banking': 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
};

export function TransactionList({
  monthKey,
  allMonthExpensesCount,
  expenses,
  categories,
  filters,
  onChangeFilters,
  onResetFilters,
  onUpdateExpense,
  onDeleteExpense,
  onOpenAddExpense,
  onLoadSampleData,
  hasAnyExpensesAnywhere,
}: TransactionListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editDraft, setEditDraft] = useState<{
    title: string;
    amount: string;
    categoryId: string;
    date: string;
    paymentMode: PaymentMode;
    notes: string;
  }>({
    title: '',
    amount: '',
    categoryId: 'other',
    date: '',
    paymentMode: 'UPI',
    notes: '',
  });
  const [editError, setEditError] = useState('');

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const isFiltered =
    filters.search.trim() !== '' ||
    filters.categoryId !== 'all' ||
    filters.paymentMode !== 'all';

  const filteredTotal = expenses.reduce((acc, e) => acc + e.amount, 0);

  const startEdit = (exp: Expense) => {
    setDeletingId(null);
    setEditingId(exp.id);
    setEditError('');
    setEditDraft({
      title: exp.title ?? '',
      amount: String(exp.amount),
      categoryId: exp.categoryId,
      date: exp.date,
      paymentMode: exp.paymentMode,
      notes: exp.notes ?? '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError('');
  };

  const saveEdit = (id: string) => {
    const numericAmount = Number(editDraft.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setEditError('Amount must be greater than ₹0.');
      return;
    }
    if (!editDraft.categoryId || !categoryMap.has(editDraft.categoryId)) {
      setEditError('Please select a category.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(editDraft.date)) {
      setEditError('Please choose a valid date.');
      return;
    }
    onUpdateExpense(id, {
      title: editDraft.title.trim() || undefined,
      amount: Math.round(numericAmount * 100) / 100,
      categoryId: editDraft.categoryId,
      date: editDraft.date,
      paymentMode: editDraft.paymentMode,
      notes: editDraft.notes.trim() || undefined,
    });
    setEditingId(null);
    setEditError('');
  };

  return (
    <section
      aria-label="Transactions"
      className="rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Toolbar header */}
      <div className="space-y-3 border-b border-slate-100 p-4 sm:p-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
              Transactions
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              {isFiltered ? `${expenses.length} of ${allMonthExpensesCount}` : expenses.length}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {expenses.length > 0 && (
              <span className="text-xs font-medium text-slate-500 tabular-nums sm:text-sm dark:text-slate-400">
                {isFiltered ? 'Filtered total: ' : 'Total: '}
                <strong className="text-slate-900 dark:text-white">
                  {formatINR(filteredTotal)}
                </strong>
              </span>
            )}
            {isFiltered && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Search, Filters & Sort */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title or notes..."
              value={filters.search}
              onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
              aria-label="Search expenses by title or notes"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-9 text-sm text-slate-900 transition-colors focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-400"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, search: '' })}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="lg:col-span-3">
            <select
              value={filters.categoryId}
              onChange={(e) => onChangeFilters({ ...filters, categoryId: e.target.value })}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 transition-colors focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={filters.paymentMode}
              onChange={(e) => onChangeFilters({ ...filters, paymentMode: e.target.value })}
              aria-label="Filter by payment mode"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 transition-colors focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Modes</option>
              {PAYMENT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>

          <div className="relative lg:col-span-2">
            <ArrowUpDown className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select
              value={filters.sort}
              onChange={(e) =>
                onChangeFilters({ ...filters, sort: e.target.value as SortOption })
              }
              aria-label="Sort expenses"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-8 text-sm text-slate-700 transition-colors focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest amount</option>
              <option value="lowest">Lowest amount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty States */}
      {allMonthExpensesCount === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Receipt className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            No expenses for {formatMonthLabel(monthKey)}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Start tracking your spending by adding your first expense for this month.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Plus className="h-4 w-4" />
              Add First Expense
            </button>
            {!hasAnyExpensesAnywhere && (
              <button
                type="button"
                onClick={onLoadSampleData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <Database className="h-4 w-4" />
                Load Sample Data
              </button>
            )}
          </div>
        </div>
      ) : expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
            <Search className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
            No matching transactions
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try adjusting your search query or filter selections.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {expenses.map((exp) => {
            const cat = categoryMap.get(exp.categoryId) ?? {
              id: 'other',
              name: 'Other',
              color: '#64748b',
              icon: 'tag',
            };
            const isEditing = editingId === exp.id;
            const isDeleting = deletingId === exp.id;

            if (isEditing) {
              return (
                <li
                  key={exp.id}
                  className="bg-indigo-50/40 px-4 py-4 sm:px-5 dark:bg-indigo-500/5"
                >
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveEdit(exp.id);
                    }}
                    className="space-y-3"
                  >
                    {editError && (
                      <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                        {editError}
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                      <input
                        type="text"
                        value={editDraft.title}
                        onChange={(e) =>
                          setEditDraft((d) => ({ ...d, title: e.target.value }))
                        }
                        placeholder="Title / description (optional)"
                        aria-label="Edit title"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:col-span-5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <div className="relative sm:col-span-3">
                        <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-slate-400">
                          ₹
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={editDraft.amount}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, amount: e.target.value }))
                          }
                          aria-label="Edit amount"
                          className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-2.5 pl-6 text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          required
                        />
                      </div>
                      <input
                        type="date"
                        value={editDraft.date}
                        onChange={(e) =>
                          setEditDraft((d) => ({ ...d, date: e.target.value }))
                        }
                        aria-label="Edit date"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:col-span-4 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                      <select
                        value={editDraft.categoryId}
                        onChange={(e) =>
                          setEditDraft((d) => ({ ...d, categoryId: e.target.value }))
                        }
                        aria-label="Edit category"
                        required
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none sm:col-span-4 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editDraft.paymentMode}
                        onChange={(e) =>
                          setEditDraft((d) => ({
                            ...d,
                            paymentMode: e.target.value as PaymentMode,
                          }))
                        }
                        aria-label="Edit payment mode"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none sm:col-span-3 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {PAYMENT_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editDraft.notes}
                        onChange={(e) =>
                          setEditDraft((d) => ({ ...d, notes: e.target.value }))
                        }
                        placeholder="Notes (optional)"
                        aria-label="Edit notes"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none sm:col-span-5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save changes
                      </button>
                    </div>
                  </form>
                </li>
              );
            }

            return (
              <li
                key={exp.id}
                className="group flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:hover:bg-slate-800/40"
              >
                {/* Left: Icon & details */}
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {exp.title || cat.name}
                      </p>
                      <span
                        className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${MODE_STYLES[exp.paymentMode]}`}
                      >
                        {exp.paymentMode}
                      </span>
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {exp.title && (
                        <>
                          <span className="font-medium text-slate-600 dark:text-slate-300">
                            {cat.name}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                        </>
                      )}
                      <span>{formatDisplayDate(exp.date)}</span>
                      {exp.notes && (
                        <>
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                          <span className="max-w-[260px] truncate italic">{exp.notes}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Amount & Actions */}
                <div className="flex items-center justify-between gap-3 pl-12 sm:justify-end sm:pl-0">
                  <span className="text-sm font-bold text-slate-900 tabular-nums sm:text-base dark:text-white">
                    {formatINR(exp.amount)}
                  </span>

                  {isDeleting ? (
                    <div className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 dark:border-rose-500/30 dark:bg-rose-500/10">
                      <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                        Delete?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteExpense(exp.id);
                          setDeletingId(null);
                        }}
                        className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingId(null)}
                        className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(exp)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                        aria-label={`Edit ${exp.title || cat.name}`}
                        title="Edit expense"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setDeletingId(exp.id);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        aria-label={`Delete ${exp.title || cat.name}`}
                        title="Delete expense"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

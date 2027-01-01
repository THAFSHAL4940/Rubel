import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PAYMENT_MODES } from '../constants';
import type { Category, MonthKey, PaymentMode, Recurrence, UpcomingExpense } from '../types';
import { formatINR, formatShortDate, getDaysUntilDate, toDateString } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface UpcomingViewProps {
  monthKey: MonthKey;
  upcomingExpenses: UpcomingExpense[];
  categories: Category[];
  monthlyRemaining: number;
  onAddUpcoming: (data: Omit<UpcomingExpense, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateUpcoming: (
    id: string,
    patch: Omit<UpcomingExpense, 'id' | 'createdAt' | 'updatedAt'>
  ) => void;
  onDeleteUpcoming: (id: string) => void;
  onMarkPaid: (item: UpcomingExpense) => void;
}

type UpcomingFilter = 'all' | 'overdue' | 'next30' | 'thisMonth' | 'recurring';

function getDueBadge(daysUntil: number) {
  if (daysUntil < 0) {
    const abs = Math.abs(daysUntil);
    return {
      text: `Overdue by ${abs} ${abs === 1 ? 'day' : 'days'}`,
      cls: 'bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/20',
    };
  }
  if (daysUntil === 0) {
    return {
      text: 'Due today',
      cls: 'bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/20',
    };
  }
  if (daysUntil === 1) {
    return {
      text: 'Due tomorrow',
      cls: 'bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/20',
    };
  }
  if (daysUntil <= 7) {
    return {
      text: `In ${daysUntil} days`,
      cls: 'bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/20',
    };
  }
  return {
    text: `In ${daysUntil} days`,
    cls: 'bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/20',
  };
}

export function UpcomingView({
  monthKey,
  upcomingExpenses,
  categories,
  monthlyRemaining,
  onAddUpcoming,
  onUpdateUpcoming,
  onDeleteUpcoming,
  onMarkPaid,
}: UpcomingViewProps) {
  const [filter, setFilter] = useState<UpcomingFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'bills-utilities');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return toDateString(d);
  });
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategoryId(categories[0]?.id ?? 'bills-utilities');
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setDueDate(toDateString(d));
    setPaymentMode('UPI');
    setRecurrence('none');
    setNotes('');
    setError('');
  };

  const openEdit = (item: UpcomingExpense) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(String(item.amount));
    setCategoryId(item.categoryId);
    setDueDate(item.dueDate);
    setPaymentMode(item.paymentMode);
    setRecurrence(item.recurrence);
    setNotes(item.notes ?? '');
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim()) {
      setError('Please enter a title for the upcoming expense.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('Amount must be greater than ₹0.');
      return;
    }
    if (!categoryId || !categoryMap.has(categoryId)) {
      setError('Please select a category.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      setError('Please pick a valid due date.');
      return;
    }

    const payload = {
      title: title.trim(),
      amount: Math.round(num * 100) / 100,
      categoryId,
      dueDate,
      paymentMode,
      recurrence,
      notes: notes.trim() || undefined,
    };

    if (editingId) {
      onUpdateUpcoming(editingId, payload);
    } else {
      onAddUpcoming(payload);
    }
    setFormOpen(false);
    resetForm();
  };

  const summary = useMemo(() => {
    let overdueTotal = 0;
    let overdueCount = 0;
    let next30Total = 0;
    let next30Count = 0;
    let thisMonthTotal = 0;
    let totalPlanned = 0;

    for (const item of upcomingExpenses) {
      const days = getDaysUntilDate(item.dueDate);
      totalPlanned += item.amount;
      if (days < 0) {
        overdueTotal += item.amount;
        overdueCount += 1;
      }
      if (days >= 0 && days <= 30) {
        next30Total += item.amount;
        next30Count += 1;
      }
      if (item.dueDate.startsWith(monthKey)) {
        thisMonthTotal += item.amount;
      }
    }

    return { overdueTotal, overdueCount, next30Total, next30Count, thisMonthTotal, totalPlanned };
  }, [upcomingExpenses, monthKey]);

  const filteredItems = useMemo(() => {
    const matched = upcomingExpenses.filter((item) => {
      const days = getDaysUntilDate(item.dueDate);
      switch (filter) {
        case 'overdue':
          return days < 0;
        case 'next30':
          return days >= 0 && days <= 30;
        case 'thisMonth':
          return item.dueDate.startsWith(monthKey);
        case 'recurring':
          return item.recurrence !== 'none';
        case 'all':
        default:
          return true;
      }
    });
    return [...matched].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [upcomingExpenses, filter, monthKey]);

  const projectedAfterMonthBills = monthlyRemaining - summary.thisMonthTotal;

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Overdue
            </span>
            <AlertCircle
              className={`h-4 w-4 ${summary.overdueCount > 0 ? 'text-rose-500' : 'text-slate-300 dark:text-slate-600'}`}
            />
          </div>
          <p
            className={`mt-2 text-xl font-bold tabular-nums sm:text-2xl ${
              summary.overdueCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatINR(summary.overdueTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.overdueCount} {summary.overdueCount === 1 ? 'bill' : 'bills'} past due
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Due in Next 30 Days
            </span>
            <CalendarClock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums sm:text-2xl dark:text-white">
            {formatINR(summary.next30Total)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.next30Count} upcoming {summary.next30Count === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              After Planned Bills
            </span>
            <CheckCircle2
              className={`h-4 w-4 ${projectedAfterMonthBills < 0 ? 'text-rose-500' : 'text-emerald-500'}`}
            />
          </div>
          <p
            className={`mt-2 text-xl font-bold tabular-nums sm:text-2xl ${
              projectedAfterMonthBills < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {projectedAfterMonthBills < 0
              ? `-${formatINR(Math.abs(projectedAfterMonthBills))}`
              : formatINR(projectedAfterMonthBills)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {formatINR(summary.thisMonthTotal, false)} due in {monthKey}
          </p>
        </div>
      </div>

      {/* Header + Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${upcomingExpenses.length})` },
              { id: 'overdue', label: `Overdue (${summary.overdueCount})` },
              { id: 'next30', label: `Next 30d (${summary.next30Count})` },
              { id: 'thisMonth', label: 'Selected Month' },
              { id: 'recurring', label: 'Recurring' },
            ] as { id: UpcomingFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === f.id
                  ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <Plus className="h-4 w-4" />
          Plan Upcoming Expense
        </button>
      </div>

      {/* Add / Edit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="animate-fade-slide-up space-y-3.5 rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm dark:border-indigo-500/30 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit Planned Expense' : 'Plan an Upcoming Expense'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close upcoming expense form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g., Car Insurance, Rent, Broadband, Annual Renewal"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                required
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                required
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Due Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                required
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Payment Mode
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {PAYMENT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Recurrence
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as Recurrence)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="none">One-time</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <input
            type="text"
            placeholder="Notes (optional — policy number, reminder details...)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500"
            >
              {editingId ? 'Save Changes' : 'Add to Plan'}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      <section className="rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <CalendarClock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
              {upcomingExpenses.length === 0
                ? 'No upcoming expenses planned'
                : 'No expenses match this filter'}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {upcomingExpenses.length === 0
                ? 'Plan upcoming bills, insurance renewals, subscriptions, or trips ahead of time and mark them paid in one click.'
                : 'Switch filter tabs to view other planned items.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredItems.map((item) => {
              const cat = categoryMap.get(item.categoryId) ?? {
                id: 'other',
                name: 'Other',
                color: '#64748b',
                icon: 'tag',
              };
              const days = getDaysUntilDate(item.dueDate);
              const badge = getDueBadge(days);
              const isDeleting = deletingId === item.id;

              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:hover:bg-slate-800/40"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${badge.cls}`}
                        >
                          {badge.text}
                        </span>
                        {item.recurrence !== 'none' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 capitalize dark:bg-indigo-500/15 dark:text-indigo-300">
                            <Repeat className="h-2.5 w-2.5" />
                            {item.recurrence}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {cat.name} · Due {formatShortDate(item.dueDate)} · {item.paymentMode}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 pl-12 sm:justify-end sm:pl-0">
                    <span className="text-sm font-bold text-slate-900 tabular-nums sm:text-base dark:text-white">
                      {formatINR(item.amount)}
                    </span>

                    {isDeleting ? (
                      <div className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 dark:border-rose-500/30 dark:bg-rose-500/10">
                        <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                          Delete?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteUpcoming(item.id);
                            setDeletingId(null);
                          }}
                          className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(null)}
                          className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-white dark:text-slate-300"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onMarkPaid(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                          title={
                            item.recurrence !== 'none'
                              ? `Log as paid expense and move due date to next ${item.recurrence === 'monthly' ? 'month' : 'year'}`
                              : 'Log as paid expense and remove from upcoming'
                          }
                        >
                          <Check className="h-3.5 w-3.5" />
                          Mark Paid
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                          aria-label={`Edit ${item.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(item.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                          aria-label={`Delete ${item.title}`}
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
    </div>
  );
}

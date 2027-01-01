import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Minus,
  Pencil,
  PiggyBank,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_COLOR_SWATCHES } from '../constants';
import type { GoalType, SavingsGoal } from '../types';
import {
  addMonthsToDateString,
  formatINR,
  formatShortDate,
  getDaysUntilDate,
  getMonthsUntilDate,
  toDateString,
} from '../utils/format';

interface GoalsViewProps {
  goals: SavingsGoal[];
  monthlyBudget: number;
  onAddGoal: (
    data: Omit<SavingsGoal, 'id' | 'contributions' | 'createdAt' | 'updatedAt'>
  ) => void;
  onUpdateGoal: (
    id: string,
    patch: Partial<Omit<SavingsGoal, 'id' | 'contributions' | 'createdAt' | 'updatedAt'>>
  ) => void;
  onDeleteGoal: (id: string) => void;
  onAddContribution: (goalId: string, amount: number, note?: string) => void;
}

const GOAL_COLORS = ['#c56324', '#10b981', '#0ea5e9', '#8b5cf6', '#eab308', '#ec4899'];

export function GoalsView({
  goals,
  monthlyBudget,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onAddContribution,
}: GoalsViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalType, setGoalType] = useState<GoalType>('savings');
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('50000');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [planningMode, setPlanningMode] = useState<'months' | 'date'>('months');
  const [durationMonths, setDurationMonths] = useState('6');
  const [targetDate, setTargetDate] = useState(() =>
    addMonthsToDateString(toDateString(new Date()), 6)
  );
  const [emergencyMonths, setEmergencyMonths] = useState('6');
  const [monthlyExpenseBasis, setMonthlyExpenseBasis] = useState(
    String(Math.max(1000, Math.round(monthlyBudget || 35000)))
  );
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Quick contribute / withdraw drawer
  const [activeContributeId, setActiveContributeId] = useState<string | null>(null);
  const [contributeMode, setContributeMode] = useState<'add' | 'withdraw'>('add');
  const [contributeAmount, setContributeAmount] = useState('');
  const [contributeNote, setContributeNote] = useState('');

  // Expanded contribution history & delete confirmation
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = (type: GoalType = 'savings') => {
    setEditingGoalId(null);
    setGoalType(type);
    setName('');
    const basis = Math.max(1000, Math.round(monthlyBudget || 35000));
    setMonthlyExpenseBasis(String(basis));
    setEmergencyMonths('6');
    setTargetAmount(type === 'emergency' ? String(basis * 6) : '50000');
    setCurrentAmount('0');
    setPlanningMode('months');
    setDurationMonths(type === 'emergency' ? '12' : '6');
    setTargetDate(addMonthsToDateString(toDateString(new Date()), type === 'emergency' ? 12 : 6));
    setColor(type === 'emergency' ? '#10b981' : CATEGORY_COLOR_SWATCHES[0]);
    setNotes('');
    setFormError('');
  };

  const openCreateForm = (type: GoalType) => {
    resetForm(type);
    setFormOpen(true);
  };

  const openEditForm = (goal: SavingsGoal) => {
    setEditingGoalId(goal.id);
    setGoalType(goal.type);
    setName(goal.name);
    setTargetAmount(String(goal.targetAmount));
    setCurrentAmount(String(goal.currentAmount));
    setPlanningMode('date');
    setTargetDate(goal.targetDate);
    setDurationMonths(String(Math.max(1, Math.round(getMonthsUntilDate(goal.targetDate)))));
    setEmergencyMonths(String(goal.emergencyMonths ?? 6));
    setMonthlyExpenseBasis(String(goal.monthlyExpenseBasis ?? Math.round(monthlyBudget || 35000)));
    setColor(goal.color);
    setNotes(goal.notes ?? '');
    setFormError('');
    setFormOpen(true);
  };

  // Live preview calculation inside form
  const preview = useMemo(() => {
    const tgt = Number(targetAmount) || 0;
    const cur = Math.max(0, Number(currentAmount) || 0);
    const remaining = Math.max(0, tgt - cur);

    const months =
      planningMode === 'months'
        ? Math.max(0.25, Number(durationMonths) || 0)
        : Math.max(0, getMonthsUntilDate(targetDate));

    const effectiveMonths = months > 0 ? months : 1;
    const perMonth = remaining > 0 ? remaining / effectiveMonths : 0;
    const perWeek = perMonth / 4.345;
    const computedDate =
      planningMode === 'months'
        ? addMonthsToDateString(toDateString(new Date()), Math.max(1, Math.round(Number(durationMonths) || 1)))
        : targetDate;

    return { remaining, months, perMonth, perWeek, computedDate };
  }, [targetAmount, currentAmount, planningMode, durationMonths, targetDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tgt = Number(targetAmount);
    const cur = Number(currentAmount || 0);
    if (!name.trim()) {
      setFormError('Please enter a name for this goal.');
      return;
    }
    if (!Number.isFinite(tgt) || tgt <= 0) {
      setFormError('Target amount must be greater than ₹0.');
      return;
    }
    if (!Number.isFinite(cur) || cur < 0) {
      setFormError('Starting saved amount cannot be negative.');
      return;
    }
    if (planningMode === 'months') {
      const m = Number(durationMonths);
      if (!Number.isFinite(m) || m <= 0) {
        setFormError('Duration must be at least 1 month.');
        return;
      }
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      setFormError('Please pick a valid target date.');
      return;
    }

    const finalTargetDate =
      planningMode === 'months'
        ? addMonthsToDateString(
            toDateString(new Date()),
            Math.max(1, Math.round(Number(durationMonths)))
          )
        : targetDate;

    const payload = {
      name: name.trim(),
      type: goalType,
      targetAmount: Math.round(tgt * 100) / 100,
      currentAmount: Math.round(cur * 100) / 100,
      targetDate: finalTargetDate,
      emergencyMonths:
        goalType === 'emergency' ? Math.max(1, Math.round(Number(emergencyMonths) || 6)) : undefined,
      monthlyExpenseBasis:
        goalType === 'emergency' ? Math.max(0, Number(monthlyExpenseBasis) || 0) : undefined,
      color,
      notes: notes.trim() || undefined,
    };

    if (editingGoalId) {
      onUpdateGoal(editingGoalId, payload);
    } else {
      onAddGoal(payload);
    }
    setFormOpen(false);
    resetForm();
  };

  const handleApplyEmergencyCalc = (monthsVal: string, basisVal: string) => {
    setEmergencyMonths(monthsVal);
    setMonthlyExpenseBasis(basisVal);
    const m = Number(monthsVal) || 0;
    const b = Number(basisVal) || 0;
    if (m > 0 && b > 0) {
      setTargetAmount(String(Math.round(m * b)));
    }
  };

  const handleContributeSubmit = (goalId: string) => {
    const num = Number(contributeAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    const signed = contributeMode === 'withdraw' ? -num : num;
    onAddContribution(goalId, Math.round(signed * 100) / 100, contributeNote.trim() || undefined);
    setActiveContributeId(null);
    setContributeAmount('');
    setContributeNote('');
  };

  // Summary metrics
  const summary = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
    const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
    const totalMonthlyRequired = goals.reduce((s, g) => {
      const rem = Math.max(0, g.targetAmount - g.currentAmount);
      if (rem <= 0) return s;
      const monthsLeft = Math.max(1, getMonthsUntilDate(g.targetDate));
      return s + rem / monthsLeft;
    }, 0);
    const emergencyGoals = goals.filter((g) => g.type === 'emergency');
    const emergencySaved = emergencyGoals.reduce((s, g) => s + g.currentAmount, 0);
    return { totalSaved, totalTarget, totalMonthlyRequired, emergencySaved, emergencyCount: emergencyGoals.length };
  }, [goals]);

  const savingsGoals = goals.filter((g) => g.type === 'savings');
  const emergencyGoals = goals.filter((g) => g.type === 'emergency');

  const renderGoalCard = (goal: SavingsGoal) => {
    const pct = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
    const clampedPct = Math.min(100, Math.max(0, pct));
    const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
    const isCompleted = remaining === 0;
    const daysLeft = getDaysUntilDate(goal.targetDate);
    const monthsLeft = Math.max(0, getMonthsUntilDate(goal.targetDate));
    const monthlyNeeded = isCompleted
      ? 0
      : monthsLeft >= 1
        ? remaining / monthsLeft
        : remaining;
    const weeklyNeeded = monthlyNeeded / 4.345;
    const isContributing = activeContributeId === goal.id;
    const isExpanded = expandedHistoryId === goal.id;
    const isDeleting = deletingId === goal.id;

    return (
      <div
        key={goal.id}
        className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className="mt-0.5 flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: goal.color }}
            >
              {goal.type === 'emergency' ? (
                <ShieldCheck className="h-4.5 w-4.5" />
              ) : (
                <PiggyBank className="h-4.5 w-4.5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
                  {goal.name}
                </h3>
                {isCompleted ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Goal reached
                  </span>
                ) : daysLeft < 0 ? (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                    Past target date
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Target: {formatShortDate(goal.targetDate)}
                {!isCompleted && daysLeft >= 0 && (
                  <>
                    {' '}
                    ·{' '}
                    {monthsLeft >= 1
                      ? `${monthsLeft.toFixed(1).replace(/\.0$/, '')} mo left`
                      : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}
                  </>
                )}
                {goal.type === 'emergency' && goal.emergencyMonths
                  ? ` · ${goal.emergencyMonths} mo cushion`
                  : ''}
              </p>
            </div>
          </div>

          {/* Edit / Delete */}
          {isDeleting ? (
            <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 dark:border-rose-500/30 dark:bg-rose-500/10">
              <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                Delete?
              </span>
              <button
                type="button"
                onClick={() => {
                  onDeleteGoal(goal.id);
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
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => openEditForm(goal)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                aria-label={`Edit ${goal.name}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeletingId(goal.id)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                aria-label={`Delete ${goal.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Amount & Progress */}
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
          <p className="text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
            {formatINR(goal.currentAmount)}{' '}
            <span className="text-xs font-medium text-slate-400">
              / {formatINR(goal.targetAmount)}
            </span>
          </p>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {pct.toFixed(1)}%
          </span>
        </div>

        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${clampedPct}%`,
              backgroundColor: isCompleted ? '#10b981' : goal.color,
            }}
          />
        </div>

        {/* Required monthly / weekly savings breakdown */}
        {!isCompleted && (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs tabular-nums dark:bg-slate-800/60">
            <div>
              <span className="block text-[10px] font-medium tracking-wide text-slate-400 uppercase">
                Save / month
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatINR(monthlyNeeded)}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-medium tracking-wide text-slate-400 uppercase">
                Save / week
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatINR(weeklyNeeded)}
              </span>
            </div>
          </div>
        )}

        {goal.notes && (
          <p className="mt-2.5 text-xs text-slate-500 italic dark:text-slate-400">{goal.notes}</p>
        )}

        {/* Quick Contribute / History Controls */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveContributeId(isContributing && contributeMode === 'add' ? null : goal.id);
                setContributeMode('add');
                setContributeAmount(
                  monthlyNeeded > 0 ? String(Math.round(monthlyNeeded)) : ''
                );
                setContributeNote('');
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Add savings
            </button>
            {goal.currentAmount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setActiveContributeId(
                    isContributing && contributeMode === 'withdraw' ? null : goal.id
                  );
                  setContributeMode('withdraw');
                  setContributeAmount('');
                  setContributeNote('');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Minus className="h-3.5 w-3.5" />
                Withdraw
              </button>
            )}
          </div>

          {goal.contributions.length > 0 && (
            <button
              type="button"
              onClick={() => setExpandedHistoryId(isExpanded ? null : goal.id)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              History ({goal.contributions.length})
              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {/* Inline Contribution Drawer */}
        {isContributing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleContributeSubmit(goal.id);
            }}
            className="mt-3 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-500/30 dark:bg-indigo-500/10"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  autoFocus
                  placeholder={contributeMode === 'add' ? 'Amount to add' : 'Amount to withdraw'}
                  value={contributeAmount}
                  onChange={(e) => setContributeAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-2.5 pl-6 text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  required
                />
              </div>
              <input
                type="text"
                placeholder="Note (optional)"
                value={contributeNote}
                onChange={(e) => setContributeNote(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveContributeId(null)}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500"
              >
                {contributeMode === 'add' ? 'Record deposit' : 'Record withdrawal'}
              </button>
            </div>
          </form>
        )}

        {/* Contribution History */}
        {isExpanded && goal.contributions.length > 0 && (
          <ul className="mt-3 max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 px-3 text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/40">
            {[...goal.contributions].reverse().map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {formatShortDate(c.date)}
                  </span>
                  {c.note && (
                    <span className="ml-2 truncate text-slate-400">· {c.note}</span>
                  )}
                </div>
                <span
                  className={`shrink-0 font-semibold tabular-nums ${
                    c.amount >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {c.amount >= 0 ? `+${formatINR(c.amount, false)}` : `-${formatINR(Math.abs(c.amount), false)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Total Saved
            </span>
            <PiggyBank className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums sm:text-2xl dark:text-white">
            {formatINR(summary.totalSaved)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            of {formatINR(summary.totalTarget)} combined target
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Monthly Plan Needed
            </span>
            <TrendingUp className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums sm:text-2xl dark:text-white">
            {formatINR(summary.totalMonthlyRequired)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            to hit all active goal dates on time
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Emergency Cushion
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-emerald-600 tabular-nums sm:text-2xl dark:text-emerald-400">
            {formatINR(summary.emergencySaved)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.emergencyCount === 0
              ? 'No emergency fund set yet'
              : `${summary.emergencyCount} active emergency ${summary.emergencyCount === 1 ? 'fund' : 'funds'}`}
          </p>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Set a target and timeline — Rubel automatically calculates required monthly & weekly savings.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openCreateForm('emergency')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
          >
            <ShieldCheck className="h-4 w-4" />
            New Emergency Fund
          </button>
          <button
            type="button"
            onClick={() => openCreateForm('savings')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Plus className="h-4 w-4" />
            New Savings Target
          </button>
        </div>
      </div>

      {/* Add / Edit Goal Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="animate-fade-slide-up space-y-4 rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm dark:border-indigo-500/30 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {editingGoalId
                ? 'Edit Goal'
                : goalType === 'emergency'
                  ? 'Create Emergency Fund Goal'
                  : 'Create Savings Target'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close goal form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {formError}
            </div>
          )}

          {/* Goal Type Toggle */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setGoalType('savings')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                goalType === 'savings'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Savings Target
            </button>
            <button
              type="button"
              onClick={() => {
                setGoalType('emergency');
                if (!editingGoalId) setColor('#10b981');
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                goalType === 'emergency'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Emergency Fund
            </button>
          </div>

          {/* Emergency Fund Calculator helper */}
          {goalType === 'emergency' && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 sm:grid-cols-2 dark:border-emerald-500/20 dark:bg-emerald-500/5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-emerald-900 dark:text-emerald-200">
                  Essential monthly expenses (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={monthlyExpenseBasis}
                  onChange={(e) => handleApplyEmergencyCalc(emergencyMonths, e.target.value)}
                  className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none dark:border-emerald-500/30 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-emerald-900 dark:text-emerald-200">
                  Months to cover
                </label>
                <div className="flex gap-1.5">
                  {['3', '6', '9', '12'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleApplyEmergencyCalc(m, monthlyExpenseBasis)}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                        emergencyMonths === m
                          ? 'bg-emerald-600 text-white'
                          : 'border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Goal Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder={
                  goalType === 'emergency'
                    ? 'e.g., 6-Month Emergency Fund'
                    : 'e.g., New Phone, Goa Trip, Laptop'
                }
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError('');
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Target Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Already Saved (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {planningMode === 'months' ? 'Duration (months)' : 'Target Date'}
                </label>
                <button
                  type="button"
                  onClick={() => setPlanningMode((m) => (m === 'months' ? 'date' : 'months'))}
                  className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Use {planningMode === 'months' ? 'date' : 'months'}
                </button>
              </div>
              {planningMode === 'months' ? (
                <input
                  type="number"
                  min="1"
                  max="240"
                  step="1"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                />
              ) : (
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                />
              )}
            </div>
          </div>

          {/* Live Calculated Savings Preview */}
          <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-100">
            {preview.remaining <= 0 ? (
              <span>You&rsquo;ve already reached this target!</span>
            ) : (
              <span>
                To save <strong className="tabular-nums">{formatINR(preview.remaining)}</strong> by{' '}
                <strong>{formatShortDate(preview.computedDate)}</strong>, set aside{' '}
                <strong className="tabular-nums">{formatINR(preview.perMonth)} / month</strong>{' '}
                <span className="text-indigo-700/80 tabular-nums dark:text-indigo-200/80">
                  (≈ {formatINR(preview.perWeek)} / week)
                </span>
                .
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {GOAL_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    color === c
                      ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Goal color ${c}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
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
                {editingGoalId ? 'Save Changes' : 'Create Goal'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Goals Lists */}
      {goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 bg-white px-4 py-14 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <PiggyBank className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            No savings goals yet
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            For example, set a target to save ₹50,000 in 6 months — Rubel calculates the exact monthly amount and tracks your progress.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {savingsGoals.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                <PiggyBank className="h-4 w-4 text-indigo-500" />
                Savings Targets ({savingsGoals.length})
              </h2>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {savingsGoals.map(renderGoalCard)}
              </div>
            </section>
          )}

          {emergencyGoals.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Emergency Fund Goals ({emergencyGoals.length})
              </h2>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {emergencyGoals.map(renderGoalCard)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

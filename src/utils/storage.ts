import {
  DEFAULT_CATEGORIES,
  DEFAULT_MONTHLY_BUDGET,
  DEFAULT_WEEKLY_BUDGET,
  LEGACY_STORAGE_KEYS,
  PAYMENT_MODES,
  SCHEMA_VERSION,
  STORAGE_KEY,
} from '../constants';
import type {
  AppState,
  Category,
  Expense,
  GoalContribution,
  GoalType,
  PaymentMode,
  Recurrence,
  SavingsGoal,
  ThemeMode,
  UpcomingExpense,
} from '../types';

export function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function createEmptyState(theme?: ThemeMode): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    expenses: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    budgets: {},
    defaultBudget: DEFAULT_MONTHLY_BUDGET,
    weeklyBudgets: {},
    defaultWeeklyBudget: DEFAULT_WEEKLY_BUDGET,
    categoryBudgets: {},
    defaultCategoryBudgets: {},
    goals: [],
    upcomingExpenses: [],
    theme: theme ?? getInitialTheme(),
  };
}

function isValidPaymentMode(mode: unknown): mode is PaymentMode {
  return typeof mode === 'string' && PAYMENT_MODES.includes(mode as PaymentMode);
}

function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isValidHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value);
}

function normalizeCategory(raw: unknown): Category | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  return {
    id: obj.id.trim(),
    name: obj.name.trim(),
    color: isValidHex(obj.color) ? obj.color : '#64748b',
    icon: typeof obj.icon === 'string' && obj.icon.trim() ? obj.icon.trim() : 'tag',
    isDefault: Boolean(obj.isDefault),
  };
}

function normalizeExpense(raw: unknown, validCategoryIds: Set<string>): Expense | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const amount = Number(obj.amount);
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (!isValidDateString(obj.date)) return null;

  const rawCategoryId = typeof obj.categoryId === 'string' ? obj.categoryId : 'other';
  const categoryId = validCategoryIds.has(rawCategoryId) ? rawCategoryId : 'other';
  const paymentMode: PaymentMode = isValidPaymentMode(obj.paymentMode) ? obj.paymentMode : 'UPI';
  const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : undefined;
  const now = new Date().toISOString();

  return {
    id: obj.id,
    title,
    amount: Math.round(amount * 100) / 100,
    categoryId,
    date: obj.date,
    paymentMode,
    notes: typeof obj.notes === 'string' && obj.notes.trim() ? obj.notes.trim() : undefined,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
  };
}

function normalizeMonthlyNumberMap(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const num = Number(v);
      if (/^\d{4}-\d{2}$/.test(k) && Number.isFinite(num) && num >= 0) {
        out[k] = Math.round(num * 100) / 100;
      }
    }
  }
  return out;
}

function normalizeCategoryBudgetMap(
  raw: unknown,
  validCategoryIds: Set<string>
): Record<string, number> {
  const out: Record<string, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [catId, v] of Object.entries(raw as Record<string, unknown>)) {
      const num = Number(v);
      if (validCategoryIds.has(catId) && Number.isFinite(num) && num >= 0) {
        out[catId] = Math.round(num * 100) / 100;
      }
    }
  }
  return out;
}

function normalizeContribution(raw: unknown): GoalContribution | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const amount = Number(obj.amount);
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (!Number.isFinite(amount) || amount === 0) return null;
  if (!isValidDateString(obj.date)) return null;
  return {
    id: obj.id,
    amount: Math.round(amount * 100) / 100,
    date: obj.date,
    note: typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : undefined,
  };
}

function normalizeGoal(raw: unknown): SavingsGoal | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const targetAmount = Number(obj.targetAmount);
  const currentAmount = Number(obj.currentAmount ?? 0);
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) return null;
  if (!isValidDateString(obj.targetDate)) return null;

  const type: GoalType = obj.type === 'emergency' ? 'emergency' : 'savings';
  const emergencyMonths = Number(obj.emergencyMonths);
  const monthlyExpenseBasis = Number(obj.monthlyExpenseBasis);
  const now = new Date().toISOString();

  const contributions: GoalContribution[] = [];
  if (Array.isArray(obj.contributions)) {
    for (const item of obj.contributions) {
      const c = normalizeContribution(item);
      if (c) contributions.push(c);
    }
  }

  return {
    id: obj.id,
    name: obj.name.trim(),
    type,
    targetAmount: Math.round(targetAmount * 100) / 100,
    currentAmount: Math.max(0, Math.round((Number.isFinite(currentAmount) ? currentAmount : 0) * 100) / 100),
    targetDate: obj.targetDate,
    emergencyMonths:
      type === 'emergency' && Number.isFinite(emergencyMonths) && emergencyMonths > 0
        ? Math.round(emergencyMonths)
        : undefined,
    monthlyExpenseBasis:
      type === 'emergency' && Number.isFinite(monthlyExpenseBasis) && monthlyExpenseBasis > 0
        ? Math.round(monthlyExpenseBasis * 100) / 100
        : undefined,
    color: isValidHex(obj.color) ? obj.color : type === 'emergency' ? '#10b981' : '#c56324',
    notes: typeof obj.notes === 'string' && obj.notes.trim() ? obj.notes.trim() : undefined,
    contributions,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
  };
}

function normalizeUpcomingExpense(
  raw: unknown,
  validCategoryIds: Set<string>
): UpcomingExpense | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const amount = Number(obj.amount);
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (!isValidDateString(obj.dueDate)) return null;

  const rawCategoryId = typeof obj.categoryId === 'string' ? obj.categoryId : 'other';
  const categoryId = validCategoryIds.has(rawCategoryId) ? rawCategoryId : 'other';
  const paymentMode: PaymentMode = isValidPaymentMode(obj.paymentMode) ? obj.paymentMode : 'UPI';
  const recurrence: Recurrence =
    obj.recurrence === 'monthly' || obj.recurrence === 'yearly' ? obj.recurrence : 'none';
  const now = new Date().toISOString();

  return {
    id: obj.id,
    title: obj.title.trim(),
    amount: Math.round(amount * 100) / 100,
    categoryId,
    dueDate: obj.dueDate,
    paymentMode,
    recurrence,
    notes: typeof obj.notes === 'string' && obj.notes.trim() ? obj.notes.trim() : undefined,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
  };
}

/**
 * Safely migrates and validates any parsed object (v1 or v2) into the current AppState schema.
 */
export function migrateAndNormalizeState(raw: unknown, fallbackTheme?: ThemeMode): AppState {
  if (!raw || typeof raw !== 'object') {
    return createEmptyState(fallbackTheme);
  }
  const obj = raw as Record<string, unknown>;

  const categoryMap = new Map<string, Category>();
  for (const def of DEFAULT_CATEGORIES) {
    categoryMap.set(def.id, { ...def });
  }
  if (Array.isArray(obj.categories)) {
    for (const item of obj.categories) {
      const cat = normalizeCategory(item);
      if (cat && !categoryMap.has(cat.id)) {
        categoryMap.set(cat.id, { ...cat, isDefault: false });
      }
    }
  }
  const categories = Array.from(categoryMap.values());
  const validCategoryIds = new Set(categories.map((c) => c.id));

  const expenses: Expense[] = [];
  if (Array.isArray(obj.expenses)) {
    for (const item of obj.expenses) {
      const exp = normalizeExpense(item, validCategoryIds);
      if (exp) expenses.push(exp);
    }
  }

  const budgets = normalizeMonthlyNumberMap(obj.budgets);
  const weeklyBudgets = normalizeMonthlyNumberMap(obj.weeklyBudgets);

  const rawDefaultBudget = Number(obj.defaultBudget);
  const defaultBudget =
    Number.isFinite(rawDefaultBudget) && rawDefaultBudget >= 0
      ? Math.round(rawDefaultBudget * 100) / 100
      : DEFAULT_MONTHLY_BUDGET;

  const rawDefaultWeeklyBudget = Number(obj.defaultWeeklyBudget);
  const defaultWeeklyBudget =
    Number.isFinite(rawDefaultWeeklyBudget) && rawDefaultWeeklyBudget >= 0
      ? Math.round(rawDefaultWeeklyBudget * 100) / 100
      : DEFAULT_WEEKLY_BUDGET;

  const defaultCategoryBudgets = normalizeCategoryBudgetMap(
    obj.defaultCategoryBudgets,
    validCategoryIds
  );

  const categoryBudgets: Record<string, Record<string, number>> = {};
  if (obj.categoryBudgets && typeof obj.categoryBudgets === 'object') {
    for (const [monthKey, mapVal] of Object.entries(obj.categoryBudgets as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}$/.test(monthKey)) {
        const normalized = normalizeCategoryBudgetMap(mapVal, validCategoryIds);
        if (Object.keys(normalized).length > 0) {
          categoryBudgets[monthKey] = normalized;
        }
      }
    }
  }

  const goals: SavingsGoal[] = [];
  if (Array.isArray(obj.goals)) {
    for (const item of obj.goals) {
      const goal = normalizeGoal(item);
      if (goal) goals.push(goal);
    }
  }

  const upcomingExpenses: UpcomingExpense[] = [];
  if (Array.isArray(obj.upcomingExpenses)) {
    for (const item of obj.upcomingExpenses) {
      const upcoming = normalizeUpcomingExpense(item, validCategoryIds);
      if (upcoming) upcomingExpenses.push(upcoming);
    }
  }

  const theme: ThemeMode =
    obj.theme === 'dark' || obj.theme === 'light'
      ? obj.theme
      : fallbackTheme ?? getInitialTheme();

  return {
    schemaVersion: SCHEMA_VERSION,
    expenses,
    categories,
    budgets,
    defaultBudget,
    weeklyBudgets,
    defaultWeeklyBudget,
    categoryBudgets,
    defaultCategoryBudgets,
    goals,
    upcomingExpenses,
    theme,
  };
}

export function loadAppState(): AppState {
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        raw = window.localStorage.getItem(legacyKey);
        if (raw) break;
      }
    }
    if (!raw) return createEmptyState();
    const parsed: unknown = JSON.parse(raw);
    return migrateAndNormalizeState(parsed);
  } catch (err) {
    console.warn('Failed to load saved state from localStorage:', err);
    return createEmptyState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    const payload: AppState = {
      ...state,
      schemaVersion: SCHEMA_VERSION,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error('Failed to persist state to localStorage:', err);
  }
}

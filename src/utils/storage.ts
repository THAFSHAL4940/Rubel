import {
  DEFAULT_CATEGORIES,
  DEFAULT_MONTHLY_BUDGET,
  LEGACY_STORAGE_KEY,
  PAYMENT_MODES,
  SCHEMA_VERSION,
  STORAGE_KEY,
} from '../constants';
import type { AppState, Category, Expense, PaymentMode, ThemeMode } from '../types';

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
    theme: theme ?? getInitialTheme(),
  };
}

function isValidPaymentMode(mode: unknown): mode is PaymentMode {
  return typeof mode === 'string' && PAYMENT_MODES.includes(mode as PaymentMode);
}

function normalizeCategory(raw: unknown): Category | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  return {
    id: obj.id.trim(),
    name: obj.name.trim(),
    color: typeof obj.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.color) ? obj.color : '#64748b',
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
  if (typeof obj.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(obj.date)) return null;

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

/**
 * Safely migrates and validates any parsed object into the current AppState schema.
 */
export function migrateAndNormalizeState(raw: unknown, fallbackTheme?: ThemeMode): AppState {
  if (!raw || typeof raw !== 'object') {
    return createEmptyState(fallbackTheme);
  }
  const obj = raw as Record<string, unknown>;

  // Always ensure all default categories exist while preserving custom ones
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

  const budgets: Record<string, number> = {};
  if (obj.budgets && typeof obj.budgets === 'object') {
    for (const [k, v] of Object.entries(obj.budgets as Record<string, unknown>)) {
      const num = Number(v);
      if (/^\d{4}-\d{2}$/.test(k) && Number.isFinite(num) && num >= 0) {
        budgets[k] = Math.round(num * 100) / 100;
      }
    }
  }

  const rawDefaultBudget = Number(obj.defaultBudget);
  const defaultBudget =
    Number.isFinite(rawDefaultBudget) && rawDefaultBudget >= 0
      ? Math.round(rawDefaultBudget * 100) / 100
      : DEFAULT_MONTHLY_BUDGET;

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
    theme,
  };
}

export function loadAppState(): AppState {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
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

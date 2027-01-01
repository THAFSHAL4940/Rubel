export type PaymentMode = 'UPI' | 'Card' | 'Cash' | 'Net Banking';

export type SortOption = 'newest' | 'oldest' | 'highest' | 'lowest';

export type ThemeMode = 'light' | 'dark';

export type MonthKey = string; // Format: YYYY-MM

export type TabId = 'overview' | 'budgets' | 'goals' | 'upcoming';

export type GoalType = 'savings' | 'emergency';

export type Recurrence = 'none' | 'monthly' | 'yearly';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault?: boolean;
}

export interface Expense {
  id: string;
  title?: string;
  amount: number;
  categoryId: string;
  date: string; // Format: YYYY-MM-DD
  paymentMode: PaymentMode;
  notes?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface GoalContribution {
  id: string;
  amount: number; // positive deposit, negative withdrawal
  date: string; // Format: YYYY-MM-DD
  note?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  type: GoalType;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // Format: YYYY-MM-DD
  emergencyMonths?: number;
  monthlyExpenseBasis?: number;
  color: string;
  notes?: string;
  contributions: GoalContribution[];
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface UpcomingExpense {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  dueDate: string; // Format: YYYY-MM-DD
  paymentMode: PaymentMode;
  recurrence: Recurrence;
  notes?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface AppState {
  schemaVersion: number;
  expenses: Expense[];
  categories: Category[];
  budgets: Record<MonthKey, number>;
  defaultBudget: number;
  weeklyBudgets: Record<MonthKey, number>;
  defaultWeeklyBudget: number;
  categoryBudgets: Record<MonthKey, Record<string, number>>;
  defaultCategoryBudgets: Record<string, number>;
  goals: SavingsGoal[];
  upcomingExpenses: UpcomingExpense[];
  theme: ThemeMode;
}

export interface FilterState {
  search: string;
  categoryId: string; // 'all' or category id
  paymentMode: string; // 'all' or PaymentMode
  sort: SortOption;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

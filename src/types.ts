export type PaymentMode = 'UPI' | 'Card' | 'Cash' | 'Net Banking';

export type SortOption = 'newest' | 'oldest' | 'highest' | 'lowest';

export type ThemeMode = 'light' | 'dark';

export type MonthKey = string; // Format: YYYY-MM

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

export interface AppState {
  schemaVersion: number;
  expenses: Expense[];
  categories: Category[];
  budgets: Record<MonthKey, number>;
  defaultBudget: number;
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

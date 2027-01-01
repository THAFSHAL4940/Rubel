import type { Category, PaymentMode } from './types';

export const STORAGE_KEY = 'rubel_state_v1';
export const LEGACY_STORAGE_KEYS = ['elrub_state_v1', 'rupeeledger_state_v1'];
export const SCHEMA_VERSION = 2;
export const DEFAULT_MONTHLY_BUDGET = 50000;
export const DEFAULT_WEEKLY_BUDGET = 12500;

export const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Card', 'Cash', 'Net Banking'];

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'food-dining',
    name: 'Food & Dining',
    color: '#f97316',
    icon: 'utensils',
    isDefault: true,
  },
  {
    id: 'transport-fuel',
    name: 'Transport & Fuel',
    color: '#3b82f6',
    icon: 'car',
    isDefault: true,
  },
  {
    id: 'bills-utilities',
    name: 'Bills & Utilities',
    color: '#eab308',
    icon: 'zap',
    isDefault: true,
  },
  {
    id: 'shopping',
    name: 'Shopping',
    color: '#ec4899',
    icon: 'shopping-bag',
    isDefault: true,
  },
  {
    id: 'subscriptions',
    name: 'Subscriptions',
    color: '#8b5cf6',
    icon: 'repeat',
    isDefault: true,
  },
  {
    id: 'health',
    name: 'Health',
    color: '#10b981',
    icon: 'heart-pulse',
    isDefault: true,
  },
  {
    id: 'investments',
    name: 'Investments',
    color: '#06b6d4',
    icon: 'trending-up',
    isDefault: true,
  },
  {
    id: 'other',
    name: 'Other',
    color: '#64748b',
    icon: 'tag',
    isDefault: true,
  },
];

export const CATEGORY_COLOR_SWATCHES = [
  '#f97316',
  '#ef4444',
  '#ec4899',
  '#a855f7',
  '#8b5cf6',
  '#6366f1',
  '#3b82f6',
  '#0ea5e9',
  '#06b6d4',
  '#14b8a6',
  '#10b981',
  '#84cc16',
  '#eab308',
  '#78716c',
  '#64748b',
];

export const CATEGORY_ICON_OPTIONS = [
  'utensils',
  'car',
  'zap',
  'shopping-bag',
  'repeat',
  'heart-pulse',
  'trending-up',
  'tag',
  'home',
  'graduation-cap',
  'plane',
  'coffee',
  'gift',
  'gamepad-2',
  'music',
  'book-open',
  'briefcase',
  'dog',
  'dumbbell',
  'smartphone',
  'wifi',
  'wallet',
  'landmark',
  'shirt',
];

export const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const MONTH_NAMES_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

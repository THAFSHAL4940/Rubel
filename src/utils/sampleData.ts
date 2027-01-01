import type { Expense, MonthKey, PaymentMode, SavingsGoal, UpcomingExpense } from '../types';
import {
  addMonthsToDateString,
  generateId,
  getDaysInMonth,
  parseMonthKey,
  shiftMonthKey,
  toDateString,
} from './format';

interface SampleTemplate {
  title: string;
  amount: number;
  categoryId: string;
  paymentMode: PaymentMode;
  notes?: string;
  dayFraction: number; // 0..1 of month or specific preferred day
}

const CURRENT_MONTH_TEMPLATES: SampleTemplate[] = [
  {
    title: 'House Rent',
    amount: 18500,
    categoryId: 'bills-utilities',
    paymentMode: 'Net Banking',
    notes: 'Monthly apartment rent via NEFT',
    dayFraction: 0.03,
  },
  {
    title: 'Nifty 50 Index SIP',
    amount: 8000,
    categoryId: 'investments',
    paymentMode: 'Net Banking',
    notes: 'Automated monthly mutual fund SIP',
    dayFraction: 0.06,
  },
  {
    title: 'BigBasket Groceries',
    amount: 3420,
    categoryId: 'food-dining',
    paymentMode: 'UPI',
    notes: 'Monthly staples, veggies & dairy',
    dayFraction: 0.1,
  },
  {
    title: 'Electricity Bill (BESCOM)',
    amount: 1840,
    categoryId: 'bills-utilities',
    paymentMode: 'UPI',
    dayFraction: 0.14,
  },
  {
    title: 'Petrol Refill',
    amount: 2100,
    categoryId: 'transport-fuel',
    paymentMode: 'Card',
    notes: 'IndianOil tank top-up',
    dayFraction: 0.18,
  },
  {
    title: 'Broadband & Mobile Recharge',
    amount: 1299,
    categoryId: 'bills-utilities',
    paymentMode: 'UPI',
    notes: 'Fiber 100Mbps + Airtel prepaid',
    dayFraction: 0.22,
  },
  {
    title: 'Netflix & Spotify Duo',
    amount: 828,
    categoryId: 'subscriptions',
    paymentMode: 'Card',
    notes: 'Auto-renewed monthly plans',
    dayFraction: 0.26,
  },
  {
    title: 'Swiggy Dinner',
    amount: 685,
    categoryId: 'food-dining',
    paymentMode: 'UPI',
    notes: 'Weekend biryani order',
    dayFraction: 0.32,
  },
  {
    title: 'Health Checkup & Pharmacy',
    amount: 1650,
    categoryId: 'health',
    paymentMode: 'Card',
    notes: 'Apollo pharmacy vitamins & blood test',
    dayFraction: 0.38,
  },
  {
    title: 'Myntra Sneakers',
    amount: 3299,
    categoryId: 'shopping',
    paymentMode: 'Card',
    notes: 'Running shoes on sale',
    dayFraction: 0.45,
  },
  {
    title: 'Metro Card Top-up',
    amount: 500,
    categoryId: 'transport-fuel',
    paymentMode: 'UPI',
    dayFraction: 0.52,
  },
  {
    title: 'Coffee with Team',
    amount: 460,
    categoryId: 'food-dining',
    paymentMode: 'Cash',
    notes: 'Third Wave Coffee',
    dayFraction: 0.6,
  },
  {
    title: 'Cloud Storage & Productivity',
    amount: 399,
    categoryId: 'subscriptions',
    paymentMode: 'Card',
    dayFraction: 0.68,
  },
  {
    title: 'Uber Airport Drop',
    amount: 920,
    categoryId: 'transport-fuel',
    paymentMode: 'UPI',
    dayFraction: 0.74,
  },
  {
    title: 'Household Essentials & Gift',
    amount: 1450,
    categoryId: 'other',
    paymentMode: 'Cash',
    notes: 'Birthday gift & home supplies',
    dayFraction: 0.85,
  },
];

const PREV_MONTH_TEMPLATES: SampleTemplate[] = [
  {
    title: 'House Rent',
    amount: 18500,
    categoryId: 'bills-utilities',
    paymentMode: 'Net Banking',
    dayFraction: 0.03,
  },
  {
    title: 'Nifty 50 Index SIP',
    amount: 8000,
    categoryId: 'investments',
    paymentMode: 'Net Banking',
    dayFraction: 0.06,
  },
  {
    title: 'Monthly Groceries',
    amount: 4180,
    categoryId: 'food-dining',
    paymentMode: 'UPI',
    dayFraction: 0.16,
  },
  {
    title: 'Electricity & Gas Cylinder',
    amount: 2450,
    categoryId: 'bills-utilities',
    paymentMode: 'UPI',
    dayFraction: 0.28,
  },
  {
    title: 'Fuel & Car Wash',
    amount: 2700,
    categoryId: 'transport-fuel',
    paymentMode: 'Card',
    dayFraction: 0.4,
  },
  {
    title: 'Streaming Subscriptions',
    amount: 828,
    categoryId: 'subscriptions',
    paymentMode: 'Card',
    dayFraction: 0.5,
  },
  {
    title: 'Dental Cleaning',
    amount: 1500,
    categoryId: 'health',
    paymentMode: 'UPI',
    dayFraction: 0.64,
  },
  {
    title: 'Weekend Family Dinner',
    amount: 2890,
    categoryId: 'food-dining',
    paymentMode: 'Card',
    dayFraction: 0.76,
  },
  {
    title: 'Amazon Electronics Cable',
    amount: 1199,
    categoryId: 'shopping',
    paymentMode: 'Card',
    dayFraction: 0.88,
  },
];

function buildExpensesForMonth(
  monthKey: MonthKey,
  templates: SampleTemplate[],
  capAtDay?: number
): Expense[] {
  const { year, month } = parseMonthKey(monthKey);
  const totalDays = getDaysInMonth(monthKey);
  const maxDay = capAtDay ? Math.min(totalDays, Math.max(1, capAtDay)) : totalDays;
  const nowIso = new Date().toISOString();

  return templates.map((tpl, idx) => {
    const rawDay = Math.max(1, Math.min(maxDay, Math.round(tpl.dayFraction * maxDay)));
    const date = `${year}-${String(month).padStart(2, '0')}-${String(rawDay).padStart(2, '0')}`;
    const createdAt = new Date(Date.now() - (templates.length - idx) * 60000).toISOString();
    return {
      id: generateId('exp'),
      title: tpl.title,
      amount: tpl.amount,
      categoryId: tpl.categoryId,
      date,
      paymentMode: tpl.paymentMode,
      notes: tpl.notes,
      createdAt: createdAt || nowIso,
      updatedAt: nowIso,
    };
  });
}

export function generateSampleData(activeMonthKey: MonthKey): {
  expenses: Expense[];
  budgets: Record<MonthKey, number>;
  weeklyBudgets: Record<MonthKey, number>;
  defaultCategoryBudgets: Record<string, number>;
  goals: SavingsGoal[];
  upcomingExpenses: UpcomingExpense[];
} {
  const prevMonthKey = shiftMonthKey(activeMonthKey, -1);

  const currentExpenses = buildExpensesForMonth(activeMonthKey, CURRENT_MONTH_TEMPLATES);
  const prevExpenses = buildExpensesForMonth(prevMonthKey, PREV_MONTH_TEMPLATES);

  const todayStr = toDateString(new Date());
  const nowIso = new Date().toISOString();

  const shiftDays = (days: number): string => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return toDateString(d);
  };

  const goals: SavingsGoal[] = [
    {
      id: generateId('goal'),
      name: 'New Laptop & Desk Setup',
      type: 'savings',
      targetAmount: 50000,
      currentAmount: 18500,
      targetDate: addMonthsToDateString(todayStr, 6),
      color: '#c56324',
      notes: 'Saving steadily over 6 months',
      contributions: [
        {
          id: generateId('cnt'),
          amount: 10000,
          date: addMonthsToDateString(todayStr, -1),
          note: 'Initial transfer',
        },
        {
          id: generateId('cnt'),
          amount: 8500,
          date: todayStr,
          note: 'Monthly allocation',
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId('goal'),
      name: '6-Month Emergency Fund',
      type: 'emergency',
      targetAmount: 210000,
      currentAmount: 95000,
      targetDate: addMonthsToDateString(todayStr, 12),
      emergencyMonths: 6,
      monthlyExpenseBasis: 35000,
      color: '#10b981',
      notes: 'Kept in liquid savings / FD for peace of mind',
      contributions: [
        {
          id: generateId('cnt'),
          amount: 95000,
          date: addMonthsToDateString(todayStr, -1),
          note: 'Existing emergency cushion',
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const upcomingExpenses: UpcomingExpense[] = [
    {
      id: generateId('upc'),
      title: 'Credit Card Bill Payment',
      amount: 6450,
      categoryId: 'bills-utilities',
      dueDate: shiftDays(4),
      paymentMode: 'Net Banking',
      recurrence: 'monthly',
      notes: 'Auto-debit check before due date',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId('upc'),
      title: 'Annual Health Insurance Renewal',
      amount: 14500,
      categoryId: 'health',
      dueDate: shiftDays(18),
      paymentMode: 'Card',
      recurrence: 'yearly',
      notes: 'Family floater policy renewal',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId('upc'),
      title: 'Fiber Broadband Bill',
      amount: 999,
      categoryId: 'bills-utilities',
      dueDate: shiftDays(9),
      paymentMode: 'UPI',
      recurrence: 'monthly',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId('upc'),
      title: 'Weekend Trip Booking',
      amount: 7500,
      categoryId: 'other',
      dueDate: shiftDays(26),
      paymentMode: 'Card',
      recurrence: 'none',
      notes: 'Train tickets & homestay advance',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  return {
    expenses: [...currentExpenses, ...prevExpenses],
    budgets: {
      [activeMonthKey]: 55000,
      [prevMonthKey]: 50000,
    },
    weeklyBudgets: {
      [activeMonthKey]: 13750,
      [prevMonthKey]: 12500,
    },
    defaultCategoryBudgets: {
      'food-dining': 8000,
      'transport-fuel': 5000,
      'bills-utilities': 22000,
      shopping: 5000,
      subscriptions: 2000,
      health: 3000,
      investments: 10000,
    },
    goals,
    upcomingExpenses,
  };
}

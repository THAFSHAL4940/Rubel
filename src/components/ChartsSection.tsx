import { BarChart3, Filter, PieChart as PieChartIcon } from 'lucide-react';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Category, Expense, MonthKey, ThemeMode } from '../types';
import {
  formatCompactINR,
  formatINR,
  formatMonthLabel,
  getDaysInMonth,
  parseMonthKey,
} from '../utils/format';

interface ChartsSectionProps {
  expenses: Expense[];
  categories: Category[];
  monthKey: MonthKey;
  theme: ThemeMode;
  isFiltered: boolean;
}

interface CategoryDatum {
  id: string;
  name: string;
  value: number;
  color: string;
  count: number;
  percent: number;
}

interface DailyDatum {
  day: number;
  label: string;
  dateLabel: string;
  total: number;
  count: number;
}

export function ChartsSection({
  expenses,
  categories,
  monthKey,
  theme,
  isFiltered,
}: ChartsSectionProps) {
  const isDark = theme === 'dark';

  const { categoryData, totalAmount } = useMemo(() => {
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const totals = new Map<string, { value: number; count: number }>();
    let sum = 0;

    for (const exp of expenses) {
      sum += exp.amount;
      const existing = totals.get(exp.categoryId) ?? { value: 0, count: 0 };
      totals.set(exp.categoryId, {
        value: existing.value + exp.amount,
        count: existing.count + 1,
      });
    }

    const rows: CategoryDatum[] = Array.from(totals.entries())
      .map(([id, info]) => {
        const cat = catMap.get(id);
        return {
          id,
          name: cat?.name ?? 'Other',
          value: Math.round(info.value * 100) / 100,
          color: cat?.color ?? '#64748b',
          count: info.count,
          percent: sum > 0 ? (info.value / sum) * 100 : 0,
        };
      })
      .sort((a, b) => b.value - a.value);

    return { categoryData: rows, totalAmount: sum };
  }, [expenses, categories]);

  const dailyData = useMemo<DailyDatum[]>(() => {
    const totalDays = getDaysInMonth(monthKey);
    const { year } = parseMonthKey(monthKey);
    const monthShort = formatMonthLabel(monthKey, 'short').split(' ')[0];

    const buckets = new Map<number, { total: number; count: number }>();
    for (const exp of expenses) {
      const dayNum = Number(exp.date.split('-')[2]);
      if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > totalDays) continue;
      const prev = buckets.get(dayNum) ?? { total: 0, count: 0 };
      buckets.set(dayNum, {
        total: prev.total + exp.amount,
        count: prev.count + 1,
      });
    }

    return Array.from({ length: totalDays }, (_, idx) => {
      const day = idx + 1;
      const bucket = buckets.get(day);
      return {
        day,
        label: String(day),
        dateLabel: `${String(day).padStart(2, '0')} ${monthShort} ${year}`,
        total: bucket ? Math.round(bucket.total * 100) / 100 : 0,
        count: bucket?.count ?? 0,
      };
    });
  }, [expenses, monthKey]);

  const peakDay = useMemo(() => {
    return dailyData.reduce<DailyDatum | null>(
      (best, cur) => (cur.total > (best?.total ?? 0) ? cur : best),
      null
    );
  }, [dailyData]);

  const gridStroke = isDark ? '#2e2c29' : '#e2dcd0';
  const tickColor = isDark ? '#979188' : '#7f7a74';
  const barColor = isDark ? '#db7c3c' : '#c56324';

  return (
    <section aria-label="Spending analytics" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Donut Chart: Category Breakdown */}
      <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PieChartIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              By Category
            </h2>
          </div>
          {isFiltered && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Filter className="h-3 w-3" />
              Filtered
            </span>
          )}
        </div>

        {categoryData.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <PieChartIcon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
              No category data yet
            </p>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
              {isFiltered
                ? 'Try clearing your active filters.'
                : 'Add an expense to see the breakdown.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col">
            <div className="relative h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="86%"
                    paddingAngle={categoryData.length > 1 ? 2 : 0}
                    stroke={isDark ? '#21201d' : '#ffffff'}
                    strokeWidth={2}
                  >
                    {categoryData.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as CategoryDatum;
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: d.color }}
                            />
                            {d.name}
                          </div>
                          <div className="mt-1 font-medium text-slate-700 tabular-nums dark:text-slate-200">
                            {formatINR(d.value)} ({d.percent.toFixed(1)}%)
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {d.count} {d.count === 1 ? 'transaction' : 'transactions'}
                          </div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center label */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] font-medium text-slate-400 uppercase dark:text-slate-500">
                  Total
                </span>
                <span className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatCompactINR(totalAmount)}
                </span>
              </div>
            </div>

            {/* Clean category legend */}
            <ul className="mt-3 max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {categoryData.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 tabular-nums">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatINR(item.value, false)}
                    </span>
                    <span className="w-10 text-right text-slate-400 dark:text-slate-500">
                      {item.percent.toFixed(0)}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Bar Chart: Daily Spending Trend */}
      <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Daily Spending Trend
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {isFiltered && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Filter className="h-3 w-3" />
                Filtered
              </span>
            )}
            {peakDay && peakDay.total > 0 && (
              <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Peak: <span className="font-semibold text-slate-700 dark:text-slate-200">{peakDay.dateLabel.slice(0, 6)}</span> ({formatINR(peakDay.total, false)})
              </span>
            )}
          </div>
        </div>

        {expenses.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <BarChart3 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
              No daily trend to plot
            </p>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
              {isFiltered
                ? 'No expenses match your current filters.'
                : `Expenses added for ${formatMonthLabel(monthKey)} will appear here.`}
            </p>
          </div>
        ) : (
          <div className="h-64 w-full flex-1 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dailyData}
                margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke={gridStroke} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  interval="preserveStartEnd"
                  minTickGap={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  tickFormatter={(v: number) => (v === 0 ? '₹0' : formatCompactINR(v))}
                  width={54}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(219,124,60,0.12)' : 'rgba(197,99,36,0.08)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as DailyDatum;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {d.dateLabel}
                        </div>
                        <div className="mt-1 font-medium text-indigo-600 tabular-nums dark:text-indigo-400">
                          {formatINR(d.total)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {d.count === 0
                            ? 'No expenses'
                            : `${d.count} ${d.count === 1 ? 'expense' : 'expenses'}`}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="total"
                  fill={barColor}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}

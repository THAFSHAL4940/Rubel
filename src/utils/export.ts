import type { AppState, Category, Expense } from '../types';
import { migrateAndNormalizeState } from './storage';

function escapeCSVField(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportExpensesToCSV(
  expenses: Expense[],
  categories: Category[],
  filename: string
): void {
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['Date', 'Title', 'Category', 'Amount (INR)', 'Payment Mode', 'Notes'];

  const sorted = [...expenses].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt.localeCompare(b.createdAt);
  });

  const rows = sorted.map((e) => [
    escapeCSVField(e.date),
    escapeCSVField(e.title),
    escapeCSVField(categoryNameMap.get(e.categoryId) ?? 'Other'),
    escapeCSVField(e.amount.toFixed(2)),
    escapeCSVField(e.paymentMode),
    escapeCSVField(e.notes ?? ''),
  ]);

  // Add UTF-8 BOM so Excel opens INR characters cleanly
  const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  triggerDownload(csvContent, filename, 'text/csv;charset=utf-8;');
}

export function exportBackupJSON(state: AppState): void {
  const payload = {
    ...state,
    exportedAt: new Date().toISOString(),
    app: 'Rubel',
  };
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `rubel-backup-${dateTag}.json`,
    'application/json;charset=utf-8;'
  );
}

export function parseBackupJSON(text: string): { state?: AppState; error?: string } {
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'Invalid backup file: expected a JSON object.' };
    }
    const obj = parsed as Record<string, unknown>;
    if (!Array.isArray(obj.expenses)) {
      return { error: 'Invalid backup file: missing expenses list.' };
    }
    const normalized = migrateAndNormalizeState(parsed);
    return { state: normalized };
  } catch {
    return { error: 'Could not parse JSON file. Please select a valid Rubel backup.' };
  }
}

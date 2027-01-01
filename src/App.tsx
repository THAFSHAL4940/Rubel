import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { ChartsSection } from './components/ChartsSection';
import { ExpenseModal } from './components/ExpenseModal';
import { Header } from './components/Header';
import { SettingsModal } from './components/SettingsModal';
import { SummaryCards } from './components/SummaryCards';
import { ToastContainer } from './components/Toast';
import { TransactionList } from './components/TransactionList';
import { SCHEMA_VERSION } from './constants';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  AppState,
  Category,
  Expense,
  FilterState,
  MonthKey,
  ToastMessage,
} from './types';
import {
  formatMonthLabel,
  generateId,
  getCurrentMonthKey,
  slugifyCategoryName,
} from './utils/format';
import { generateSampleData } from './utils/sampleData';
import { createEmptyState, loadAppState, saveAppState } from './utils/storage';

const INITIAL_FILTERS: FilterState = {
  search: '',
  categoryId: 'all',
  paymentMode: 'all',
  sort: 'newest',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [selectedMonth, setSelectedMonth] = useState<MonthKey>(() => getCurrentMonthKey());
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();

  // Persist to localStorage on every state change
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  // Register offline service worker (active in production/preview builds)
  useRegisterSW({
    onOfflineReady() {
      notify('App ready to work offline.', 'info');
    },
  });

  const handleInstallApp = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      notify('ELRUB installed!', 'success');
    }
  };

  // Month-scoped expenses
  const monthExpenses = useMemo(() => {
    return state.expenses.filter((exp) => exp.date.startsWith(selectedMonth));
  }, [state.expenses, selectedMonth]);

  // Filtered & sorted expenses (used by both TransactionList and reactive Charts)
  const filteredExpenses = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    const matched = monthExpenses.filter((exp) => {
      if (filters.categoryId !== 'all' && exp.categoryId !== filters.categoryId) {
        return false;
      }
      if (filters.paymentMode !== 'all' && exp.paymentMode !== filters.paymentMode) {
        return false;
      }
      if (query) {
        const hay = `${exp.title ?? ''} ${exp.notes ?? ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      switch (filters.sort) {
        case 'oldest':
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return a.createdAt.localeCompare(b.createdAt);
        case 'highest':
          if (b.amount !== a.amount) return b.amount - a.amount;
          return b.date.localeCompare(a.date);
        case 'lowest':
          if (a.amount !== b.amount) return a.amount - b.amount;
          return b.date.localeCompare(a.date);
        case 'newest':
        default:
          if (b.date !== a.date) return b.date.localeCompare(a.date);
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [monthExpenses, filters]);

  const isFiltered =
    filters.search.trim() !== '' ||
    filters.categoryId !== 'all' ||
    filters.paymentMode !== 'all';

  const currentBudget = state.budgets[selectedMonth] ?? state.defaultBudget;
  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, exp) => sum + exp.amount, 0),
    [monthExpenses]
  );

  // Actions
  const handleToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleUpdateBudget = (newBudget: number) => {
    setState((prev) => ({
      ...prev,
      budgets: {
        ...prev.budgets,
        [selectedMonth]: newBudget,
      },
    }));
    notify(`Budget updated for ${formatMonthLabel(selectedMonth)}.`, 'success');
  };

  const handleAddExpense = (data: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newExpense: Expense = {
      ...data,
      id: generateId('exp'),
      createdAt: now,
      updatedAt: now,
    };
    const expenseMonth = data.date.slice(0, 7);

    setState((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
    }));

    if (expenseMonth !== selectedMonth) {
      setSelectedMonth(expenseMonth);
      notify(`Added to ${formatMonthLabel(expenseMonth)}. Switched view.`, 'info');
    } else {
      notify('Expense added.', 'success');
    }
  };

  const handleUpdateExpense = (
    id: string,
    patch: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((exp) =>
        exp.id === id ? { ...exp, ...patch, updatedAt: now } : exp
      ),
    }));
    const targetMonth = patch.date.slice(0, 7);
    if (targetMonth !== selectedMonth) {
      notify(`Expense moved to ${formatMonthLabel(targetMonth)}.`, 'info');
    } else {
      notify('Expense updated.', 'success');
    }
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((exp) => exp.id !== id),
    }));
    notify('Expense deleted.', 'info');
  };

  const handleAddCategory = ({
    name,
    color,
    icon,
  }: {
    name: string;
    color: string;
    icon: string;
  }): Category | null => {
    const duplicate = state.categories.some(
      (c) => c.name.toLowerCase() === name.trim().toLowerCase()
    );
    if (duplicate) return null;

    let id = slugifyCategoryName(name);
    if (state.categories.some((c) => c.id === id)) {
      id = `${id}-${Date.now().toString(36).slice(-4)}`;
    }
    const newCategory: Category = {
      id,
      name: name.trim(),
      color,
      icon,
      isDefault: false,
    };
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, newCategory],
    }));
    notify(`Category "${newCategory.name}" created.`, 'success');
    return newCategory;
  };

  const handleDeleteCategory = (id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id || c.isDefault),
      expenses: prev.expenses.map((e) =>
        e.categoryId === id ? { ...e, categoryId: 'other' } : e
      ),
    }));
    if (filters.categoryId === id) {
      setFilters((f) => ({ ...f, categoryId: 'all' }));
    }
    notify('Custom category removed. Any linked expenses moved to Other.', 'info');
  };

  const handleLoadSampleData = () => {
    const sample = generateSampleData(selectedMonth);
    setState((prev) => ({
      ...prev,
      expenses: [...sample.expenses, ...prev.expenses],
      budgets: {
        ...prev.budgets,
        ...sample.budgets,
      },
    }));
    setFilters(INITIAL_FILTERS);
    notify(`Loaded ${sample.expenses.length} sample expenses across 2 months.`, 'success');
  };

  const handleImportState = (imported: AppState, mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setState((prev) => ({
        ...imported,
        theme: imported.theme ?? prev.theme,
        schemaVersion: SCHEMA_VERSION,
      }));
      notify(`Restored ${imported.expenses.length} expenses from backup.`, 'success');
      return;
    }

    setState((prev) => {
      const catMap = new Map(prev.categories.map((c) => [c.id, c]));
      for (const c of imported.categories) {
        if (!catMap.has(c.id)) catMap.set(c.id, c);
      }

      const expMap = new Map(prev.expenses.map((e) => [e.id, e]));
      for (const e of imported.expenses) {
        if (!expMap.has(e.id)) expMap.set(e.id, e);
      }

      return {
        ...prev,
        categories: Array.from(catMap.values()),
        expenses: Array.from(expMap.values()),
        budgets: { ...prev.budgets, ...imported.budgets },
      };
    });
    notify(`Merged backup (${imported.expenses.length} expenses checked).`, 'success');
  };

  const handleClearAllData = () => {
    setState((prev) => createEmptyState(prev.theme));
    setFilters(INITIAL_FILTERS);
    notify('All data cleared.', 'info');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
        theme={state.theme}
        onToggleTheme={handleToggleTheme}
        onOpenAddExpense={() => setAddModalOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        canInstallApp={canInstall}
        onInstallApp={handleInstallApp}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-6">
        <SummaryCards
          monthKey={selectedMonth}
          budget={currentBudget}
          totalSpent={totalSpent}
          transactionCount={monthExpenses.length}
          onUpdateBudget={handleUpdateBudget}
        />

        <ChartsSection
          expenses={filteredExpenses}
          categories={state.categories}
          monthKey={selectedMonth}
          theme={state.theme}
          isFiltered={isFiltered}
        />

        <TransactionList
          monthKey={selectedMonth}
          allMonthExpensesCount={monthExpenses.length}
          expenses={filteredExpenses}
          categories={state.categories}
          filters={filters}
          onChangeFilters={setFilters}
          onResetFilters={() => setFilters(INITIAL_FILTERS)}
          onUpdateExpense={handleUpdateExpense}
          onDeleteExpense={handleDeleteExpense}
          onOpenAddExpense={() => setAddModalOpen(true)}
          onLoadSampleData={handleLoadSampleData}
          hasAnyExpensesAnywhere={state.expenses.length > 0}
        />
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-6 text-center text-xs text-slate-400 sm:px-6 dark:text-slate-500">
        <span className="font-brand tracking-[0.18em] text-slate-600 dark:text-slate-300">
          ELRUB
        </span>{' '}
        · Your money, simplified · Saved locally · Schema v{state.schemaVersion}
      </footer>

      <ExpenseModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        selectedMonth={selectedMonth}
        categories={state.categories}
        onAddExpense={handleAddExpense}
        onAddCategory={handleAddCategory}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        selectedMonth={selectedMonth}
        monthExpenseCount={monthExpenses.length}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
        onImportState={handleImportState}
        onLoadSampleData={handleLoadSampleData}
        onClearAllData={handleClearAllData}
        onNotify={notify}
        canInstallApp={canInstall}
        isAppInstalled={isInstalled}
        isIOS={isIOS}
        onInstallApp={handleInstallApp}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

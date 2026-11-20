import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Transaction,
  BudgetConfig,
  FixedBill,
  Subscription,
  InstallmentPurchase,
  FinancialGoal,
  CreditCard,
  CategoryItem,
  UserSettings,
  FinanceSummary,
  DueNotificationItem,
} from '../types/finance';
import {
  INITIAL_BUDGET,
  INITIAL_CATEGORIES,
  INITIAL_CREDIT_CARDS,
  INITIAL_FIXED_BILLS,
  INITIAL_GOALS,
  INITIAL_INSTALLMENTS,
  INITIAL_SETTINGS,
  INITIAL_SUBSCRIPTIONS,
  INITIAL_TRANSACTIONS,
} from '../utils/initialData';
import {
  loadStoredData,
  saveStoredData,
  STORAGE_KEYS,
  getStorageKey,
  ExportBackupData,
  exportBackupJSON,
  exportTransactionsCSV,
  exportFinancialBackupCSV,
  exportMonthReportCSV,
} from '../services/storage';
import { getCurrentYearMonth, getDaysInMonth, getPreviousYearMonth, getTodayDateString, getMonthYearLabel } from '../utils/formatters';
import { calculateMonthEndForecast } from '../utils/financeCalculations';

interface FinanceContextType {
  // Mode of operation (Simulação vs Realista)
  appMode: 'simulation' | 'realistic';
  switchAppMode: (mode: 'simulation' | 'realistic') => void;
  resetSimulationToDefaults: () => void;
  clearRealisticData: () => void;
  exportMonthCSV: (month: string) => void;

  // State
  transactions: Transaction[];
  fixedBills: FixedBill[];
  subscriptions: Subscription[];
  installments: InstallmentPurchase[];
  goals: FinancialGoal[];
  budget: BudgetConfig;
  creditCards: CreditCard[];
  categories: CategoryItem[];
  settings: UserSettings;
  isAuthenticated: boolean;
  selectedMonth: string; // YYYY-MM
  globalSearchQuery: string;

  // Setters & Actions
  setSelectedMonth: (month: string) => void;
  setGlobalSearchQuery: (query: string) => void;
  unlockSession: (pin: string) => boolean;
  lockSession: () => void;
  togglePrivacyMode: () => void;
  toggleTheme: () => void;

  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, tx: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;

  // Fixed Bills
  addFixedBill: (bill: Omit<FixedBill, 'id' | 'paidMonths'>) => void;
  updateFixedBill: (id: string, bill: Partial<FixedBill>) => void;
  deleteFixedBill: (id: string) => void;
  toggleBillPaidMonth: (id: string, month: string) => void;

  // Subscriptions
  addSubscription: (sub: Omit<Subscription, 'id'>) => void;
  updateSubscription: (id: string, sub: Partial<Subscription>) => void;
  deleteSubscription: (id: string) => void;

  // Installments
  addInstallment: (inst: Omit<InstallmentPurchase, 'id'>) => void;
  updateInstallment: (id: string, inst: Partial<InstallmentPurchase>) => void;
  deleteInstallment: (id: string) => void;
  advanceInstallment: (id: string) => void;

  // Goals
  addGoal: (goal: Omit<FinancialGoal, 'id'>) => void;
  updateGoal: (id: string, goal: Partial<FinancialGoal>) => void;
  deleteGoal: (id: string) => void;
  contributeToGoal: (id: string, amount: number) => void;

  // Budget
  updateBudget: (budget: BudgetConfig) => void;

  // Cards
  addCreditCard: (card: Omit<CreditCard, 'id'>) => void;
  updateCreditCard: (id: string, card: Partial<CreditCard>) => void;
  deleteCreditCard: (id: string) => void;

  // Categories
  addCategory: (cat: Omit<CategoryItem, 'id'>) => void;
  deleteCategory: (id: string) => void;

  // Settings & System
  updateSettings: (settings: Partial<UserSettings>) => void;
  resetToDefaults: () => void;
  clearAllData: () => void;
  exportJSON: () => void;
  exportCSV: (options?: { maskValues?: boolean; fullBackup?: boolean }) => void;
  importBackup: (backup: ExportBackupData) => boolean;

  // Computed Summaries
  summary: FinanceSummary;
  upcomingBillsCount: number;
  dueIn3DaysItems: DueNotificationItem[];
  markDueItemAsPaid: (item: DueNotificationItem) => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appMode, setAppMode] = useState<'simulation' | 'realistic'>(() => {
    return (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const initialMode = (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
    return loadStoredData(
      getStorageKey(STORAGE_KEYS.TRANSACTIONS, initialMode),
      initialMode === 'simulation' ? INITIAL_TRANSACTIONS : []
    );
  });
  const [fixedBills, setFixedBills] = useState<FixedBill[]>(() => {
    const initialMode = (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
    return loadStoredData(
      getStorageKey(STORAGE_KEYS.FIXED_BILLS, initialMode),
      initialMode === 'simulation' ? INITIAL_FIXED_BILLS : []
    );
  });
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(() => {
    const initialMode = (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
    return loadStoredData(
      getStorageKey(STORAGE_KEYS.SUBSCRIPTIONS, initialMode),
      initialMode === 'simulation' ? INITIAL_SUBSCRIPTIONS : []
    );
  });
  const [installments, setInstallments] = useState<InstallmentPurchase[]>(() => {
    const initialMode = (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
    return loadStoredData(
      getStorageKey(STORAGE_KEYS.INSTALLMENTS, initialMode),
      initialMode === 'simulation' ? INITIAL_INSTALLMENTS : []
    );
  });
  const [goals, setGoals] = useState<FinancialGoal[]>(() => {
    const initialMode = (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
    return loadStoredData(
      getStorageKey(STORAGE_KEYS.GOALS, initialMode),
      initialMode === 'simulation' ? INITIAL_GOALS : []
    );
  });
  const [budget, setBudget] = useState<BudgetConfig>(() => {
    const initialMode = (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
    return loadStoredData(
      getStorageKey(STORAGE_KEYS.BUDGET, initialMode),
      initialMode === 'simulation' ? INITIAL_BUDGET : { monthlyLimit: 0, categoryLimits: [] }
    );
  });
  const [creditCards, setCreditCards] = useState<CreditCard[]>(() => {
    const initialMode = (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
    return loadStoredData(
      getStorageKey(STORAGE_KEYS.CARDS, initialMode),
      initialMode === 'simulation' ? INITIAL_CREDIT_CARDS : []
    );
  });
  const [categories, setCategories] = useState<CategoryItem[]>(() =>
    loadStoredData(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES)
  );
  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = loadStoredData(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    const initialMode = (loadStoredData(STORAGE_KEYS.APP_MODE, 'simulation') as 'simulation' | 'realistic') || 'simulation';
    return { ...INITIAL_SETTINGS, ...saved, appMode: initialMode };
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const unlocked = sessionStorage.getItem(STORAGE_KEYS.AUTH_STATE);
    return unlocked === 'true';
  });

  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentYearMonth());
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');

  // Sync to localStorage
  useEffect(() => {
    saveStoredData(getStorageKey(STORAGE_KEYS.TRANSACTIONS, appMode), transactions);
  }, [transactions, appMode]);

  useEffect(() => {
    saveStoredData(getStorageKey(STORAGE_KEYS.FIXED_BILLS, appMode), fixedBills);
  }, [fixedBills, appMode]);

  useEffect(() => {
    saveStoredData(getStorageKey(STORAGE_KEYS.SUBSCRIPTIONS, appMode), subscriptions);
  }, [subscriptions, appMode]);

  useEffect(() => {
    saveStoredData(getStorageKey(STORAGE_KEYS.INSTALLMENTS, appMode), installments);
  }, [installments, appMode]);

  useEffect(() => {
    saveStoredData(getStorageKey(STORAGE_KEYS.GOALS, appMode), goals);
  }, [goals, appMode]);

  useEffect(() => {
    saveStoredData(getStorageKey(STORAGE_KEYS.BUDGET, appMode), budget);
  }, [budget, appMode]);

  useEffect(() => {
    saveStoredData(getStorageKey(STORAGE_KEYS.CARDS, appMode), creditCards);
  }, [creditCards, appMode]);

  useEffect(() => {
    saveStoredData(STORAGE_KEYS.CATEGORIES, categories);
  }, [categories]);

  useEffect(() => {
    saveStoredData(STORAGE_KEYS.SETTINGS, settings);
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Apply active theme color
    const themeColors = ['theme-emerald', 'theme-cyan', 'theme-violet', 'theme-amber', 'theme-rose', 'theme-indigo'];
    themeColors.forEach((cls) => document.documentElement.classList.remove(cls));
    document.documentElement.classList.add(`theme-${settings.themeColor || 'emerald'}`);
  }, [settings]);

  // Handle auto-lock timer
  useEffect(() => {
    if (!isAuthenticated || settings.autoLockMinutes <= 0) return;

    let timeoutId: number;
    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        sessionStorage.removeItem(STORAGE_KEYS.AUTH_STATE);
        setIsAuthenticated(false);
      }, settings.autoLockMinutes * 60 * 1000);
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [isAuthenticated, settings.autoLockMinutes]);

  // Auth methods
  const unlockSession = useCallback((pin: string): boolean => {
    if (pin.trim() === settings.masterPin.trim()) {
      setIsAuthenticated(true);
      sessionStorage.setItem(STORAGE_KEYS.AUTH_STATE, 'true');
      return true;
    }
    return false;
  }, [settings.masterPin]);

  const lockSession = useCallback(() => {
    setIsAuthenticated(false);
    sessionStorage.removeItem(STORAGE_KEYS.AUTH_STATE);
  }, []);

  const togglePrivacyMode = useCallback(() => {
    setSettings((prev) => ({ ...prev, privacyMode: !prev.privacyMode }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  // Transaction CRUD
  const addTransaction = useCallback((tx: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...tx,
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [newTx, ...prev]);
  }, []);

  const updateTransaction = useCallback((id: string, updated: Partial<Transaction>) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updated } : t))
    );
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fixed Bills CRUD
  const addFixedBill = useCallback((bill: Omit<FixedBill, 'id' | 'paidMonths'>) => {
    const newBill: FixedBill = {
      ...bill,
      id: `bill_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      paidMonths: [],
    };
    setFixedBills((prev) => [...prev, newBill]);
  }, []);

  const updateFixedBill = useCallback((id: string, updated: Partial<FixedBill>) => {
    setFixedBills((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...updated } : b))
    );
  }, []);

  const deleteFixedBill = useCallback((id: string) => {
    setFixedBills((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const toggleBillPaidMonth = useCallback((id: string, month: string) => {
    setFixedBills((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const exists = b.paidMonths.includes(month);
        return {
          ...b,
          paidMonths: exists ? b.paidMonths.filter((m) => m !== month) : [...b.paidMonths, month],
        };
      })
    );
  }, []);

  // Subscriptions CRUD
  const addSubscription = useCallback((sub: Omit<Subscription, 'id'>) => {
    const newSub: Subscription = {
      ...sub,
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setSubscriptions((prev) => [...prev, newSub]);
  }, []);

  const updateSubscription = useCallback((id: string, updated: Partial<Subscription>) => {
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updated } : s))
    );
  }, []);

  const deleteSubscription = useCallback((id: string) => {
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  // Installments CRUD
  const addInstallment = useCallback((inst: Omit<InstallmentPurchase, 'id'>) => {
    const newInst: InstallmentPurchase = {
      ...inst,
      id: `inst_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setInstallments((prev) => [...prev, newInst]);
  }, []);

  const updateInstallment = useCallback((id: string, updated: Partial<InstallmentPurchase>) => {
    setInstallments((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...updated } : i))
    );
  }, []);

  const deleteInstallment = useCallback((id: string) => {
    setInstallments((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const advanceInstallment = useCallback((id: string) => {
    setInstallments((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const next = Math.min(i.currentInstallment + 1, i.totalInstallments);
        return { ...i, currentInstallment: next };
      })
    );
  }, []);

  // Goals CRUD
  const addGoal = useCallback((goal: Omit<FinancialGoal, 'id'>) => {
    const newGoal: FinancialGoal = {
      ...goal,
      id: `goal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setGoals((prev) => [...prev, newGoal]);
  }, []);

  const updateGoal = useCallback((id: string, updated: Partial<FinancialGoal>) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...updated } : g))
    );
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const contributeToGoal = useCallback((id: string, amount: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const newTotal = Math.max(0, g.currentAmount + amount);
        if (newTotal >= g.targetAmount && g.currentAmount < g.targetAmount) {
          try {
            confetti({
              particleCount: 80,
              spread: 70,
              origin: { y: 0.6 },
            });
          } catch {
            // graceful fallback
          }
        }
        return { ...g, currentAmount: newTotal };
      })
    );
  }, []);

  // Budget
  const updateBudget = useCallback((newBudget: BudgetConfig) => {
    setBudget(newBudget);
  }, []);

  // Cards
  const addCreditCard = useCallback((card: Omit<CreditCard, 'id'>) => {
    const newCard: CreditCard = {
      ...card,
      id: `card_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setCreditCards((prev) => [...prev, newCard]);
  }, []);

  const updateCreditCard = useCallback((id: string, updated: Partial<CreditCard>) => {
    setCreditCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
    );
  }, []);

  const deleteCreditCard = useCallback((id: string) => {
    setCreditCards((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // Categories
  const addCategory = useCallback((cat: Omit<CategoryItem, 'id'>) => {
    const newCat: CategoryItem = {
      ...cat,
      id: `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setCategories((prev) => [...prev, newCat]);
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // Settings
  const updateSettings = useCallback((updated: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...updated }));
  }, []);

  // Reset to default sample data
  const resetToDefaults = useCallback(() => {
    setTransactions(INITIAL_TRANSACTIONS);
    setFixedBills(INITIAL_FIXED_BILLS);
    setSubscriptions(INITIAL_SUBSCRIPTIONS);
    setInstallments(INITIAL_INSTALLMENTS);
    setGoals(INITIAL_GOALS);
    setBudget(INITIAL_BUDGET);
    setCreditCards(INITIAL_CREDIT_CARDS);
    setCategories(INITIAL_CATEGORIES);
    setSettings(INITIAL_SETTINGS);
  }, []);

  // Clear all data
  const clearAllData = useCallback(() => {
    setTransactions([]);
    setFixedBills([]);
    setSubscriptions([]);
    setInstallments([]);
    setGoals([]);
    setCreditCards([]);
  }, []);

  // Backup exports
  const exportJSON = useCallback(() => {
    const payload: ExportBackupData = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      transactions,
      budget,
      fixedBills,
      subscriptions,
      installments,
      goals,
      cards: creditCards,
      categories,
      settings,
    };
    exportBackupJSON(payload);
  }, [transactions, budget, fixedBills, subscriptions, installments, goals, creditCards, categories, settings]);

  const exportCSV = useCallback(
    (options?: { maskValues?: boolean; fullBackup?: boolean }) => {
      const shouldMask =
        options?.maskValues !== undefined ? options.maskValues : settings.privacyMode;

      if (options?.fullBackup !== false) {
        exportFinancialBackupCSV(
          {
            transactions,
            budget,
            fixedBills,
            subscriptions,
            installments,
            goals,
            cards: creditCards,
            categories,
            settings,
          },
          { maskValues: shouldMask }
        );
      } else {
        exportTransactionsCSV(transactions, { maskValues: shouldMask });
      }
    },
    [
      transactions,
      budget,
      fixedBills,
      subscriptions,
      installments,
      goals,
      creditCards,
      categories,
      settings,
    ]
  );

  const importBackup = useCallback((backup: ExportBackupData): boolean => {
    try {
      if (backup.transactions) setTransactions(backup.transactions);
      if (backup.budget) setBudget(backup.budget);
      if (backup.fixedBills) setFixedBills(backup.fixedBills);
      if (backup.subscriptions) setSubscriptions(backup.subscriptions);
      if (backup.installments) setInstallments(backup.installments);
      if (backup.goals) setGoals(backup.goals);
      if (backup.cards) setCreditCards(backup.cards);
      if (backup.categories) setCategories(backup.categories);
      if (backup.settings) setSettings(backup.settings);
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  }, []);

  // Mode switching & persistence isolation
  const switchAppMode = useCallback(
    (newMode: 'simulation' | 'realistic') => {
      // 1. Persist current mode data before leaving
      saveStoredData(getStorageKey(STORAGE_KEYS.TRANSACTIONS, appMode), transactions);
      saveStoredData(getStorageKey(STORAGE_KEYS.FIXED_BILLS, appMode), fixedBills);
      saveStoredData(getStorageKey(STORAGE_KEYS.SUBSCRIPTIONS, appMode), subscriptions);
      saveStoredData(getStorageKey(STORAGE_KEYS.INSTALLMENTS, appMode), installments);
      saveStoredData(getStorageKey(STORAGE_KEYS.GOALS, appMode), goals);
      saveStoredData(getStorageKey(STORAGE_KEYS.BUDGET, appMode), budget);
      saveStoredData(getStorageKey(STORAGE_KEYS.CARDS, appMode), creditCards);

      // 2. Set new mode
      setAppMode(newMode);
      saveStoredData(STORAGE_KEYS.APP_MODE, newMode);

      // 3. Load corresponding mode state
      if (newMode === 'simulation') {
        setTransactions(
          loadStoredData(getStorageKey(STORAGE_KEYS.TRANSACTIONS, 'simulation'), INITIAL_TRANSACTIONS)
        );
        setFixedBills(
          loadStoredData(getStorageKey(STORAGE_KEYS.FIXED_BILLS, 'simulation'), INITIAL_FIXED_BILLS)
        );
        setSubscriptions(
          loadStoredData(getStorageKey(STORAGE_KEYS.SUBSCRIPTIONS, 'simulation'), INITIAL_SUBSCRIPTIONS)
        );
        setInstallments(
          loadStoredData(getStorageKey(STORAGE_KEYS.INSTALLMENTS, 'simulation'), INITIAL_INSTALLMENTS)
        );
        setGoals(
          loadStoredData(getStorageKey(STORAGE_KEYS.GOALS, 'simulation'), INITIAL_GOALS)
        );
        setBudget(
          loadStoredData(getStorageKey(STORAGE_KEYS.BUDGET, 'simulation'), INITIAL_BUDGET)
        );
        setCreditCards(
          loadStoredData(getStorageKey(STORAGE_KEYS.CARDS, 'simulation'), INITIAL_CREDIT_CARDS)
        );
      } else {
        // Modo Realista: starts clean/empty if not previously set
        setTransactions(
          loadStoredData(getStorageKey(STORAGE_KEYS.TRANSACTIONS, 'realistic'), [])
        );
        setFixedBills(
          loadStoredData(getStorageKey(STORAGE_KEYS.FIXED_BILLS, 'realistic'), [])
        );
        setSubscriptions(
          loadStoredData(getStorageKey(STORAGE_KEYS.SUBSCRIPTIONS, 'realistic'), [])
        );
        setInstallments(
          loadStoredData(getStorageKey(STORAGE_KEYS.INSTALLMENTS, 'realistic'), [])
        );
        setGoals(
          loadStoredData(getStorageKey(STORAGE_KEYS.GOALS, 'realistic'), [])
        );
        setBudget(
          loadStoredData(getStorageKey(STORAGE_KEYS.BUDGET, 'realistic'), {
            monthlyLimit: 5000,
            categoryLimits: [],
          })
        );
        setCreditCards(
          loadStoredData(getStorageKey(STORAGE_KEYS.CARDS, 'realistic'), [])
        );
      }
    },
    [appMode, transactions, fixedBills, subscriptions, installments, goals, budget, creditCards]
  );

  const resetSimulationToDefaults = useCallback(() => {
    setTransactions(INITIAL_TRANSACTIONS);
    setFixedBills(INITIAL_FIXED_BILLS);
    setSubscriptions(INITIAL_SUBSCRIPTIONS);
    setInstallments(INITIAL_INSTALLMENTS);
    setGoals(INITIAL_GOALS);
    setBudget(INITIAL_BUDGET);
    setCreditCards(INITIAL_CREDIT_CARDS);

    saveStoredData(getStorageKey(STORAGE_KEYS.TRANSACTIONS, 'simulation'), INITIAL_TRANSACTIONS);
    saveStoredData(getStorageKey(STORAGE_KEYS.FIXED_BILLS, 'simulation'), INITIAL_FIXED_BILLS);
    saveStoredData(getStorageKey(STORAGE_KEYS.SUBSCRIPTIONS, 'simulation'), INITIAL_SUBSCRIPTIONS);
    saveStoredData(getStorageKey(STORAGE_KEYS.INSTALLMENTS, 'simulation'), INITIAL_INSTALLMENTS);
    saveStoredData(getStorageKey(STORAGE_KEYS.GOALS, 'simulation'), INITIAL_GOALS);
    saveStoredData(getStorageKey(STORAGE_KEYS.BUDGET, 'simulation'), INITIAL_BUDGET);
    saveStoredData(getStorageKey(STORAGE_KEYS.CARDS, 'simulation'), INITIAL_CREDIT_CARDS);
  }, []);

  const clearRealisticData = useCallback(() => {
    setTransactions([]);
    setFixedBills([]);
    setSubscriptions([]);
    setInstallments([]);
    setGoals([]);
    setCreditCards([]);
    saveStoredData(getStorageKey(STORAGE_KEYS.TRANSACTIONS, 'realistic'), []);
    saveStoredData(getStorageKey(STORAGE_KEYS.FIXED_BILLS, 'realistic'), []);
    saveStoredData(getStorageKey(STORAGE_KEYS.SUBSCRIPTIONS, 'realistic'), []);
    saveStoredData(getStorageKey(STORAGE_KEYS.INSTALLMENTS, 'realistic'), []);
    saveStoredData(getStorageKey(STORAGE_KEYS.GOALS, 'realistic'), []);
    saveStoredData(getStorageKey(STORAGE_KEYS.CARDS, 'realistic'), []);
  }, []);

  const exportMonthCSV = useCallback(
    (yearMonth: string) => {
      const monthTxs = transactions.filter((t) => t.date.startsWith(yearMonth));
      const income = monthTxs
        .filter((t) => t.type === 'income')
        .reduce((acc, t) => acc + t.amount, 0);
      const expense = monthTxs
        .filter((t) => t.type === 'expense')
        .reduce((acc, t) => acc + t.amount, 0);
      const saved = income - expense;
      const savingsRate = income > 0 ? (saved / income) * 100 : 0;

      let highestExp = 'Nenhuma';
      let maxVal = 0;
      const catMap: Record<string, number> = {};
      monthTxs.forEach((t) => {
        if (t.type === 'expense') {
          if (t.amount > maxVal) {
            maxVal = t.amount;
            highestExp = `${t.name} (R$ ${t.amount.toFixed(2)})`;
          }
          catMap[t.category] = (catMap[t.category] || 0) + t.amount;
        }
      });

      let topCat = 'Nenhuma';
      let maxCatVal = 0;
      Object.entries(catMap).forEach(([cat, val]) => {
        if (val > maxCatVal) {
          maxCatVal = val;
          topCat = `${cat} (R$ ${val.toFixed(2)})`;
        }
      });

      exportMonthReportCSV({
        monthLabel: getMonthYearLabel(yearMonth),
        income,
        expense,
        saved,
        savingsRate,
        highestExpense: highestExp,
        topCategory: topCat,
        transactions: monthTxs,
      });
    },
    [transactions]
  );

  // Summary calculations based on actual data
  const summary = useMemo<FinanceSummary>(() => {
    // Current all-time balance: sum of paid income - sum of paid expenses
    let currentBalance = 0;
    transactions.forEach((tx) => {
      if (tx.status === 'paid') {
        if (tx.type === 'income') currentBalance += tx.amount;
        else currentBalance -= tx.amount;
      }
    });

    // Selected Month metrics
    const currentMonthTxs = transactions.filter((tx) => tx.date.startsWith(selectedMonth));
    const previousMonth = getPreviousYearMonth(selectedMonth);
    const prevMonthTxs = transactions.filter((tx) => tx.date.startsWith(previousMonth));

    let monthIncome = 0;
    let monthExpense = 0;
    currentMonthTxs.forEach((tx) => {
      if (tx.type === 'income') monthIncome += tx.amount;
      if (tx.type === 'expense') monthExpense += tx.amount;
    });

    let prevMonthIncome = 0;
    let prevMonthExpense = 0;
    prevMonthTxs.forEach((tx) => {
      if (tx.type === 'income') prevMonthIncome += tx.amount;
      if (tx.type === 'expense') prevMonthExpense += tx.amount;
    });

    const monthSaved = monthIncome - monthExpense;
    const savingsRate = monthIncome > 0 ? (monthSaved / monthIncome) * 100 : 0;
    const expenseRate = monthIncome > 0 ? (monthExpense / monthIncome) * 100 : 0;
    const availableBudget = Math.max(0, budget.monthlyLimit - monthExpense);

    // Date math for daily average and remaining days
    const [y, m] = selectedMonth.split('-').map(Number);
    const totalDays = getDaysInMonth(y, m);
    const today = new Date();
    const isCurrentActiveMonth =
      today.getFullYear() === y && today.getMonth() + 1 === m;

    const forecastResult = calculateMonthEndForecast({
      currentBalance,
      transactions,
      fixedBills,
      subscriptions,
      installments,
      selectedMonth,
      scenarioMultiplier: 1.0,
    });

    const dailyAverageExpense = forecastResult.variableDailyAverage;
    const remainingDays = forecastResult.remainingDays;
    const monthForecastBalance = forecastResult.forecastFinalBalance;

    // Previous month comparisons
    const incomeComparison =
      prevMonthIncome > 0
        ? ((monthIncome - prevMonthIncome) / prevMonthIncome) * 100
        : 0;

    const expenseComparison =
      prevMonthExpense > 0
        ? ((monthExpense - prevMonthExpense) / prevMonthExpense) * 100
        : 0;

    return {
      currentBalance,
      monthIncome,
      monthExpense,
      monthSaved,
      availableBudget,
      monthForecastBalance,
      savingsRate,
      expenseRate,
      dailyAverageExpense,
      remainingDaysInMonth: remainingDays,
      incomeComparison,
      expenseComparison,
    };
  }, [transactions, selectedMonth, budget.monthlyLimit]);

  // Upcoming bills count (due within next 7 days and unpaid)
  const upcomingBillsCount = useMemo(() => {
    const now = new Date();
    const currentDay = now.getDate();
    const currentMonth = getCurrentYearMonth();

    return fixedBills.filter((bill) => {
      if (!bill.isActive) return false;
      const isPaid = bill.paidMonths.includes(currentMonth);
      if (isPaid) return false;
      const diff = bill.dueDay - currentDay;
      return diff >= 0 && diff <= 7;
    }).length;
  }, [fixedBills]);

  // Urgent notification items due in the next 3 days (or overdue/today)
  const dueIn3DaysItems = useMemo<DueNotificationItem[]>(() => {
    const items: DueNotificationItem[] = [];
    const now = new Date();
    const currentDay = now.getDate();
    const currentMonth = getCurrentYearMonth();
    const currentYear = now.getFullYear();
    const currentMonthNum = now.getMonth() + 1;

    // 1. Contas Fixas
    fixedBills.forEach((bill) => {
      if (!bill.isActive) return;
      const isPaid = bill.paidMonths.includes(currentMonth);
      if (isPaid) return;

      const diff = bill.dueDay - currentDay;
      if (diff >= -1 && diff <= 3) {
        const dueDate = `${currentYear}-${String(currentMonthNum).padStart(2, '0')}-${String(bill.dueDay).padStart(2, '0')}`;
        items.push({
          id: `notif-bill-${bill.id}`,
          sourceId: bill.id,
          title: bill.name,
          amount: bill.amount,
          type: 'fixed_bill',
          category: bill.category,
          dueDate,
          dueDay: bill.dueDay,
          daysRemaining: diff,
          isOverdue: diff < 0,
          status: 'pending',
        });
      }
    });

    // 2. Assinaturas com renovação em até 3 dias
    subscriptions.forEach((sub) => {
      if (!sub.isActive) return;
      const [sy, sm, sd] = sub.nextBillingDate.split('-').map(Number);
      const subDate = new Date(sy, sm - 1, sd);
      const todayZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffMs = subDate.getTime() - todayZero.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays >= -1 && diffDays <= 3) {
        items.push({
          id: `notif-sub-${sub.id}`,
          sourceId: sub.id,
          title: sub.name,
          amount: sub.amount,
          type: 'subscription',
          category: sub.category,
          dueDate: sub.nextBillingDate,
          dueDay: sd,
          daysRemaining: diffDays,
          isOverdue: diffDays < 0,
          status: 'pending',
        });
      }
    });

    // 3. Parcelamentos a vencer no mês
    installments.forEach((inst) => {
      if (inst.currentInstallment > inst.totalInstallments) return;
      const diff = inst.dueDay - currentDay;
      if (diff >= -1 && diff <= 3) {
        const dueDate = `${currentYear}-${String(currentMonthNum).padStart(2, '0')}-${String(inst.dueDay).padStart(2, '0')}`;
        items.push({
          id: `notif-inst-${inst.id}`,
          sourceId: inst.id,
          title: `${inst.name} (${inst.currentInstallment}/${inst.totalInstallments})`,
          amount: inst.installmentAmount,
          type: 'installment',
          category: inst.category,
          dueDate,
          dueDay: inst.dueDay,
          daysRemaining: diff,
          isOverdue: diff < 0,
          status: 'pending',
        });
      }
    });

    // 4. Despesas pendentes agendadas
    transactions.forEach((tx) => {
      if (tx.type === 'expense' && tx.status === 'pending') {
        const [ty, tm, td] = tx.date.split('-').map(Number);
        const txDate = new Date(ty, tm - 1, td);
        const todayZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const diffDays = Math.round((txDate.getTime() - todayZero.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays >= -1 && diffDays <= 3) {
          const alreadyExists = items.some((it) => it.title.toLowerCase() === tx.name.toLowerCase());
          if (!alreadyExists) {
            items.push({
              id: `notif-tx-${tx.id}`,
              sourceId: tx.id,
              title: tx.name,
              amount: tx.amount,
              type: 'transaction',
              category: tx.category,
              dueDate: tx.date,
              dueDay: td,
              daysRemaining: diffDays,
              isOverdue: diffDays < 0,
              status: 'pending',
            });
          }
        }
      }
    });

    return items.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [fixedBills, subscriptions, installments, transactions]);

  // Handler to mark item as paid directly from notifications
  const markDueItemAsPaid = useCallback((item: DueNotificationItem) => {
    const currentMonth = getCurrentYearMonth();
    const todayStr = getTodayDateString();

    if (item.type === 'fixed_bill') {
      toggleBillPaidMonth(item.sourceId, currentMonth);
    } else if (item.type === 'subscription') {
      const [y, m, d] = item.dueDate.split('-').map(Number);
      let nextM = m + 1;
      let nextY = y;
      if (nextM > 12) {
        nextM = 1;
        nextY += 1;
      }
      const newDate = `${nextY}-${String(nextM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      updateSubscription(item.sourceId, { nextBillingDate: newDate });
    } else if (item.type === 'installment') {
      advanceInstallment(item.sourceId);
    } else if (item.type === 'transaction') {
      updateTransaction(item.sourceId, { status: 'paid' });
    }

    // Register actual paid transaction if not duplicate
    if (item.type !== 'transaction') {
      addTransaction({
        name: item.title,
        amount: item.amount,
        type: 'expense',
        category: item.category,
        date: todayStr,
        status: 'paid',
        isRecurring: item.type === 'fixed_bill' || item.type === 'subscription',
        paymentMethod: 'pix',
      });
    }

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch {}
  }, [toggleBillPaidMonth, updateSubscription, advanceInstallment, updateTransaction, addTransaction]);

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        fixedBills,
        subscriptions,
        installments,
        goals,
        budget,
        creditCards,
        categories,
        settings,
        isAuthenticated,
        selectedMonth,
        globalSearchQuery,
        setSelectedMonth,
        setGlobalSearchQuery,
        unlockSession,
        lockSession,
        togglePrivacyMode,
        toggleTheme,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addFixedBill,
        updateFixedBill,
        deleteFixedBill,
        toggleBillPaidMonth,
        addSubscription,
        updateSubscription,
        deleteSubscription,
        addInstallment,
        updateInstallment,
        deleteInstallment,
        advanceInstallment,
        addGoal,
        updateGoal,
        deleteGoal,
        contributeToGoal,
        updateBudget,
        addCreditCard,
        updateCreditCard,
        deleteCreditCard,
        addCategory,
        deleteCategory,
        updateSettings,
        resetToDefaults,
        clearAllData,
        exportJSON,
        exportCSV,
        importBackup,
        summary,
        upcomingBillsCount,
        dueIn3DaysItems,
        markDueItemAsPaid,
        appMode,
        switchAppMode,
        resetSimulationToDefaults,
        clearRealisticData,
        exportMonthCSV,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = (): FinanceContextType => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};

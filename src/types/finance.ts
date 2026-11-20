export type TransactionType = 'income' | 'expense';

export type RecurrenceFrequency = 'unique' | 'monthly' | 'biweekly' | 'weekly' | 'yearly';

export type PaymentMethod = 'pix' | 'dinheiro' | 'debito' | 'credito' | 'transferencia' | 'outro';

export interface Transaction {
  id: string;
  name: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  description?: string;
  paymentMethod?: PaymentMethod;
  isRecurring: boolean;
  frequency?: RecurrenceFrequency;
  recurrenceDay?: number;
  isInstallment?: boolean;
  installmentTotal?: number;
  installmentCurrent?: number;
  installmentId?: string;
  status: 'paid' | 'pending';
  creditCardId?: string;
  createdAt: string;
}

export interface CategoryBudget {
  category: string;
  limit: number;
}

export interface BudgetConfig {
  monthlyLimit: number;
  categoryLimits: CategoryBudget[];
}

export interface FixedBill {
  id: string;
  name: string;
  amount: number;
  dueDay: number; // 1 to 31
  category: string;
  paymentMethod: PaymentMethod;
  description?: string;
  isActive: boolean;
  paidMonths: string[]; // ['2026-10', '2026-09', ...]
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  billingFrequency: 'monthly' | 'yearly';
  nextBillingDate: string; // YYYY-MM-DD
  category: string;
  paymentMethod: PaymentMethod;
  isActive: boolean;
  iconName?: string;
}

export interface InstallmentPurchase {
  id: string;
  name: string;
  totalAmount: number;
  installmentAmount: number;
  totalInstallments: number;
  currentInstallment: number;
  firstDueDate: string; // YYYY-MM-DD
  dueDay: number;
  category: string;
  paymentMethod: PaymentMethod;
  creditCardId?: string;
  description?: string;
}

export interface FinancialGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string; // YYYY-MM-DD
  category?: string;
  icon?: string;
  color?: string;
  notes?: string;
  monthlySavingsAllocated?: number;
}

export interface CreditCard {
  id: string;
  name: string;
  totalLimit: number;
  closingDay: number;
  dueDay: number;
  color: string;
  digits?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  type: 'income' | 'expense' | 'both';
  icon: string;
  color: string;
}

export type ThemeColor = 'emerald' | 'cyan' | 'violet' | 'amber' | 'rose' | 'indigo';
export type DeploymentMode = 'local' | 'web';
export type AiStrategy = 'balanced' | 'aggressive_cuts' | 'debt_focus' | 'goals_focus';

export interface UserSettings {
  userName: string;
  userEmail: string;
  cycleStartDay: number; // 1 by default
  currency: string;
  theme: 'dark' | 'light';
  themeColor: ThemeColor; // Emerald, Cyan, Violet, Amber, Rose, Indigo
  deploymentMode: DeploymentMode; // Local vs Web / Cloud server
  customServerUrl?: string; // Custom endpoint URL if running standalone
  aiStrategy: AiStrategy; // Balanced, Aggressive Cuts, Debt Focus, Goals Focus
  autoLockMinutes: number; // 0 = never, 5, 15, 30
  masterPin: string; // e.g. "1234"
  privacyMode: boolean; // hides numbers with blur
  appMode: 'simulation' | 'realistic'; // 'simulation' = sandbox com dados teste, 'realistic' = limpo / vida real
}

export interface FinanceSummary {
  currentBalance: number;
  monthIncome: number;
  monthExpense: number;
  monthSaved: number;
  availableBudget: number;
  monthForecastBalance: number;
  savingsRate: number; // %
  expenseRate: number; // %
  dailyAverageExpense: number;
  remainingDaysInMonth: number;
  incomeComparison: number; // % vs previous month
  expenseComparison: number; // % vs previous month
}

export interface DueNotificationItem {
  id: string;
  sourceId: string;
  title: string;
  amount: number;
  type: 'fixed_bill' | 'subscription' | 'installment' | 'transaction';
  category: string;
  dueDate: string; // YYYY-MM-DD
  dueDay: number;
  daysRemaining: number; // 0 = Hoje, 1 = Amanhã, 2 = Em 2 dias, 3 = Em 3 dias, etc.
  isOverdue: boolean;
  status: 'pending' | 'paid';
}


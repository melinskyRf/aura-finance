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

const BASE_STORAGE_KEYS = {
  TRANSACTIONS: 'aura_finance_transactions',
  BUDGET: 'aura_finance_budget',
  FIXED_BILLS: 'aura_finance_fixed_bills',
  SUBSCRIPTIONS: 'aura_finance_subscriptions',
  INSTALLMENTS: 'aura_finance_installments',
  GOALS: 'aura_finance_goals',
  CARDS: 'aura_finance_cards',
  CATEGORIES: 'aura_finance_categories',
  SETTINGS: 'aura_finance_settings',
  AUTH_STATE: 'aura_finance_auth_unlocked_v2',
  APP_MODE: 'aura_finance_active_mode_v2',
};

export const getStorageKey = (base: string, mode: 'simulation' | 'realistic') => {
  return `${base}_${mode}_v2`;
};

const STORAGE_KEYS = {
  ...BASE_STORAGE_KEYS,
};

export interface ExportBackupData {
  version: string;
  exportedAt: string;
  transactions: Transaction[];
  budget: BudgetConfig;
  fixedBills: FixedBill[];
  subscriptions: Subscription[];
  installments: InstallmentPurchase[];
  goals: FinancialGoal[];
  cards: CreditCard[];
  categories: CategoryItem[];
  settings: UserSettings;
}

export function loadStoredData<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Error loading key ${key}:`, err);
    return defaultValue;
  }
}

export function saveStoredData<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error saving key ${key}:`, err);
  }
}

export function exportBackupJSON(payload: ExportBackupData): void {
  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(payload, null, 2))}`;
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', jsonString);
  const now = new Date().toISOString().slice(0, 10);
  downloadAnchor.setAttribute('download', `aura_finance_backup_${now}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export interface FinancialBackupCSVData {
  transactions: Transaction[];
  budget: BudgetConfig;
  fixedBills: FixedBill[];
  subscriptions: Subscription[];
  installments?: InstallmentPurchase[];
  goals: FinancialGoal[];
  cards: CreditCard[];
  categories: CategoryItem[];
  settings: UserSettings;
}

export function exportTransactionsCSV(
  transactions: Transaction[],
  options?: { maskValues?: boolean }
): void {
  const isMasked = Boolean(options?.maskValues);
  const headers = ['ID', 'Data', 'Nome', 'Tipo', 'Categoria', 'Valor (R$)', 'Forma de Pagamento', 'Status', 'Recorrente', 'Descricao'];
  const rows = transactions.map((t) => [
    `"${t.id}"`,
    `"${t.date}"`,
    `"${t.name.replace(/"/g, '""')}"`,
    `"${t.type === 'income' ? 'Receita' : 'Despesa'}"`,
    `"${t.category.replace(/"/g, '""')}"`,
    isMasked ? '"••••"' : t.amount.toFixed(2).replace('.', ','),
    `"${t.paymentMethod || 'outro'}"`,
    `"${t.status === 'paid' ? 'Pago' : 'Pendente'}"`,
    `"${t.isRecurring ? 'Sim' : 'Nao'}"`,
    `"${(t.description || '').replace(/"/g, '""')}"`,
  ]);

  const privacyHeader = isMasked
    ? ['# MODO DE PRIVACIDADE: ATIVADO (Valores monetários protegidos)', '']
    : [];

  const allLines = [
    ...privacyHeader,
    headers.join(';'),
    ...rows.map((r) => r.join(';')),
  ];

  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + allLines.join('\n');
  const encodedUri = encodeURI(csvContent);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', encodedUri);
  const now = new Date().toISOString().slice(0, 10);
  const suffix = isMasked ? '_privado' : '';
  downloadAnchor.setAttribute('download', `aura_finance_transacoes_${now}${suffix}.csv`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function exportFinancialBackupCSV(
  data: FinancialBackupCSVData,
  options?: { maskValues?: boolean }
): void {
  const isMasked = Boolean(options?.maskValues);
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR');

  const formatVal = (num: number) => {
    if (isMasked) return '"••••"';
    return num.toFixed(2).replace('.', ',');
  };

  const sections: string[] = [];

  // 1. Cabeçalho Geral
  sections.push([
    '# BACKUP COMPLETO AURA FINANCE',
    `"Gerado em: ${dateStr} ${timeStr}"`,
    `"Modo: ${data.settings.appMode === 'simulation' ? 'Simulação' : 'Realista'}"`,
    `"Modo Privacidade: ${isMasked ? 'ATIVADO (Valores Mascarados)' : 'DESATIVADO (Valores Reais)'}"`,
  ].join(';'));
  sections.push('');

  // 2. Transações
  sections.push('### TRANSACOES FINANCEIRAS');
  const txHeaders = ['Data', 'Descricao', 'Tipo', 'Categoria', 'Valor (R$)', 'Forma Pagamento', 'Status', 'Recorrente', 'ID'];
  sections.push(txHeaders.join(';'));
  data.transactions.forEach((t) => {
    sections.push([
      `"${t.date}"`,
      `"${t.name.replace(/"/g, '""')}"`,
      `"${t.type === 'income' ? 'Receita' : 'Despesa'}"`,
      `"${t.category.replace(/"/g, '""')}"`,
      formatVal(t.amount),
      `"${t.paymentMethod || 'outro'}"`,
      `"${t.status === 'paid' ? 'Pago' : 'Pendente'}"`,
      `"${t.isRecurring ? 'Sim' : 'Nao'}"`,
      `"${t.id}"`,
    ].join(';'));
  });
  sections.push('');

  // 3. Contas Fixas
  sections.push('### CONTAS FIXAS');
  const fbHeaders = ['Nome', 'Valor (R$)', 'Dia Vencimento', 'Categoria', 'Forma Pagamento', 'Ativa'];
  sections.push(fbHeaders.join(';'));
  data.fixedBills.forEach((b) => {
    sections.push([
      `"${b.name.replace(/"/g, '""')}"`,
      formatVal(b.amount),
      b.dueDay,
      `"${b.category.replace(/"/g, '""')}"`,
      `"${b.paymentMethod || 'outro'}"`,
      `"${b.isActive ? 'Sim' : 'Nao'}"`,
    ].join(';'));
  });
  sections.push('');

  // 4. Assinaturas
  sections.push('### ASSINATURAS E RECORRENCIAS');
  const subHeaders = ['Nome', 'Valor (R$)', 'Frequencia', 'Categoria', 'Forma Pagamento', 'Ativa'];
  sections.push(subHeaders.join(';'));
  data.subscriptions.forEach((s) => {
    sections.push([
      `"${s.name.replace(/"/g, '""')}"`,
      formatVal(s.amount),
      `"${s.billingFrequency === 'yearly' ? 'Anual' : 'Mensal'}"`,
      `"${s.category.replace(/"/g, '""')}"`,
      `"${s.paymentMethod || 'outro'}"`,
      `"${s.isActive ? 'Sim' : 'Nao'}"`,
    ].join(';'));
  });
  sections.push('');

  // 5. Metas Financeiras
  sections.push('### METAS FINANCEIRAS');
  const goalHeaders = ['Titulo', 'Valor Atual (R$)', 'Valor Alvo (R$)', 'Progresso (%)', 'Prazo'];
  sections.push(goalHeaders.join(';'));
  data.goals.forEach((g) => {
    const pct = g.targetAmount > 0 ? ((g.currentAmount / g.targetAmount) * 100).toFixed(1) + '%' : '0%';
    sections.push([
      `"${g.title.replace(/"/g, '""')}"`,
      formatVal(g.currentAmount),
      formatVal(g.targetAmount),
      `"${pct}"`,
      `"${g.deadline || 'Sem prazo'}"`,
    ].join(';'));
  });
  sections.push('');

  // 6. Limites de Orçamento
  sections.push('### LIMITES DE ORCAMENTO');
  sections.push(['Teto Mensal Geral (R$)', formatVal(data.budget.monthlyLimit)].join(';'));
  const bHeaders = ['Categoria', 'Limite Mensal (R$)'];
  sections.push(bHeaders.join(';'));
  data.budget.categoryLimits.forEach((cl) => {
    sections.push([
      `"${cl.category.replace(/"/g, '""')}"`,
      formatVal(cl.limit),
    ].join(';'));
  });
  sections.push('');

  // 7. Cartões de Crédito
  sections.push('### CARTOES DE CREDITO');
  const cardHeaders = ['Nome', 'Limite Total (R$)', 'Dia Fechamento', 'Dia Vencimento', 'Digitos'];
  sections.push(cardHeaders.join(';'));
  data.cards.forEach((c) => {
    sections.push([
      `"${c.name.replace(/"/g, '""')}"`,
      formatVal(c.totalLimit),
      c.closingDay,
      c.dueDay,
      `"${c.digits || '----'}"`,
    ].join(';'));
  });

  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + sections.join('\n');
  const encodedUri = encodeURI(csvContent);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', encodedUri);
  const nowIso = now.toISOString().slice(0, 10);
  const suffix = isMasked ? '_privado' : '_completo';
  downloadAnchor.setAttribute('download', `aura_finance_backup_${nowIso}${suffix}.csv`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function exportMonthReportCSV({
  monthLabel,
  income,
  expense,
  saved,
  savingsRate,
  highestExpense,
  topCategory,
  transactions,
}: {
  monthLabel: string;
  income: number;
  expense: number;
  saved: number;
  savingsRate: number;
  highestExpense: string;
  topCategory: string;
  transactions: Transaction[];
}): void {
  const summaryRows = [
    ['RESUMO FINANCEIRO MENSAL', `"${monthLabel}"`],
    ['Total de Receitas (R$)', income.toFixed(2).replace('.', ',')],
    ['Total de Despesas (R$)', expense.toFixed(2).replace('.', ',')],
    ['Resultado Líquido / Economizado (R$)', saved.toFixed(2).replace('.', ',')],
    ['Taxa de Poupança (%)', savingsRate.toFixed(1) + '%'],
    ['Maior Despesa', `"${highestExpense.replace(/"/g, '""')}"`],
    ['Maior Categoria', `"${topCategory.replace(/"/g, '""')}"`],
    ['', ''],
    ['TRANSACOES DETALHADAS DO MES', '', '', '', '', '', ''],
  ];

  const headers = ['Data', 'Nome', 'Tipo', 'Categoria', 'Valor (R$)', 'Forma de Pagamento', 'Status'];
  const txRows = transactions.map((t) => [
    `"${t.date}"`,
    `"${t.name.replace(/"/g, '""')}"`,
    `"${t.type === 'income' ? 'Receita' : 'Despesa'}"`,
    `"${t.category.replace(/"/g, '""')}"`,
    t.amount.toFixed(2).replace('.', ','),
    `"${t.paymentMethod || 'outro'}"`,
    `"${t.status === 'paid' ? 'Pago' : 'Pendente'}"`,
  ]);

  const allLines = [
    ...summaryRows.map((r) => r.join(';')),
    headers.join(';'),
    ...txRows.map((r) => r.join(';')),
  ];

  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + allLines.join('\n');
  const encodedUri = encodeURI(csvContent);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', encodedUri);
  downloadAnchor.setAttribute('download', `aura_finance_resumo_${monthLabel.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export { STORAGE_KEYS };

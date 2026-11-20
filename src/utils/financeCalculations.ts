import {
  Transaction,
  FixedBill,
  Subscription,
  InstallmentPurchase,
  BudgetConfig,
} from '../types/finance';
import { getDaysInMonth } from './formatters';

export interface ForecastCalculationInput {
  currentBalance: number;
  transactions: Transaction[];
  fixedBills: FixedBill[];
  subscriptions: Subscription[];
  installments: InstallmentPurchase[];
  selectedMonth: string; // YYYY-MM
  scenarioMultiplier?: number; // 1.0 = normal, 1.25 = conservador, 0.75 = otimista
}

export interface DetailedMonthForecast {
  currentBalance: number;
  futureIncomes: number;
  futureExpenses: number;
  variableDailyAverage: number;
  remainingDays: number;
  estimatedVariableExpenses: number;
  forecastFinalBalance: number;
  daysElapsed: number;
  totalDaysInMonth: number;
  breakdown: {
    pendingTransactionsIncome: number;
    upcomingRecurringIncomes: number;
    pendingTransactionsExpense: number;
    unpaidFixedBills: number;
    unpaidSubscriptions: number;
    unpaidInstallments: number;
  };
}

/**
 * Calcula a Previsão de Saldo Final do mês de forma robusta e matemática.
 * Fórmula:
 * Saldo Previsto = Saldo Atual + Receitas Futuras - Despesas Futuras - Gastos Variáveis Estimados
 */
export function calculateMonthEndForecast({
  currentBalance,
  transactions,
  fixedBills,
  subscriptions,
  installments,
  selectedMonth,
  scenarioMultiplier = 1.0,
}: ForecastCalculationInput): DetailedMonthForecast {
  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const totalDaysInMonth = getDaysInMonth(year, month);

  const now = new Date();
  const isCurrentActiveMonth =
    now.getFullYear() === year && now.getMonth() + 1 === month;
  const currentDay = now.getDate();

  let daysElapsed = totalDaysInMonth;
  let remainingDays = 0;

  if (isCurrentActiveMonth) {
    daysElapsed = Math.max(1, currentDay);
    remainingDays = Math.max(0, totalDaysInMonth - daysElapsed);
  } else if (new Date(year, month - 1, 1) > now) {
    // Mês futuro
    daysElapsed = 0;
    remainingDays = totalDaysInMonth;
  } else {
    // Mês passado
    daysElapsed = totalDaysInMonth;
    remainingDays = 0;
  }

  // 1. Transações do mês selecionado
  const monthTransactions = transactions.filter((t) =>
    t.date.startsWith(selectedMonth)
  );

  // Receitas pendentes já cadastradas como transação no mês
  const pendingTransactionsIncome = monthTransactions
    .filter((t) => t.type === 'income' && t.status === 'pending')
    .reduce((acc, t) => acc + t.amount, 0);

  // Receitas recorrentes ativas que ainda vão entrar no mês (ex: Salário mensal ainda não lançado no mês)
  let upcomingRecurringIncomes = 0;
  const seenIncomeTemplates = new Set<string>();
  transactions
    .filter((t) => t.type === 'income' && t.isRecurring)
    .forEach((rec) => {
      const normName = rec.name.trim().toLowerCase();
      if (seenIncomeTemplates.has(normName)) return;
      seenIncomeTemplates.add(normName);

      const alreadyInMonth = monthTransactions.some(
        (t) => t.type === 'income' && t.name.trim().toLowerCase() === normName
      );

      if (!alreadyInMonth) {
        const recDay = rec.recurrenceDay || 5;
        if (!isCurrentActiveMonth || recDay >= currentDay) {
          upcomingRecurringIncomes += rec.amount;
        }
      }
    });

  // Despesas pendentes já cadastradas como transação no mês
  const pendingTransactionsExpense = monthTransactions
    .filter((t) => t.type === 'expense' && t.status === 'pending')
    .reduce((acc, t) => acc + t.amount, 0);

  // 2. Contas Fixas não pagas no mês (evitando duplicação com transações pendentes)
  let unpaidFixedBills = 0;
  fixedBills.forEach((bill) => {
    if (!bill.isActive) return;
    const isPaidInMonth = bill.paidMonths.includes(selectedMonth);
    if (!isPaidInMonth) {
      // Verificar se já existe transação pendente com mesmo nome
      const alreadyInTransactions = monthTransactions.some(
        (t) =>
          t.type === 'expense' &&
          t.status === 'pending' &&
          t.name.toLowerCase().includes(bill.name.toLowerCase())
      );
      if (!alreadyInTransactions) {
        unpaidFixedBills += bill.amount;
      }
    }
  });

  // 3. Assinaturas ativas no mês (evitando duplicação)
  let unpaidSubscriptions = 0;
  subscriptions.forEach((sub) => {
    if (!sub.isActive) return;
    if (sub.nextBillingDate.startsWith(selectedMonth)) {
      const alreadyInTransactions = monthTransactions.some(
        (t) =>
          t.type === 'expense' &&
          t.name.toLowerCase().includes(sub.name.toLowerCase())
      );
      if (!alreadyInTransactions) {
        unpaidSubscriptions += sub.amount;
      }
    }
  });

  // 4. Parcelas do mês (evitando duplicação)
  let unpaidInstallments = 0;
  installments.forEach((inst) => {
    if (inst.currentInstallment <= inst.totalInstallments) {
      const alreadyInTransactions = monthTransactions.some(
        (t) =>
          t.type === 'expense' &&
          t.name.toLowerCase().includes(inst.name.toLowerCase())
      );
      if (!alreadyInTransactions) {
        unpaidInstallments += inst.installmentAmount;
      }
    }
  });

  // Total de receitas futuras garantidas (pendentes + recorrências ativas previstas)
  const futureIncomes = pendingTransactionsIncome + upcomingRecurringIncomes;

  // Total de despesas futuras fixas / agendadas
  const futureExpenses =
    pendingTransactionsExpense +
    unpaidFixedBills +
    unpaidSubscriptions +
    unpaidInstallments;

  // 5. Cálculo dos gastos variáveis diários realizados
  const paidVariableExpenses = monthTransactions
    .filter(
      (t) =>
        t.type === 'expense' &&
        t.status === 'paid' &&
        !t.isRecurring &&
        !t.isInstallment
    )
    .reduce((acc, t) => acc + t.amount, 0);

  // Média diária de gastos variáveis
  const variableDailyAverage =
    daysElapsed > 0 ? paidVariableExpenses / daysElapsed : 0;

  // Estimativa de gastos variáveis restantes (com multiplicador de cenário)
  const estimatedVariableExpenses =
    variableDailyAverage * remainingDays * scenarioMultiplier;

  // Saldo final estimado
  const forecastFinalBalance =
    currentBalance +
    futureIncomes -
    futureExpenses -
    estimatedVariableExpenses;

  return {
    currentBalance,
    futureIncomes,
    futureExpenses,
    variableDailyAverage,
    remainingDays,
    estimatedVariableExpenses,
    forecastFinalBalance,
    daysElapsed,
    totalDaysInMonth,
    breakdown: {
      pendingTransactionsIncome,
      upcomingRecurringIncomes,
      pendingTransactionsExpense,
      unpaidFixedBills,
      unpaidSubscriptions,
      unpaidInstallments,
    },
  };
}

import React, { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  PiggyBank,
  PieChart,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  AlertTriangle,
  CreditCard,
  Target,
  ChevronRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  formatBRL,
  formatDateBR,
  formatPercentage,
  formatSimplePercentage,
  getMonthShortLabel,
} from '../../utils/formatters';
import {
  IncomeExpenseBarChart,
  BalanceEvolutionLineChart,
  CategoryDonutChart,
  CategoryShare,
} from '../charts/InteractiveCharts';
import { MonthlySpendingTrendChart } from '../charts/MonthlySpendingTrendChart';
import { PageId } from '../layout/Sidebar';
import { Transaction } from '../../types/finance';
import { TransactionModal } from '../modals/TransactionModal';
import { UpcomingAlertBanner } from '../notifications/UpcomingAlertBanner';
import { SmartInsightPanel } from '../dashboard/SmartInsightPanel';

interface DashboardPageProps {
  onNavigatePage: (page: PageId) => void;
  onOpenQuickAdd: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigatePage, onOpenQuickAdd }) => {
  const {
    summary,
    transactions,
    fixedBills,
    goals,
    budget,
    selectedMonth,
    settings,
    categories,
    updateTransaction,
  } = useFinance();

  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Filter transactions for selected month
  const monthTransactions = transactions.filter((t) => t.date.startsWith(selectedMonth));

  // Category shares for donut chart
  const categoryTotals: Record<string, number> = {};
  let totalExpensesInMonth = 0;

  monthTransactions.forEach((tx) => {
    if (tx.type === 'expense') {
      categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
      totalExpensesInMonth += tx.amount;
    }
  });

  const categoryShareData: CategoryShare[] = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([catName, amount]) => {
      const catObj = categories.find((c) => c.name === catName);
      return {
        category: catName,
        amount,
        percentage: totalExpensesInMonth > 0 ? (amount / totalExpensesInMonth) * 100 : 0,
        color: catObj?.color || '#F43F5E',
      };
    });

  // Calculate monthly trend data (last 5 months including selected)
  const [yStr, mStr] = selectedMonth.split('-');
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10);

  const monthsToAnalyze: { key: string; label: string }[] = [];
  for (let i = 4; i >= 0; i--) {
    let targetM = m - i;
    let targetY = y;
    while (targetM <= 0) {
      targetM += 12;
      targetY -= 1;
    }
    const key = `${targetY}-${String(targetM).padStart(2, '0')}`;
    monthsToAnalyze.push({
      key,
      label: `${getMonthShortLabel(targetM - 1)} ${targetY}`,
    });
  }

  let runningBalance = 0;
  const monthlyTrendData = monthsToAnalyze.map(({ key, label }) => {
    const txsInM = transactions.filter((t) => t.date.startsWith(key));
    let inc = 0;
    let exp = 0;
    txsInM.forEach((t) => {
      if (t.type === 'income') inc += t.amount;
      else exp += t.amount;
    });
    const saved = inc - exp;
    runningBalance += saved;
    return {
      monthKey: key,
      label,
      income: inc,
      expense: exp,
      saved,
      balance: runningBalance,
    };
  });

  // Financial Health Score calculation
  // Factors: savings rate, budget usage, debt/installments
  let healthScore = 85;
  let healthLabel = 'Excelente';
  let healthColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';

  if (summary.savingsRate < 0) {
    healthScore = 35;
    healthLabel = 'Crítico (Gastando mais do que ganha)';
    healthColor = 'text-rose-400 bg-rose-500/10 border-rose-500/20';
  } else if (summary.savingsRate < 10) {
    healthScore = 55;
    healthLabel = 'Atenção (Margem de economia baixa)';
    healthColor = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
  } else if (summary.savingsRate < 25) {
    healthScore = 75;
    healthLabel = 'Saudável (Boa gestão)';
    healthColor = 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20';
  }

  // Budget % used
  const budgetPercentUsed =
    budget.monthlyLimit > 0 ? (summary.monthExpense / budget.monthlyLimit) * 100 : 0;

  // Upcoming bills
  const now = new Date();
  const currentDay = now.getDate();
  const upcomingBills = fixedBills.filter((bill) => {
    if (!bill.isActive) return false;
    const isPaid = bill.paidMonths.includes(selectedMonth);
    return !isPaid;
  });

  return (
    <div className="space-y-6">
      {/* Visual Alert Banner for items due in next 3 days */}
      <UpcomingAlertBanner onNavigateToBills={() => onNavigatePage('fixed-bills')} />

      {/* Financial Health Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-subtle border border-accent-subtle flex items-center justify-center text-accent shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-neutral-200">
                Índice de Saúde Financeira
              </span>
              <span className="text-xs text-slate-400 dark:text-neutral-600">·</span>
              <span className={`text-xs font-semibold tabular-nums ${
                healthScore >= 80
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : healthScore >= 55
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}>
                {healthScore}/100 ({healthLabel})
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Taxa de economia em {summary.savingsRate.toFixed(1)}% e gastos médios de{' '}
              <span className="font-mono tabular-nums text-slate-800 dark:text-neutral-300 font-semibold">
                {formatBRL(summary.dailyAverageExpense, settings.privacyMode)}/dia
              </span>
              .
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigatePage('analytics')}
          className="text-xs font-semibold text-accent hover:opacity-80 flex items-center gap-1 self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Ver Análise Detalhada</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* 6 TOP KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* CARD 1: SALDO ATUAL */}
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-neutral-400 mb-2">
            <span className="text-[11px] font-semibold tracking-tight">Saldo Atual</span>
            <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 tracking-tight">
              {formatBRL(summary.currentBalance, settings.privacyMode)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1">Saldo líquido acumulado</div>
          </div>
        </div>

        {/* CARD 2: RECEITAS DO MÊS */}
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-neutral-400 mb-2">
            <span className="text-[11px] font-semibold tracking-tight">Receitas do Mês</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 tracking-tight">
              {formatBRL(summary.monthIncome, settings.privacyMode)}
            </div>
            <div className="flex items-center gap-1 text-[11px] mt-1">
              {summary.incomeComparison >= 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center font-mono tabular-nums font-medium">
                  <ArrowUpRight className="w-3 h-3" />
                  {formatPercentage(summary.incomeComparison)}
                </span>
              ) : (
                <span className="text-rose-600 dark:text-rose-400 flex items-center font-mono tabular-nums font-medium">
                  <ArrowDownRight className="w-3 h-3" />
                  {formatPercentage(summary.incomeComparison)}
                </span>
              )}
              <span className="text-slate-500 dark:text-neutral-400">vs mês anterior</span>
            </div>
          </div>
        </div>

        {/* CARD 3: DESPESAS DO MÊS */}
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-neutral-400 mb-2">
            <span className="text-[11px] font-semibold tracking-tight">Despesas do Mês</span>
            <TrendingDown className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div>
            <div className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 tracking-tight">
              {formatBRL(summary.monthExpense, settings.privacyMode)}
            </div>
            <div className="flex items-center gap-1 text-[11px] mt-1">
              {summary.expenseComparison <= 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center font-mono tabular-nums font-medium">
                  <ArrowDownRight className="w-3 h-3" />
                  {formatPercentage(summary.expenseComparison)}
                </span>
              ) : (
                <span className="text-rose-600 dark:text-rose-400 flex items-center font-mono tabular-nums font-medium">
                  <ArrowUpRight className="w-3 h-3" />
                  {formatPercentage(summary.expenseComparison)}
                </span>
              )}
              <span className="text-slate-500 dark:text-neutral-400">vs mês anterior</span>
            </div>
          </div>
        </div>

        {/* CARD 4: ECONOMIZADO */}
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-neutral-400 mb-2">
            <span className="text-[11px] font-semibold tracking-tight">Economizado</span>
            <PiggyBank className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 tracking-tight">
              {formatBRL(summary.monthSaved, settings.privacyMode)}
            </div>
            <div className="text-[11px] text-cyan-600 dark:text-cyan-400 font-mono tabular-nums font-medium mt-1">
              {formatSimplePercentage(summary.savingsRate)} da renda
            </div>
          </div>
        </div>

        {/* CARD 5: ORÇAMENTO DISPONÍVEL */}
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-neutral-400 mb-2">
            <span className="text-[11px] font-semibold tracking-tight">Orçamento Disp.</span>
            <PieChart className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 tracking-tight">
              {formatBRL(summary.availableBudget, settings.privacyMode)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-neutral-400 font-mono tabular-nums mt-1">
              {budgetPercentUsed.toFixed(0)}% de {formatBRL(budget.monthlyLimit, settings.privacyMode)}
            </div>
          </div>
        </div>

        {/* CARD 6: PREVISÃO FINAL DO MÊS */}
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-neutral-400 mb-2">
            <span className="text-[11px] font-semibold tracking-tight">Previsão Fim Mês</span>
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 tracking-tight">
              {formatBRL(summary.monthForecastBalance, settings.privacyMode)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1">
              {summary.remainingDaysInMonth} dias restantes
            </div>
          </div>
        </div>
      </div>

      {/* Smart Insight AI Panel */}
      <SmartInsightPanel />

      {/* Monthly Spending Trend Line Chart (Recharts) */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-neutral-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Tendência Mensal de Gastos
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Acompanhamento da curva de despesas, receitas e capacidade de poupança ao longo dos meses
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigatePage('analytics')}
            className="text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-accent transition-colors self-start sm:self-auto cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>Ver Métricas Detalhadas</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <MonthlySpendingTrendChart
          data={monthlyTrendData}
          budgetMonthlyLimit={budget.monthlyLimit}
        />
      </div>

      {/* CHARTS GRID: Receitas x Despesas and Gastos por Categoria */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart: Receitas x Despesas */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Receitas x Despesas por Mês
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">Comparativo histórico recente</p>
            </div>
            <button
              onClick={() => onNavigatePage('reports')}
              className="text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-accent transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Ver relatório anual →
            </button>
          </div>
          <IncomeExpenseBarChart data={monthlyTrendData} />
        </div>

        {/* Donut Chart: Gastos por Categoria */}
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Gastos por Categoria
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">Distribuição do mês atual</p>
            </div>
            <button
              onClick={() => onNavigatePage('expenses')}
              className="text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-accent transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Detalhar →
            </button>
          </div>
          <CategoryDonutChart data={categoryShareData} />
        </div>
      </div>

      {/* SECOND ROW: Saldo Acumulado & Previsão do Final do Mês Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Chart: Evolução do Saldo */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Evolução do Saldo Acumulado
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">Curva de liquidez financeira</p>
            </div>
            <button
              onClick={() => onNavigatePage('forecasts')}
              className="text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-accent cursor-pointer whitespace-nowrap shrink-0"
            >
              Projeções futuras →
            </button>
          </div>
          <BalanceEvolutionLineChart data={monthlyTrendData} />
        </div>

        {/* Calculation Card: PREVISÃO FINAL DO MÊS (Step-by-step breakdown) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Cálculo de Previsão do Mês
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mb-4">
              Estimativa matemática com base na média diária e lançamentos agendados:
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
                <span className="text-slate-600 dark:text-neutral-400">Saldo Atual</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-neutral-200">
                  {formatBRL(summary.currentBalance, settings.privacyMode)}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
                <span className="text-emerald-600 dark:text-emerald-400">+ Receitas Pendentes</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  +
                  {formatBRL(
                    monthTransactions
                      .filter((t) => t.type === 'income' && t.status === 'pending')
                      .reduce((acc, c) => acc + c.amount, 0),
                    settings.privacyMode
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
                <span className="text-rose-600 dark:text-rose-400">- Despesas Agendadas</span>
                <span className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                  -
                  {formatBRL(
                    monthTransactions
                      .filter((t) => t.type === 'expense' && t.status === 'pending')
                      .reduce((acc, c) => acc + c.amount, 0),
                    settings.privacyMode
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
                <span className="text-amber-600 dark:text-amber-400">- Estimativa Gastos Variáveis</span>
                <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                  -
                  {formatBRL(
                    summary.dailyAverageExpense * summary.remainingDaysInMonth,
                    settings.privacyMode
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-neutral-200">
                Saldo Previsto no Final:
              </span>
              <span className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatBRL(summary.monthForecastBalance, settings.privacyMode)}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-neutral-500 block mt-1">
              * Estimativa sujeita à variação dos gastos diários restantes.
            </span>
          </div>
        </div>
      </div>

      {/* THIRD ROW: Contas Próximas & Metas Ativas & Lançamentos Recentes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contas Próximas do Vencimento */}
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Contas a Pagar no Mês
              </h3>
            </div>
            <button
              onClick={() => onNavigatePage('fixed-bills')}
              className="text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-accent cursor-pointer whitespace-nowrap shrink-0"
            >
              Ver todas ({fixedBills.length})
            </button>
          </div>

          {upcomingBills.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-neutral-400">
              Todas as contas deste mês já foram pagas!
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingBills.slice(0, 4).map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800/80"
                >
                  <div className="truncate pr-2">
                    <div className="text-xs font-semibold text-slate-900 dark:text-neutral-200 truncate">
                      {bill.name}
                    </div>
                    <div className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>Vencimento dia {bill.dueDay}</span>
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-neutral-100 shrink-0">
                    {formatBRL(bill.amount, settings.privacyMode)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Metas Financeiras (Progresso rápido) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Metas Financeiras</h3>
            </div>
            <button
              onClick={() => onNavigatePage('goals')}
              className="text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-accent cursor-pointer whitespace-nowrap shrink-0"
            >
              Gerenciar →
            </button>
          </div>

          {goals.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-neutral-400">
              Nenhuma meta cadastrada ainda.
            </div>
          ) : (
            <div className="space-y-3.5">
              {goals.slice(0, 3).map((goal) => {
                const percent = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100);
                return (
                  <div key={goal.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-neutral-200 truncate">
                        {goal.title}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                        {percent.toFixed(0)}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                      <span>{formatBRL(goal.currentAmount, settings.privacyMode)}</span>
                      <span>de {formatBRL(goal.targetAmount, settings.privacyMode)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Últimas Transações */}
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Transações Recentes</h3>
            <button
              onClick={() => onNavigatePage('transactions')}
              className="text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-accent cursor-pointer whitespace-nowrap shrink-0"
            >
              Extrato completo →
            </button>
          </div>

          {monthTransactions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-neutral-400">
              Nenhuma transação no mês selecionado.
            </div>
          ) : (
            <div className="space-y-2">
              {monthTransactions.slice(0, 4).map((tx) => (
                <div
                  key={tx.id}
                  onClick={() => {
                    setTxToEdit(tx);
                    setModalOpen(true);
                  }}
                  className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
                >
                  <div className="truncate pr-2">
                    <div className="text-xs font-semibold text-slate-900 dark:text-neutral-200 truncate">
                      {tx.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-neutral-400">
                      {formatDateBR(tx.date)} · {tx.category}
                    </div>
                  </div>
                  <div
                    className={`font-mono tabular-nums text-xs font-bold shrink-0 ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-800 dark:text-neutral-200'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatBRL(tx.amount, settings.privacyMode)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transaction Edit Modal */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setTxToEdit(null);
        }}
        transactionToEdit={txToEdit}
      />
    </div>
  );
};

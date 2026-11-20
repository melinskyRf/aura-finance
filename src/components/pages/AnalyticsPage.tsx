import React from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Sparkles,
  PieChart,
  Percent,
  Calendar,
  AlertCircle,
  Lightbulb,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  formatBRL,
  formatPercentage,
  formatSimplePercentage,
  getMonthShortLabel,
  getMonthYearLabel,
} from '../../utils/formatters';
import {
  MonthlySavingsBarChart,
  CategoryDonutChart,
  CategoryShare,
} from '../charts/InteractiveCharts';

export const AnalyticsPage: React.FC = () => {
  const { summary, transactions, subscriptions, selectedMonth, settings, categories } = useFinance();

  const monthTxs = transactions.filter((t) => t.date.startsWith(selectedMonth));

  // Category breakdown
  const categoryTotals: Record<string, number> = {};
  const dayTotals: Record<string, number> = {};
  let totalExpenses = 0;
  let highestExpenseTx = { name: '', amount: 0 };

  monthTxs.forEach((t) => {
    if (t.type === 'expense') {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
      dayTotals[t.date] = (dayTotals[t.date] || 0) + t.amount;
      totalExpenses += t.amount;
      if (t.amount > highestExpenseTx.amount) {
        highestExpenseTx = { name: t.name, amount: t.amount };
      }
    }
  });

  // Top category
  let topCategory = { name: 'Nenhuma', amount: 0 };
  Object.entries(categoryTotals).forEach(([name, amount]) => {
    if (amount > topCategory.amount) {
      topCategory = { name, amount };
    }
  });

  // Day with highest expense
  let highestExpenseDay = { date: '', amount: 0 };
  Object.entries(dayTotals).forEach(([date, amount]) => {
    if (amount > highestExpenseDay.amount) {
      highestExpenseDay = { date, amount };
    }
  });

  // Subscriptions share of income
  const activeSubsMonthly = subscriptions
    .filter((s) => s.isActive)
    .reduce((acc, s) => acc + (s.billingFrequency === 'monthly' ? s.amount : s.amount / 12), 0);
  const subsSharePercent =
    summary.monthIncome > 0 ? (activeSubsMonthly / summary.monthIncome) * 100 : 0;

  // Historical Monthly Savings (last 5 months)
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

  let totalHistoricalExpenses = 0;
  let totalHistoricalIncomes = 0;
  const savingsTrendData = monthsToAnalyze.map(({ key, label }) => {
    const txsInM = transactions.filter((t) => t.date.startsWith(key));
    let inc = 0;
    let exp = 0;
    txsInM.forEach((t) => {
      if (t.type === 'income') inc += t.amount;
      else exp += t.amount;
    });
    totalHistoricalIncomes += inc;
    totalHistoricalExpenses += exp;
    return {
      monthKey: key,
      label,
      income: inc,
      expense: exp,
      saved: inc - exp,
      balance: 0,
    };
  });

  const avgMonthlyExpenses = totalHistoricalExpenses / (monthsToAnalyze.length || 1);
  const avgMonthlyIncomes = totalHistoricalIncomes / (monthsToAnalyze.length || 1);

  // Category shares for donut chart
  const categoryShareData: CategoryShare[] = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([catName, amount]) => {
      const catObj = categories.find((c) => c.name === catName);
      return {
        category: catName,
        amount,
        percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
        color: catObj?.color || '#F43F5E',
      };
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Análise Financeira & Indicadores</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Diagnóstico comportamental e métricas estatísticas geradas a partir de dados reais
          </p>
        </div>
        <span className="text-xs text-slate-500 dark:text-neutral-400 font-mono tabular-nums">
          Período: {getMonthYearLabel(selectedMonth)}
        </span>
      </div>

      {/* AUTOMATIC INSIGHTS CARDS (As requested by brief) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Insight 1: Maior Categoria */}
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-start gap-3 surface-card">
          <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Maior Categoria de Gastos</span>
            <p className="text-xs text-slate-600 dark:text-neutral-300 mt-1">
              <strong className="text-rose-600 dark:text-rose-400">{topCategory.name}</strong> foi sua maior categoria de gastos este mês, totalizando{' '}
              <span className="font-mono tabular-nums text-slate-900 dark:text-neutral-100 font-semibold">
                {formatBRL(topCategory.amount, settings.privacyMode)}
              </span>
              .
            </p>
          </div>
        </div>

        {/* Insight 2: Comparação com mês anterior */}
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-start gap-3 surface-card">
          <div className="w-9 h-9 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
            <ArrowUpDownIcon className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Variação Mensal de Gastos</span>
            <p className="text-xs text-slate-600 dark:text-neutral-300 mt-1">
              Seus gastos{' '}
              {summary.expenseComparison <= 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                  diminuíram {Math.abs(summary.expenseComparison).toFixed(1)}%
                </span>
              ) : (
                <span className="text-rose-600 dark:text-rose-400 font-semibold tabular-nums">
                  aumentaram {summary.expenseComparison.toFixed(1)}%
                </span>
              )}{' '}
              comparados ao mês anterior.
            </p>
          </div>
        </div>

        {/* Insight 3: Taxa de Economia */}
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-start gap-3 surface-card">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Percent className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Capacidade de Poupança</span>
            <p className="text-xs text-slate-600 dark:text-neutral-300 mt-1">
              Você economizou{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                {summary.savingsRate.toFixed(1)}%
              </strong>{' '}
              da sua renda neste mês, guardando{' '}
              <span className="font-mono tabular-nums text-slate-900 dark:text-neutral-100 font-semibold">
                {formatBRL(summary.monthSaved, settings.privacyMode)}
              </span>
              .
            </p>
          </div>
        </div>

        {/* Insight 4: Média Diária */}
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-start gap-3 surface-card">
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Velocidade de Gasto</span>
            <p className="text-xs text-slate-600 dark:text-neutral-300 mt-1">
              Você está gastando aproximadamente{' '}
              <strong className="text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                {formatBRL(summary.dailyAverageExpense, settings.privacyMode)}
              </strong>{' '}
              por dia neste mês.
            </p>
          </div>
        </div>

        {/* Insight 5: Fechamento Previsto */}
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-start gap-3 surface-card">
          <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Ritmo de Encerramento</span>
            <p className="text-xs text-slate-600 dark:text-neutral-300 mt-1">
              Mantendo esse ritmo de consumo, você terminará o mês com aproximadamente{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                {formatBRL(summary.monthForecastBalance, settings.privacyMode)}
              </strong>
              .
            </p>
          </div>
        </div>

        {/* Insight 6: Assinaturas vs Renda */}
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-start gap-3 surface-card">
          <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Impacto de Serviços</span>
            <p className="text-xs text-slate-600 dark:text-neutral-300 mt-1">
              Sua despesa com assinaturas representa{' '}
              <strong className="text-purple-600 dark:text-purple-400 font-mono tabular-nums">
                {subsSharePercent.toFixed(1)}%
              </strong>{' '}
              da sua renda mensal ({formatBRL(activeSubsMonthly, settings.privacyMode)}/mês).
            </p>
          </div>
        </div>
      </div>

      {/* DETAILED INDICATORS GRID (As requested by brief) */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-4 surface-card">
        <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">Indicadores Estatísticos de Performance</h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Taxa de Economia</span>
            <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {formatSimplePercentage(summary.savingsRate)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">(Economia ÷ Receita × 100)</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Taxa de Gastos</span>
            <div className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
              {formatSimplePercentage(summary.expenseRate)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">(Despesas ÷ Receita × 100)</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Média Gastos por Dia</span>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
              {formatBRL(summary.dailyAverageExpense, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">Despesas ÷ dias decorridos</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Média Mensal de Gastos</span>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
              {formatBRL(avgMonthlyExpenses, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">Média histórica calculada</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Média Mensal de Receitas</span>
            <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {formatBRL(avgMonthlyIncomes, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">Média histórica calculada</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Maior Despesa do Mês</span>
            <div className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1 truncate">
              {formatBRL(highestExpenseTx.amount, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-500 dark:text-neutral-400 truncate block">
              {highestExpenseTx.name || 'Nenhuma'}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Dia com Maior Gasto</span>
            <div className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
              {highestExpenseDay.date ? highestExpenseDay.date.split('-')[2] : '--'}
            </div>
            <span className="text-[10px] text-slate-500 dark:text-neutral-400 block font-mono tabular-nums">
              {formatBRL(highestExpenseDay.amount, settings.privacyMode)}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Saldo Médio Mensal</span>
            <div className="text-lg font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
              {formatBRL(summary.currentBalance, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">Liquidez disponível</span>
          </div>
        </div>
      </div>

      {/* CHARTS: Economia Mensal & Donut Categorias */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100 mb-1">Economia Mensal Líquida</h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mb-4">Volume poupado mês a mês</p>
          <MonthlySavingsBarChart data={savingsTrendData} />
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100 mb-1">Distribuição de Gastos</h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mb-4">Composição percentual das despesas</p>
          <CategoryDonutChart data={categoryShareData} />
        </div>
      </div>
    </div>
  );
};

function ArrowUpDownIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m21 16-4 4-4-4" />
      <path d="M17 20V4" />
      <path d="m3 8 4-4 4 4" />
      <path d="M7 4v16" />
    </svg>
  );
}

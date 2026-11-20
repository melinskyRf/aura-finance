import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { TrendingDown, TrendingUp, Sparkles, ShieldCheck, AlertCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatBRL } from '../../utils/formatters';

export interface MonthlyTrendItem {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  saved: number;
  balance: number;
}

interface MonthlySpendingTrendChartProps {
  data: MonthlyTrendItem[];
  budgetMonthlyLimit?: number;
}

export const MonthlySpendingTrendChart: React.FC<MonthlySpendingTrendChartProps> = ({
  data,
  budgetMonthlyLimit = 0,
}) => {
  const { settings } = useFinance();
  const [viewMode, setViewMode] = useState<'both' | 'expense_only' | 'net_savings'>('both');

  // Calculations for Financial Health Overview
  const trendAnalysis = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        trendPct: 0,
        trendDirection: 'neutral',
        avgExpense: 0,
        highestExpense: 0,
        lowestExpense: 0,
        savingsRateAvg: 0,
      };
    }

    const expenses = data.map((d) => d.expense);
    const avgExpense = Math.round(expenses.reduce((a, b) => a + b, 0) / expenses.length);
    const highestExpense = Math.max(...expenses);
    const lowestExpense = Math.min(...expenses);

    // Compare last month with the previous one
    let trendPct = 0;
    let trendDirection: 'down' | 'up' | 'neutral' = 'neutral';

    if (data.length >= 2) {
      const current = data[data.length - 1].expense;
      const prev = data[data.length - 2].expense;
      if (prev > 0) {
        trendPct = ((current - prev) / prev) * 100;
        if (trendPct < -2) trendDirection = 'down'; // Spending dropped -> Healthy
        else if (trendPct > 2) trendDirection = 'up'; // Spending rose -> Warning
        else trendDirection = 'neutral';
      }
    }

    const totalIncome = data.reduce((acc, d) => acc + d.income, 0);
    const totalSaved = data.reduce((acc, d) => acc + d.saved, 0);
    const savingsRateAvg = totalIncome > 0 ? (totalSaved / totalIncome) * 100 : 0;

    return {
      trendPct,
      trendDirection,
      avgExpense,
      highestExpense,
      lowestExpense,
      savingsRateAvg,
    };
  }, [data]);

  // Transform data for Recharts chart format
  const chartData = useMemo(() => {
    return data.map((d) => ({
      ...d,
      shortLabel: d.label.split(' ')[0],
      budgetLimit: budgetMonthlyLimit > 0 ? budgetMonthlyLimit : undefined,
    }));
  }, [data, budgetMonthlyLimit]);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-500 dark:text-neutral-400">
        Nenhum histórico disponível para calcular a curva de gastos.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Overview Metric Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              trendAnalysis.trendDirection === 'down'
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                : trendAnalysis.trendDirection === 'up'
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
            }`}
          >
            {trendAnalysis.trendDirection === 'down' ? (
              <TrendingDown className="w-5 h-5" />
            ) : trendAnalysis.trendDirection === 'up' ? (
              <TrendingUp className="w-5 h-5" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-900 dark:text-neutral-200">
                {trendAnalysis.trendDirection === 'down'
                  ? 'Tendência Positiva: Gastos em Queda'
                  : trendAnalysis.trendDirection === 'up'
                  ? 'Atenção: Curva de Gastos em Alta'
                  : 'Curva de Gastos Estável'}
              </span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md flex items-center font-mono tabular-nums ${
                  trendAnalysis.trendDirection === 'down'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : trendAnalysis.trendDirection === 'up'
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {trendAnalysis.trendDirection === 'down' && <ArrowDownRight className="w-3 h-3 mr-0.5" />}
                {trendAnalysis.trendDirection === 'up' && <ArrowUpRight className="w-3 h-3 mr-0.5" />}
                {trendAnalysis.trendPct > 0 ? `+${trendAnalysis.trendPct.toFixed(1)}%` : `${trendAnalysis.trendPct.toFixed(1)}%`} vs anterior
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
              Média mensal de despesas em{' '}
              <span className="font-mono tabular-nums text-slate-800 dark:text-neutral-200 font-semibold">
                {formatBRL(trendAnalysis.avgExpense, settings.privacyMode)}
              </span>{' '}
              · Taxa média de poupança em{' '}
              <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                {trendAnalysis.savingsRateAvg.toFixed(0)}%
              </span>
            </p>
          </div>
        </div>

        {/* View mode toggle pills */}
        <div className="flex items-center bg-white dark:bg-neutral-900 p-1 rounded-lg border border-slate-200 dark:border-neutral-800 text-[11px]">
          <button
            onClick={() => setViewMode('both')}
            className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              viewMode === 'both'
                ? 'bg-slate-900 text-white dark:bg-neutral-800 dark:text-neutral-100 shadow-xs'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
            }`}
          >
            Receitas x Despesas
          </button>
          <button
            onClick={() => setViewMode('expense_only')}
            className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              viewMode === 'expense_only'
                ? 'bg-slate-900 text-white dark:bg-neutral-800 dark:text-neutral-100 shadow-xs'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
            }`}
          >
            Apenas Gastos
          </button>
          <button
            onClick={() => setViewMode('net_savings')}
            className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              viewMode === 'net_savings'
                ? 'bg-slate-900 text-white dark:bg-neutral-800 dark:text-neutral-100 shadow-xs'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
            }`}
          >
            Poupança Líquida
          </button>
        </div>
      </div>

      {/* Recharts Container */}
      <div className="w-full h-64 sm:h-72 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
          >
            <defs>
              <linearGradient id="expenseTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="incomeTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="savedTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.22)" vertical={false} />

            <XAxis
              dataKey="shortLabel"
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: 'rgba(148, 163, 184, 0.28)' }}
            />

            <YAxis
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) => {
                if (settings.privacyMode) return '••••';
                if (val >= 1000) return `R$${(val / 1000).toFixed(0)}k`;
                return `R$${val}`;
              }}
            />

            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as MonthlyTrendItem & { budgetLimit?: number };
                  return (
                    <div className="p-3 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-slate-200 dark:border-neutral-700/80 rounded-xl shadow-2xl text-xs space-y-1.5 min-w-[190px]">
                      <div className="font-bold text-slate-900 dark:text-neutral-200 border-b border-slate-200 dark:border-neutral-800 pb-1 flex items-center justify-between">
                        <span>{item.label}</span>
                        <span className="text-[10px] text-slate-500 dark:text-neutral-400 font-normal">Saúde Mensal</span>
                      </div>
                      <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          Despesas:
                        </span>
                        <span className="font-mono tabular-nums font-bold">
                          {formatBRL(item.expense, settings.privacyMode)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          Receitas:
                        </span>
                        <span className="font-mono tabular-nums font-bold">
                          {formatBRL(item.income, settings.privacyMode)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-cyan-600 dark:text-cyan-400 pt-1 border-t border-slate-200 dark:border-neutral-800/80">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-cyan-500" />
                          Poupança Líquida:
                        </span>
                        <span className="font-mono tabular-nums font-bold">
                          {formatBRL(item.saved, settings.privacyMode)}
                        </span>
                      </div>
                      {item.budgetLimit && (
                        <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 text-[11px]">
                          <span>Teto Orçamento:</span>
                          <span className="font-mono tabular-nums">
                            {formatBRL(item.budgetLimit, settings.privacyMode)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />

            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              wrapperStyle={{ paddingBottom: '12px', fontSize: '11px' }}
              formatter={(value) => {
                if (value === 'expense') return <span className="text-slate-600 dark:text-neutral-300">Despesas (Gastos)</span>;
                if (value === 'income') return <span className="text-slate-600 dark:text-neutral-300">Receitas</span>;
                if (value === 'saved') return <span className="text-slate-600 dark:text-neutral-300">Poupança Líquida</span>;
                if (value === 'budgetLimit') return <span className="text-amber-600 dark:text-amber-400">Teto Orçamento</span>;
                return value;
              }}
            />

            {/* Optional Budget Limit Reference Line */}
            {budgetMonthlyLimit > 0 && viewMode !== 'net_savings' && (
              <ReferenceLine
                y={budgetMonthlyLimit}
                stroke="#F59E0B"
                strokeDasharray="4 4"
                label={{
                  value: 'Limite Mensal',
                  fill: '#F59E0B',
                  fontSize: 10,
                  position: 'insideTopRight',
                }}
              />
            )}

            {/* Average Expense Line */}
            {trendAnalysis.avgExpense > 0 && viewMode === 'expense_only' && (
              <ReferenceLine
                y={trendAnalysis.avgExpense}
                stroke="#94A3B8"
                strokeDasharray="3 3"
                label={{
                  value: 'Média de Gastos',
                  fill: '#94A3B8',
                  fontSize: 10,
                  position: 'insideBottomRight',
                }}
              />
            )}

            {/* View: Both (Receitas e Despesas) */}
            {viewMode === 'both' && (
              <>
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="#10B981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#incomeTrendGrad)"
                  dot={{ r: 3, fill: '#10B981' }}
                  activeDot={{ r: 6, stroke: '#10B981', strokeWidth: 2, fill: '#052E16' }}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  stroke="#F43F5E"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#expenseTrendGrad)"
                  dot={{ r: 3.5, fill: '#F43F5E' }}
                  activeDot={{ r: 6, stroke: '#F43F5E', strokeWidth: 2, fill: '#4C0519' }}
                />
              </>
            )}

            {/* View: Expense Only with Trend Curve */}
            {viewMode === 'expense_only' && (
              <Area
                type="monotone"
                dataKey="expense"
                stroke="#F43F5E"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#expenseTrendGrad)"
                dot={{ r: 4, fill: '#F43F5E', stroke: '#FFFFFF', strokeWidth: 2 }}
                activeDot={{ r: 7, stroke: '#F43F5E', strokeWidth: 2, fill: '#4C0519' }}
              />
            )}

            {/* View: Net Savings / Capital Acumulado */}
            {viewMode === 'net_savings' && (
              <Area
                type="monotone"
                dataKey="saved"
                stroke="#06B6D4"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#savedTrendGrad)"
                dot={{ r: 3.5, fill: '#06B6D4' }}
                activeDot={{ r: 6, stroke: '#06B6D4', strokeWidth: 2, fill: '#083344' }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

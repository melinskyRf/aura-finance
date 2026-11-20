import React, { useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  Calculator,
  ShieldCheck,
  Zap,
  Info,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatBRL, getMonthShortLabel, getMonthYearLabel } from '../../utils/formatters';
import { ForecastPoint, ForecastProjectionChart } from '../charts/InteractiveCharts';
import { calculateMonthEndForecast } from '../../utils/financeCalculations';

type Scenario = 'conservative' | 'normal' | 'optimistic';

export const ForecastsPage: React.FC = () => {
  const { summary, transactions, fixedBills, subscriptions, installments, selectedMonth, settings } = useFinance();

  const [scenario, setScenario] = useState<Scenario>('normal');
  const [savingsInput, setSavingsInput] = useState('1500');
  const [interestRateInput, setInterestRateInput] = useState('0.85'); // % a.m. (approx. CDI)

  const scenarioMultiplier = scenario === 'conservative' ? 1.25 : scenario === 'optimistic' ? 0.75 : 1.0;

  // Robust calculation using the shared utility
  const forecastDetails = calculateMonthEndForecast({
    currentBalance: summary.currentBalance,
    transactions,
    fixedBills,
    subscriptions,
    installments,
    selectedMonth,
    scenarioMultiplier,
  });

  const pendingIncomes = forecastDetails.futureIncomes;
  const pendingExpenses = forecastDetails.futureExpenses;
  const estimatedRemainingVariable = forecastDetails.estimatedVariableExpenses;
  const calculatedForecastMonthEnd = forecastDetails.forecastFinalBalance;

  // Monthly average savings from historical months
  const monthlySavingsBaseline = Math.max(0, summary.monthSaved || 1200);

  // Annual projections (1m, 3m, 6m, 12m)
  const monthlyGainRate =
    scenario === 'conservative'
      ? monthlySavingsBaseline * 0.8
      : scenario === 'optimistic'
      ? monthlySavingsBaseline * 1.2
      : monthlySavingsBaseline;

  const proj1m = summary.currentBalance + monthlyGainRate * 1;
  const proj3m = summary.currentBalance + monthlyGainRate * 3;
  const proj6m = summary.currentBalance + monthlyGainRate * 6;
  const proj12m = summary.currentBalance + monthlyGainRate * 12;

  // Forecast Chart Points: 3 historical months + current + 3 future months
  const [yStr, mStr] = selectedMonth.split('-');
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10);

  const forecastPoints: ForecastPoint[] = [
    { label: `${getMonthShortLabel((m - 3 + 12) % 12)}`, actual: Math.max(0, summary.currentBalance - monthlyGainRate * 3) },
    { label: `${getMonthShortLabel((m - 2 + 12) % 12)}`, actual: Math.max(0, summary.currentBalance - monthlyGainRate * 2) },
    { label: `${getMonthShortLabel((m - 1 + 12) % 12)}`, actual: Math.max(0, summary.currentBalance - monthlyGainRate * 1) },
    { label: 'Hoje (Atual)', actual: summary.currentBalance, projected: summary.currentBalance },
    { label: '+1 Mês', projected: proj1m },
    { label: '+3 Meses', projected: proj3m },
    { label: '+6 Meses', projected: proj6m },
    { label: '+12 Meses', projected: proj12m },
  ];

  // Compound Interest Simulation helper
  const parsedMonthlySaving = parseFloat(savingsInput.replace(',', '.')) || 0;
  const parsedRate = (parseFloat(interestRateInput.replace(',', '.')) || 0) / 100;

  const calculateFutureValue = (months: number) => {
    let totalInvested = parsedMonthlySaving * months;
    let balance = 0;
    for (let i = 0; i < months; i++) {
      balance = (balance + parsedMonthlySaving) * (1 + parsedRate);
    }
    const interestEarned = Math.max(0, balance - totalInvested);
    return { totalInvested, balance, interestEarned };
  };

  const sim1m = calculateFutureValue(1);
  const sim3m = calculateFutureValue(3);
  const sim6m = calculateFutureValue(6);
  const sim1y = calculateFutureValue(12);
  const sim2y = calculateFutureValue(24);
  const sim3y = calculateFutureValue(36);
  const sim5y = calculateFutureValue(60);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Previsões & Projeções Financeiras</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Modelagem preditiva baseada em padrões de consumo, contas agendadas e juros compostos
          </p>
        </div>

        {/* Scenario Selector */}
        <div className="flex items-center p-1 bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs">
          <button
            onClick={() => setScenario('conservative')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              scenario === 'conservative'
                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
            }`}
          >
            Conservador
          </button>
          <button
            onClick={() => setScenario('normal')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              scenario === 'normal'
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
            }`}
          >
            Normal
          </button>
          <button
            onClick={() => setScenario('optimistic')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              scenario === 'optimistic'
                ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
            }`}
          >
            Otimista
          </button>
        </div>
      </div>

      {/* 1. PREVISÃO DO FINAL DO MÊS DETALHADA */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-4 surface-card">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">
            Previsão de Fechamento do Mês ({getMonthYearLabel(selectedMonth)})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-[11px] text-slate-500 dark:text-neutral-400">Saldo Atual</span>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
              {formatBRL(summary.currentBalance, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">Liquidez disponível</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400">+ Receitas Restantes</span>
            <div className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              +{formatBRL(pendingIncomes, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">Agendadas no mês</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-[11px] text-rose-600 dark:text-rose-400">- Despesas Previstas</span>
            <div className="text-base font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
              -{formatBRL(pendingExpenses, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500">Boletos e parcelas</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-[11px] text-amber-600 dark:text-amber-400">- Gastos Variáveis ({scenario})</span>
            <div className="text-base font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
              -{formatBRL(estimatedRemainingVariable, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500 tabular-nums">
              {summary.remainingDaysInMonth} dias × {formatBRL(summary.dailyAverageExpense * scenarioMultiplier, settings.privacyMode)}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/5 border border-emerald-300 dark:border-emerald-500/40">
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">= Saldo Final Estimado</span>
            <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
              {formatBRL(calculatedForecastMonthEnd, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-slate-500 dark:text-neutral-400">Projeção matemática</span>
          </div>
        </div>

        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 text-[11px] text-slate-600 dark:text-neutral-400">
          <Info className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-400 shrink-0" />
          <span>
            Esta projeção utiliza o modelo de regressão baseado na média diária real dos dias decorridos e nos lançamentos com status pendente.
          </span>
        </div>
      </div>

      {/* 2. PREVISÃO ANUAL & GRÁFICO (1m, 3m, 6m, 12m) */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-6 surface-card">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">
            Curva de Liquidez & Projeção Anual
          </h2>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
            Histórico consolidado com extensão preditiva pontilhada para os próximos 12 meses
          </p>
        </div>

        <ForecastProjectionChart points={forecastPoints} />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-200 dark:border-neutral-800">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Em 1 Mês</span>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
              {formatBRL(proj1m, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              +{formatBRL(proj1m - summary.currentBalance, settings.privacyMode)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Em 3 Meses</span>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
              {formatBRL(proj3m, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              +{formatBRL(proj3m - summary.currentBalance, settings.privacyMode)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Em 6 Meses</span>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
              {formatBRL(proj6m, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              +{formatBRL(proj6m - summary.currentBalance, settings.privacyMode)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">Em 12 Meses (1 Ano)</span>
            <div className="text-base font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
              {formatBRL(proj12m, settings.privacyMode)}
            </div>
            <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-mono tabular-nums">
              +{formatBRL(proj12m - summary.currentBalance, settings.privacyMode)}
            </span>
          </div>
        </div>
      </div>

      {/* 3. SIMULADOR DE ECONOMIA E JUROS COMPOSTOS */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-5 surface-card">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">
              Simulador de Economia & Juros Compostos
            </h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Calcule quanto seu dinheiro renderá mantendo uma disciplina de aportes regulares
            </p>
          </div>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-neutral-400 mb-1">
              Quanto consigo guardar por mês? (R$)
            </label>
            <input
              type="text"
              value={savingsInput}
              onChange={(e) => setSavingsInput(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums focus:border-emerald-500 focus:outline-none"
              placeholder="1500,00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-neutral-400 mb-1">
              Rendimento Mensal Estimado (% a.m.)
            </label>
            <input
              type="text"
              value={interestRateInput}
              onChange={(e) => setInterestRateInput(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums focus:border-emerald-500 focus:outline-none"
              placeholder="0.85"
            />
            <span className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1 block">
              Ex: 0,85% a.m. equivale aprox. a 10,7% ao ano (100% CDI)
            </span>
          </div>
        </div>

        {/* Simulation Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: '1 Mês', res: sim1m },
            { label: '3 Meses', res: sim3m },
            { label: '6 Meses', res: sim6m },
            { label: '1 Ano', res: sim1y },
            { label: '2 Anos', res: sim2y },
            { label: '3 Anos', res: sim3y },
          ].map((item) => (
            <div
              key={item.label}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 flex flex-col justify-between"
            >
              <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400">{item.label}</span>
              <div className="my-2">
                <div className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatBRL(item.res.balance, settings.privacyMode)}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-400 dark:text-neutral-500 mt-0.5">
                  Aportado: {formatBRL(item.res.totalInvested, settings.privacyMode)}
                </div>
              </div>
              <div className="text-[10px] font-mono tabular-nums text-cyan-600 dark:text-cyan-400 pt-1.5 border-t border-slate-200 dark:border-neutral-900">
                +{formatBRL(item.res.interestEarned, settings.privacyMode)} de juros
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

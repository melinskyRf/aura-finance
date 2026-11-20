import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Sparkles,
  TrendingDown,
  RefreshCw,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Target,
  Copy,
  Check,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatBRL, getMonthYearLabel } from '../../utils/formatters';
import { AiStrategy } from '../../types/finance';

interface SmartInsightTip {
  id: string;
  title: string;
  category: string;
  recommendation: string;
  actionableStep: string;
  impact: 'alto' | 'medio' | 'baixo';
  estimatedMonthlySavings: number;
  estimatedYearlySavings: number;
}

interface SmartInsightData {
  score: number;
  headline: string;
  summaryDiagnosis: string;
  strategyUsed: string;
  tips: SmartInsightTip[];
  totalPotentialMonthlySavings: number;
  totalPotentialYearlySavings: number;
  budgetRebalanceAdvice: string[];
  keyQuote: string;
  isAiGenerated?: boolean;
  notice?: string;
}

const STRATEGY_OPTIONS: { id: AiStrategy; label: string; desc: string }[] = [
  {
    id: 'balanced',
    label: 'Equilíbrio 50/30/20',
    desc: 'Equilibra necessidades, desejos e investimentos de forma sustentável.',
  },
  {
    id: 'aggressive_cuts',
    label: 'Corte Agressivo de Gastos',
    desc: 'Foco em estancar vazamentos supérfluos e maximizar caixa rápido.',
  },
  {
    id: 'debt_focus',
    label: 'Quitar Dívidas & Parcelas',
    desc: 'Eliminar parcelamentos e compromissos recorrentes o mais rápido possível.',
  },
  {
    id: 'goals_focus',
    label: 'Acelerar Metas & Liberdade',
    desc: 'Otimizar orçamento para turbinar aportes em metas prioritárias.',
  },
];

export const SmartInsightPanel: React.FC = () => {
  const {
    summary,
    transactions,
    fixedBills,
    subscriptions,
    budget,
    goals,
    selectedMonth,
    settings,
    updateSettings,
  } = useFinance();

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SmartInsightData | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [strategyMenuOpen, setStrategyMenuOpen] = useState(false);

  const currentStrategy = settings.aiStrategy || 'balanced';

  // Compute month expenses by category
  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const topCategories = useMemo(() => {
    const catTotals: Record<string, number> = {};
    let totalExpense = 0;
    monthTransactions.forEach((t) => {
      if (t.type === 'expense') {
        catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
        totalExpense += t.amount;
      }
    });

    return Object.entries(catTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
      }));
  }, [monthTransactions]);

  const flaggedCategories = useMemo(() => {
    const catTotals: Record<string, number> = {};
    monthTransactions.forEach((t) => {
      if (t.type === 'expense') {
        catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
      }
    });

    return budget.categoryLimits
      .map((b) => {
        const spent = catTotals[b.category] || 0;
        const percent = b.limit > 0 ? (spent / b.limit) * 100 : 0;
        return {
          category: b.category,
          limit: b.limit,
          spent,
          percent,
        };
      })
      .filter((b) => b.percent >= 80);
  }, [monthTransactions, budget.categoryLimits]);

  const fetchInsights = useCallback(
    async (overrideStrategy?: AiStrategy) => {
      setLoading(true);
      try {
        const payload = {
          monthLabel: getMonthYearLabel(selectedMonth),
          income: summary.monthIncome,
          expenses: summary.monthExpense,
          saved: summary.monthSaved,
          savingsRate: summary.savingsRate,
          topCategories,
          flaggedCategories,
          subscriptionsCount: subscriptions.filter((s) => s.isActive).length,
          subscriptionsMonthlyTotal: subscriptions
            .filter((s) => s.isActive)
            .reduce((acc, s) => acc + s.amount, 0),
          fixedBillsCount: fixedBills.filter((b) => b.isActive).length,
          fixedBillsMonthlyTotal: fixedBills
            .filter((b) => b.isActive)
            .reduce((acc, b) => acc + b.amount, 0),
          goals: goals.map((g) => ({
            title: g.title,
            current: g.currentAmount,
            target: g.targetAmount,
          })),
          strategy: overrideStrategy || currentStrategy,
        };

        const res = await fetch('/api/insights', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const json = await res.json();
          setData(json);
          // Cache in localStorage for snappy revisit
          try {
            localStorage.setItem(
              `aura_insights_${selectedMonth}_${overrideStrategy || currentStrategy}`,
              JSON.stringify(json)
            );
          } catch (e) {
            console.warn('Failed to cache insights:', e);
          }
        } else {
          console.warn('API returned error status:', res.status);
        }
      } catch (err) {
        console.error('Failed to fetch AI insights:', err);
      } finally {
        setLoading(false);
      }
    },
    [
      selectedMonth,
      summary,
      topCategories,
      flaggedCategories,
      subscriptions,
      fixedBills,
      goals,
      currentStrategy,
    ]
  );

  // Load cached or generate on mount / month change
  useEffect(() => {
    const cached = localStorage.getItem(`aura_insights_${selectedMonth}_${currentStrategy}`);
    if (cached) {
      try {
        setData(JSON.parse(cached));
      } catch {
        fetchInsights();
      }
    } else {
      fetchInsights();
    }
  }, [selectedMonth, currentStrategy, fetchInsights]);

  const handleSelectStrategy = (strat: AiStrategy) => {
    updateSettings({ aiStrategy: strat });
    setStrategyMenuOpen(false);
    fetchInsights(strat);
  };

  const handleCopyTip = (tip: SmartInsightTip) => {
    const text = `💡 ${tip.title} (${tip.category})\nRecomendação: ${tip.recommendation}\nAção Imediata: ${tip.actionableStep}\nEconomia Estimada: R$ ${tip.estimatedMonthlySavings.toFixed(2)}/mês`;
    navigator.clipboard.writeText(text);
    setCopiedId(tip.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const activeStrategyObj =
    STRATEGY_OPTIONS.find((s) => s.id === currentStrategy) || STRATEGY_OPTIONS[0];

  return (
    <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 p-5 sm:p-6 space-y-5 relative overflow-hidden surface-card">
      {/* Subtle background ambient accent */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10 border-b border-slate-200 dark:border-neutral-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-subtle border border-accent-subtle flex items-center justify-center text-accent shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-neutral-100">
                Smart Insights
              </h2>
              <span className="text-xs text-slate-400 dark:text-neutral-600">·</span>
              <span className="text-xs font-semibold text-accent">Análise IA</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Diagnóstico de padrões de consumo e oportunidades práticas de economia
            </p>
          </div>
        </div>

        {/* Controls: Strategy Picker + Refresh */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Strategy Dropdown */}
          <div className="relative">
            <button
              onClick={() => setStrategyMenuOpen(!strategyMenuOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 text-xs text-slate-700 dark:text-neutral-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Layers className="w-3.5 h-3.5 text-accent" />
              <span className="font-medium hidden md:inline">Estratégia:</span>
              <span className="font-semibold text-slate-900 dark:text-neutral-100">
                {activeStrategyObj.label}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400 dark:text-neutral-400" />
            </button>

            {strategyMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-2 z-30 text-xs space-y-1">
                <div className="px-2.5 py-1.5 text-[11px] font-bold text-slate-500 dark:text-neutral-400 border-b border-slate-200 dark:border-neutral-800">
                  Perfil de Análise
                </div>
                {STRATEGY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => handleSelectStrategy(opt.id)}
                    className={`w-full text-left p-2.5 rounded-xl transition-all cursor-pointer flex flex-col gap-0.5 ${
                      opt.id === currentStrategy
                        ? 'bg-accent-subtle border border-accent-subtle text-accent'
                        : 'hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    <span className="font-bold">{opt.label}</span>
                    <span className="text-[11px] text-slate-500 dark:text-neutral-400 leading-snug">
                      {opt.desc}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Regenerate Button */}
          <button
            onClick={() => fetchInsights()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-accent text-slate-700 dark:text-neutral-300 hover:text-accent text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            title="Atualizar análise financeira"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-accent' : ''}`} />
            <span className="hidden sm:inline">{loading ? 'Analisando...' : 'Reavaliar'}</span>
          </button>
        </div>
      </div>

      {/* Main Body */}
      {loading && !data ? (
        <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-accent-subtle border border-accent-subtle flex items-center justify-center text-accent">
            <Sparkles className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-200">
              Analisando Gastos...
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 max-w-sm">
              Processando histórico de transações, limites de orçamento e calculando oportunidades de corte.
            </p>
          </div>
        </div>
      ) : data ? (
        <div className="space-y-5">
          {/* Diagnostic Banner & Score */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-neutral-950/70 border border-slate-200 dark:border-neutral-800/90 items-center">
            {/* Score & Verdict */}
            <div className="lg:col-span-1 flex items-center gap-3.5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-neutral-800/80 pb-3 lg:pb-0 lg:pr-4">
              <div className="w-14 h-14 rounded-2xl bg-accent-subtle border border-accent-subtle flex flex-col items-center justify-center text-accent shrink-0">
                <span className="text-lg font-black font-mono tabular-nums leading-none">{data.score}</span>
                <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 mt-0.5">/100</span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400 block">
                  Índice de Eficiência
                </span>
                <span className="text-xs font-bold text-slate-900 dark:text-neutral-100 leading-tight">
                  {data.score >= 80
                    ? 'Excelente Controle'
                    : data.score >= 60
                    ? 'Potencial de Melhoria'
                    : 'Ação Necessária'}
                </span>
                <span className="text-[11px] text-accent block mt-0.5">
                  {activeStrategyObj.label}
                </span>
              </div>
            </div>

            {/* Headline and Diagnosis */}
            <div className="lg:col-span-3 space-y-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
                <span>{data.headline}</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed">
                {data.summaryDiagnosis}
              </p>
            </div>
          </div>

          {/* Potential Savings Highlight Bar */}
          {data.totalPotentialMonthlySavings > 0 && (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-slate-700 dark:text-neutral-200">
                  Potencial de Economia Mensal Identificado:
                </span>
                <strong className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-bold">
                  {formatBRL(data.totalPotentialMonthlySavings, settings.privacyMode)}/mês
                </strong>
              </div>
              <div className="text-xs font-mono tabular-nums text-cyan-700 dark:text-cyan-300 sm:text-right">
                Impacto Anual:{' '}
                <strong>{formatBRL(data.totalPotentialYearlySavings, settings.privacyMode)}</strong>
              </div>
            </div>
          )}

          {/* Actionable Cost-Cutting Tips Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span>Recomendações Práticas de Redução de Gastos</span>
              </h4>
              <span className="text-xs text-slate-500 dark:text-neutral-500">
                {data.tips.length} oportunidade(s)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {data.tips.map((tip) => {
                const isCopied = copiedId === tip.id;
                const impactColor =
                  tip.impact === 'alto'
                    ? 'text-rose-600 dark:text-rose-400'
                    : tip.impact === 'medio'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-cyan-600 dark:text-cyan-400';

                return (
                  <div
                    key={tip.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-950/80 border border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700/80 flex flex-col justify-between space-y-3 transition-all group"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-[11px] mb-1.5">
                        <span className="font-semibold text-slate-600 dark:text-neutral-400">
                          {tip.category}
                        </span>
                        <span className="text-slate-400 dark:text-neutral-600">·</span>
                        <span className={`font-semibold capitalize ${impactColor}`}>
                          Impacto {tip.impact}
                        </span>
                      </div>

                      <h5 className="text-xs font-bold text-slate-900 dark:text-neutral-100 group-hover:text-accent transition-colors">
                        {tip.title}
                      </h5>

                      <p className="text-xs text-slate-600 dark:text-neutral-400 mt-1.5 leading-relaxed">
                        {tip.recommendation}
                      </p>

                      {/* Actionable Step Highlight */}
                      <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-neutral-800/90 space-y-1">
                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 block">
                          Ação Recomendada
                        </span>
                        <p className="text-xs text-slate-800 dark:text-neutral-200 leading-snug font-medium">
                          {tip.actionableStep}
                        </p>
                      </div>
                    </div>

                    {/* Bottom Savings & Action */}
                    <div className="pt-2.5 border-t border-slate-200/80 dark:border-neutral-800/80 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-neutral-500 block">
                          Economia Estimada
                        </span>
                        <span className="text-xs font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                          ~{formatBRL(tip.estimatedMonthlySavings, settings.privacyMode)}/mês
                        </span>
                      </div>

                      <button
                        onClick={() => handleCopyTip(tip)}
                        className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                        title="Copiar recomendação para notas"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Budget Rebalancing & Quotes */}
          {data.budgetRebalanceAdvice && data.budgetRebalanceAdvice.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800/80 space-y-2">
              <span className="text-xs font-bold text-slate-800 dark:text-neutral-300 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Diretrizes de Rebalanceamento Sugeridas</span>
              </span>
              <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
                {data.budgetRebalanceAdvice.map((advice, idx) => (
                  <li
                    key={idx}
                    className="text-xs text-slate-600 dark:text-neutral-400 flex items-start gap-2 bg-white dark:bg-neutral-900/60 p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800/60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{advice}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Footer note */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 dark:text-neutral-500 pt-1 border-t border-slate-200 dark:border-neutral-800/60">
            <span className="italic">&ldquo;{data.keyQuote}&rdquo;</span>
          </div>
        </div>
      ) : null}
    </div>
  );
};

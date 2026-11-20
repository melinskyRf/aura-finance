import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Bell,
  BellOff,
  ShieldAlert,
  X,
  RotateCcw,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatBRL } from '../../utils/formatters';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

interface AlertPreferences {
  notify80: boolean;
  notify90: boolean;
}

const ALERT_PREFS_KEY = 'aura_budget_alert_prefs';

export const BudgetsPage: React.FC = () => {
  const { budget, updateBudget, transactions, selectedMonth, categories, settings } = useFinance();

  const [editingMonthly, setEditingMonthly] = useState(false);
  const [newMonthlyLimitStr, setNewMonthlyLimitStr] = useState(String(budget.monthlyLimit));

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [selectedCat, setSelectedCat] = useState('');
  const [newCatLimitStr, setNewCatLimitStr] = useState('');

  // Alert system preferences (80% & 90% triggers)
  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>(() => {
    try {
      const saved = localStorage.getItem(ALERT_PREFS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return { notify80: true, notify90: true };
  });

  const [alertFilter, setAlertFilter] = useState<'all' | 'critical_90' | 'warning_80' | 'exceeded'>('all');
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const [toastOpen, setToastOpen] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(ALERT_PREFS_KEY, JSON.stringify(alertPrefs));
    } catch {
      // ignore storage errors
    }
  }, [alertPrefs]);

  // Expenses for the selected month
  const monthExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.date.startsWith(selectedMonth)
  );

  const totalSpent = monthExpenses.reduce((acc, c) => acc + c.amount, 0);
  const monthlyLimit = budget.monthlyLimit || 1;
  const overallPercent = (totalSpent / monthlyLimit) * 100;
  const availableBudget = Math.max(0, monthlyLimit - totalSpent);

  // Status Color helper with explicit 80% & 90% tiers
  const getBudgetStatus = (percent: number) => {
    if (percent < 60) {
      return {
        label: 'Normal',
        textColor: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-500',
        badge:
          'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20',
      };
    } else if (percent < 80) {
      return {
        label: 'Atenção',
        textColor: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-500',
        badge:
          'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/20',
      };
    } else if (percent < 90) {
      return {
        label: 'Alerta ≥ 80%',
        textColor: 'text-orange-600 dark:text-orange-400',
        bgColor: 'bg-orange-500',
        badge:
          'bg-orange-50 dark:bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-500/30',
      };
    } else if (percent <= 100) {
      return {
        label: 'Crítico ≥ 90%',
        textColor: 'text-red-600 dark:text-red-400',
        bgColor: 'bg-red-500',
        badge:
          'bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300 border-red-200 dark:border-red-500/40',
      };
    } else {
      return {
        label: 'Ultrapassado',
        textColor: 'text-rose-600 dark:text-rose-400',
        bgColor: 'bg-rose-500',
        badge:
          'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30',
      };
    }
  };

  const overallStatus = getBudgetStatus(overallPercent);

  // Group expenses by category
  const expensesByCategory: Record<string, number> = {};
  monthExpenses.forEach((t) => {
    expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
  });

  // Categories exceeding 80% or 90% of their limit
  const flaggedCategories = useMemo(() => {
    return budget.categoryLimits
      .map((catBudget) => {
        const spent = expensesByCategory[catBudget.category] || 0;
        const percent = catBudget.limit > 0 ? (spent / catBudget.limit) * 100 : 0;
        const remaining = catBudget.limit - spent;
        const tier: 'exceeded' | 'critical_90' | 'warning_80' | 'ok' =
          percent > 100
            ? 'exceeded'
            : percent >= 90
            ? 'critical_90'
            : percent >= 80
            ? 'warning_80'
            : 'ok';

        return {
          category: catBudget.category,
          limit: catBudget.limit,
          spent,
          percent,
          remaining,
          tier,
        };
      })
      .filter((item) => {
        if (item.tier === 'exceeded') return alertPrefs.notify80 || alertPrefs.notify90;
        if (item.tier === 'critical_90') return alertPrefs.notify90 || alertPrefs.notify80;
        if (item.tier === 'warning_80') return alertPrefs.notify80;
        return false;
      })
      .sort((a, b) => b.percent - a.percent);
  }, [budget.categoryLimits, expensesByCategory, alertPrefs]);

  const visibleAlerts = useMemo(() => {
    return flaggedCategories.filter((item) => {
      if (dismissedAlerts.includes(item.category)) return false;
      if (alertFilter === 'all') return true;
      return item.tier === alertFilter;
    });
  }, [flaggedCategories, dismissedAlerts, alertFilter]);

  const critical90Count = flaggedCategories.filter((i) => i.tier === 'critical_90').length;
  const warning80Count = flaggedCategories.filter((i) => i.tier === 'warning_80').length;
  const exceededCount = flaggedCategories.filter((i) => i.tier === 'exceeded').length;

  const [deleteCatTarget, setDeleteCatTarget] = useState<string | null>(null);

  const handleSaveMonthlyLimit = () => {
    const parsed = parseFloat(newMonthlyLimitStr.replace(',', '.'));
    if (!isNaN(parsed) && parsed > 0) {
      updateBudget({
        ...budget,
        monthlyLimit: parsed,
      });
      setEditingMonthly(false);
    }
  };

  const handleSaveCatLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(newCatLimitStr.replace(',', '.'));
    if (!selectedCat || isNaN(parsed) || parsed <= 0) return;

    const existingIdx = budget.categoryLimits.findIndex((c) => c.category === selectedCat);
    const updated = [...budget.categoryLimits];

    if (existingIdx >= 0) {
      updated[existingIdx] = { category: selectedCat, limit: parsed };
    } else {
      updated.push({ category: selectedCat, limit: parsed });
    }

    updateBudget({
      ...budget,
      categoryLimits: updated,
    });

    // Re-open notification toast if the updated category triggers an alert
    setDismissedAlerts((prev) => prev.filter((c) => c !== selectedCat));
    setToastOpen(true);

    setCatModalOpen(false);
    setSelectedCat('');
    setNewCatLimitStr('');
  };

  const handleDeleteCatLimit = (catName: string) => {
    updateBudget({
      ...budget,
      categoryLimits: budget.categoryLimits.filter((c) => c.category !== catName),
    });
  };

  const availableCategoriesForBudget = categories.filter(
    (c) => c.type === 'expense' || c.type === 'both'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100 tracking-tight">
            Orçamento Mensal
          </h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
            Controle de tetos por categoria com alertas automáticos ao atingir 80% ou 90%
          </p>
        </div>

        <button
          onClick={() => {
            setSelectedCat(availableCategoriesForBudget[0]?.name || 'Alimentação');
            setNewCatLimitStr('');
            setCatModalOpen(true);
          }}
          className="btn-luminous flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Limite de Categoria</span>
        </button>
      </div>

      {/* LIVE PUSH NOTIFICATION TOAST FOR 80% / 90% THRESHOLDS */}
      {toastOpen && flaggedCategories.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 surface-card">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <p className="font-bold text-slate-900 dark:text-neutral-100">
                Notificação de Orçamento: {flaggedCategories.length}{' '}
                {flaggedCategories.length === 1 ? 'categoria exige atenção' : 'categorias exigem atenção'}
              </p>
              <p className="text-slate-600 dark:text-neutral-300 mt-0.5">
                {exceededCount > 0 && `${exceededCount} estourada(s) (>100%)`}
                {exceededCount > 0 && (critical90Count > 0 || warning80Count > 0) && ' · '}
                {critical90Count > 0 && `${critical90Count} em nível crítico (≥ 90%)`}
                {critical90Count > 0 && warning80Count > 0 && ' · '}
                {warning80Count > 0 && `${warning80Count} em alerta moderado (≥ 80%)`}
              </p>
            </div>
          </div>

          <button
            onClick={() => setToastOpen(false)}
            className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:opacity-80 flex items-center gap-1 self-end sm:self-center cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Dispensar aviso</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* SYSTEM OF ALERTS (80% & 90% NOTIFICATION CENTER) */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl border ${
                flaggedCategories.length > 0
                  ? 'bg-orange-50 dark:bg-orange-500/15 border-orange-200 dark:border-orange-500/30 text-orange-600 dark:text-orange-400'
                  : 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {flaggedCategories.length > 0 ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Central de Alertas de Limite (80% e 90%)
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Monitoramento contínuo de categorias próximas ou acima do orçamento definido
              </p>
            </div>
          </div>

          {/* Threshold Notification Toggles */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setAlertPrefs((p) => ({ ...p, notify80: !p.notify80 }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                alertPrefs.notify80
                  ? 'bg-orange-50 dark:bg-orange-500/15 border-orange-200 dark:border-orange-500/40 text-orange-700 dark:text-orange-300'
                  : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-500'
              }`}
            >
              {alertPrefs.notify80 ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              <span>Alerta 80%: {alertPrefs.notify80 ? 'Ativo' : 'Pausado'}</span>
            </button>

            <button
              onClick={() => setAlertPrefs((p) => ({ ...p, notify90: !p.notify90 }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                alertPrefs.notify90
                  ? 'bg-red-50 dark:bg-red-500/15 border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300'
                  : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-500'
              }`}
            >
              {alertPrefs.notify90 ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              <span>Alerta Crítico 90%: {alertPrefs.notify90 ? 'Ativo' : 'Pausado'}</span>
            </button>
          </div>
        </div>

        {/* Filter Bar if alerts exist */}
        {flaggedCategories.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-xs">
              <button
                onClick={() => setAlertFilter('all')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  alertFilter === 'all'
                    ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 shadow-xs'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
                }`}
              >
                Todos ({flaggedCategories.length})
              </button>
              <button
                onClick={() => setAlertFilter('warning_80')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  alertFilter === 'warning_80'
                    ? 'bg-white dark:bg-neutral-800 text-orange-600 dark:text-orange-400 shadow-xs'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
                }`}
              >
                Alerta ≥ 80% ({warning80Count})
              </button>
              <button
                onClick={() => setAlertFilter('critical_90')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  alertFilter === 'critical_90'
                    ? 'bg-white dark:bg-neutral-800 text-red-600 dark:text-red-400 shadow-xs'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
                }`}
              >
                Crítico ≥ 90% ({critical90Count})
              </button>
              <button
                onClick={() => setAlertFilter('exceeded')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  alertFilter === 'exceeded'
                    ? 'bg-white dark:bg-neutral-800 text-rose-600 dark:text-rose-400 shadow-xs'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
                }`}
              >
                Estourados ({exceededCount})
              </button>
            </div>

            {dismissedAlerts.length > 0 && (
              <button
                onClick={() => setDismissedAlerts([])}
                className="flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-neutral-400 hover:text-accent cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar {dismissedAlerts.length} silenciado(s)</span>
              </button>
            )}
          </div>
        )}

        {/* Alert Cards or Healthy State */}
        {visibleAlerts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleAlerts.map((item) => {
              const isOver100 = item.tier === 'exceeded';
              const isCritical90 = item.tier === 'critical_90';

              return (
                <div
                  key={`alert_${item.category}`}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                    isOver100
                      ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/40'
                      : isCritical90
                      ? 'bg-red-50/70 dark:bg-red-500/10 border-red-200 dark:border-red-500/40'
                      : 'bg-orange-50/70 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-slate-900 dark:text-neutral-100 block">
                        {item.category}
                      </span>
                      <span
                        className={`text-xs font-semibold flex items-center gap-1 mt-0.5 ${
                          isOver100
                            ? 'text-rose-700 dark:text-rose-300'
                            : isCritical90
                            ? 'text-red-700 dark:text-red-300'
                            : 'text-orange-700 dark:text-orange-300'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {isOver100
                          ? `Estourado (${item.percent.toFixed(0)}%)`
                          : isCritical90
                          ? `Crítico: ≥ 90% (${item.percent.toFixed(0)}%)`
                          : `Alerta: ≥ 80% (${item.percent.toFixed(0)}%)`}
                      </span>
                    </div>

                    <button
                      onClick={() => setDismissedAlerts((prev) => [...prev, item.category])}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-neutral-200 rounded cursor-pointer"
                      title="Marcar alerta como ciente"
                      aria-label={`Silenciar alerta de ${item.category}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="w-full h-2 rounded-full bg-white/80 dark:bg-neutral-950 border border-slate-200/70 dark:border-neutral-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isOver100 ? 'bg-rose-500' : isCritical90 ? 'bg-red-500' : 'bg-orange-500'
                        }`}
                        style={{ width: `${Math.min(100, item.percent)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 dark:text-neutral-300">
                      <span>
                        {formatBRL(item.spent, settings.privacyMode)} /{' '}
                        {formatBRL(item.limit, settings.privacyMode)}
                      </span>
                      <span
                        className={
                          isOver100
                            ? 'text-rose-600 dark:text-rose-400 font-bold'
                            : isCritical90
                            ? 'text-red-600 dark:text-red-400 font-bold'
                            : 'text-orange-600 dark:text-orange-300 font-semibold'
                        }
                      >
                        {isOver100
                          ? `Excedeu +${formatBRL(Math.abs(item.remaining), settings.privacyMode)}`
                          : `Resta ${formatBRL(item.remaining, settings.privacyMode)}`}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-neutral-300 leading-relaxed">
                    {isOver100
                      ? 'Esta categoria ultrapassou 100% do teto planejado. Considere revisar os gastos ou reajustar o orçamento.'
                      : isCritical90
                      ? 'Atenção máxima: você já consumiu mais de 90% desta categoria neste mês.'
                      : 'Você ultrapassou 80% do limite definido. Monitore novos lançamentos para não estourar.'}
                  </p>

                  <button
                    onClick={() => {
                      setSelectedCat(item.category);
                      setNewCatLimitStr(String(item.limit));
                      setCatModalOpen(true);
                    }}
                    className="w-full text-center py-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 text-xs font-semibold text-slate-800 dark:text-neutral-200 border border-slate-200 dark:border-neutral-700 transition-colors cursor-pointer"
                  >
                    Ajustar Limite
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                {flaggedCategories.length === 0
                  ? 'Nenhuma categoria ultrapassou 80% ou 90% do limite mensal configurado.'
                  : 'Todos os alertas ativos nesta visualização foram marcados como cientes.'}
              </span>
            </div>
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              {budget.categoryLimits.length} categoria(s) monitorada(s)
            </span>
          </div>
        )}
      </div>

      {/* TETO MENSAL GERAL */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs text-slate-500 dark:text-neutral-400 font-semibold">
              Orçamento Geral do Mês
            </span>
            <div className="flex items-center gap-3 mt-1">
              {editingMonthly ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newMonthlyLimitStr}
                    onChange={(e) => setNewMonthlyLimitStr(e.target.value)}
                    className="w-36 px-3 py-1.5 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-neutral-100 font-mono tabular-nums"
                  />
                  <button
                    onClick={handleSaveMonthlyLimit}
                    className="btn-luminous px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Salvar
                  </button>
                  <button
                    onClick={() => setEditingMonthly(false)}
                    className="px-2 py-1.5 text-slate-500 dark:text-neutral-400 text-xs hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100">
                    {formatBRL(budget.monthlyLimit, settings.privacyMode)}
                  </span>
                  <button
                    onClick={() => {
                      setNewMonthlyLimitStr(String(budget.monthlyLimit));
                      setEditingMonthly(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-neutral-200 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                    title="Editar limite"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className={`px-3 py-1 rounded-lg text-xs font-semibold border ${overallStatus.badge}`}>
              {overallPercent.toFixed(1)}% utilizado · {overallStatus.label}
            </span>
          </div>
        </div>

        {/* Big Progress Bar */}
        <div className="space-y-1.5">
          <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${overallStatus.bgColor}`}
              style={{ width: `${Math.min(100, overallPercent)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-neutral-400 font-mono tabular-nums">
            <span>Gasto: {formatBRL(totalSpent, settings.privacyMode)}</span>
            <span>
              {overallPercent > 100
                ? `Excedido em ${formatBRL(totalSpent - monthlyLimit, settings.privacyMode)}`
                : `Disponível: ${formatBRL(availableBudget, settings.privacyMode)}`}
            </span>
          </div>
        </div>

        {/* Legend for color thresholds */}
        <div className="pt-3 border-t border-slate-200/80 dark:border-neutral-800/80 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-neutral-400">
          <span>0–59%: Normal</span>
          <span>·</span>
          <span>60–79%: Atenção</span>
          <span>·</span>
          <span className="text-orange-600 dark:text-orange-400 font-medium">80–89%: Alerta</span>
          <span>·</span>
          <span className="text-red-600 dark:text-red-400 font-medium">90–100%: Crítico</span>
          <span>·</span>
          <span className="text-rose-600 dark:text-rose-400 font-medium">&gt;100%: Ultrapassado</span>
        </div>
      </div>

      {/* ORÇAMENTO POR CATEGORIA */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">
          Limites por Categoria
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budget.categoryLimits.map((catBudget) => {
            const spent = expensesByCategory[catBudget.category] || 0;
            const percent = catBudget.limit > 0 ? (spent / catBudget.limit) * 100 : 0;
            const remaining = catBudget.limit - spent;
            const status = getBudgetStatus(percent);
            const isExceeded = percent > 100;
            const isCritical90 = percent >= 90 && percent <= 100;
            const isWarning80 = percent >= 80 && percent < 90;

            return (
              <div
                key={catBudget.category}
                className={`p-5 rounded-2xl flex flex-col justify-between space-y-4 transition-all bg-white dark:bg-neutral-900 surface-card ${
                  isExceeded
                    ? 'border-2 border-rose-400 dark:border-rose-500/70'
                    : isCritical90
                    ? 'border-2 border-red-400 dark:border-red-500/70'
                    : isWarning80
                    ? 'border-2 border-orange-400 dark:border-orange-500/70'
                    : 'border border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-slate-900 dark:text-neutral-100 block">
                        {catBudget.category}
                      </span>
                      <span className={`text-xs font-semibold ${status.textColor}`}>
                        {status.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setSelectedCat(catBudget.category);
                          setNewCatLimitStr(String(catBudget.limit));
                          setCatModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-neutral-200 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                        title="Editar limite"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteCatTarget(catBudget.category)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                        title="Remover limite"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between mt-3">
                    <span className="text-xs text-slate-500 dark:text-neutral-400">
                      Limite:{' '}
                      <strong className="text-slate-900 dark:text-neutral-200 font-mono tabular-nums">
                        {formatBRL(catBudget.limit, settings.privacyMode)}
                      </strong>
                    </span>
                    <span className={`text-sm font-mono tabular-nums font-bold ${status.textColor}`}>
                      {percent.toFixed(0)}%
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${status.bgColor}`}
                      style={{ width: `${Math.min(100, percent)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                    <span>Gasto: {formatBRL(spent, settings.privacyMode)}</span>
                    <span className={remaining < 0 ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}>
                      {remaining >= 0
                        ? `Resta: ${formatBRL(remaining, settings.privacyMode)}`
                        : `Excedeu: ${formatBRL(Math.abs(remaining), settings.privacyMode)}`}
                    </span>
                  </div>
                </div>

                {/* Threshold Callout for >=80%, >=90%, >100% */}
                {isExceeded ? (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    <span>
                      Limite estourado por{' '}
                      <strong>{formatBRL(Math.abs(remaining), settings.privacyMode)}</strong>.
                    </span>
                  </div>
                ) : isCritical90 ? (
                  <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                    <span>
                      Crítico (≥ 90%): resta apenas{' '}
                      <strong>{formatBRL(remaining, settings.privacyMode)}</strong>.
                    </span>
                  </div>
                ) : isWarning80 ? (
                  <div className="p-2.5 rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-200 dark:border-orange-500/30 text-xs text-orange-700 dark:text-orange-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-orange-600 dark:text-orange-400" />
                    <span>
                      Alerta (≥ 80%): resta{' '}
                      <strong>{formatBRL(remaining, settings.privacyMode)}</strong> (
                      {((remaining / catBudget.limit) * 100).toFixed(0)}%).
                    </span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Novo Limite por Categoria */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100 mb-4">
              Definir Limite de Categoria
            </h3>

            <form onSubmit={handleSaveCatLimit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">
                  Categoria
                </label>
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                >
                  {availableCategoriesForBudget.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">
                  Limite Mensal Máximo (R$)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 500,00"
                  value={newCatLimitStr}
                  onChange={(e) => setNewCatLimitStr(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-luminous px-4 py-2 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Salvar Limite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Category Limit Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteCatTarget)}
        title="Remover Limite de Categoria"
        description={
          deleteCatTarget
            ? `Deseja remover o limite estipulado para a categoria "${deleteCatTarget}"? Seus lançamentos não serão excluídos.`
            : ''
        }
        confirmLabel="Remover Limite"
        onConfirm={() => {
          if (deleteCatTarget) {
            handleDeleteCatLimit(deleteCatTarget);
            setDeleteCatTarget(null);
          }
        }}
        onCancel={() => setDeleteCatTarget(null)}
      />
    </div>
  );
};

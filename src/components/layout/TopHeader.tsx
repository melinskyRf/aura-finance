import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Menu,
  Search,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar,
  X,
  FlaskConical,
  Briefcase,
  TrendingUp,
  TrendingDown,
  Target,
  PieChart,
  ArrowRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { PageId } from './Sidebar';
import { getMonthYearLabel, getPreviousYearMonth, formatBRL, formatDateBR } from '../../utils/formatters';
import { NotificationsBell } from './NotificationsBell';

interface TopHeaderProps {
  currentPage: PageId;
  onOpenMobileMenu: () => void;
  onOpenQuickAdd: () => void;
  onNavigatePage: (page: PageId) => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  currentPage,
  onOpenMobileMenu,
  onOpenQuickAdd,
  onNavigatePage,
}) => {
  const {
    settings,
    togglePrivacyMode,
    toggleTheme,
    selectedMonth,
    setSelectedMonth,
    globalSearchQuery,
    setGlobalSearchQuery,
    appMode,
    switchAppMode,
    transactions,
    budget,
    goals,
  } = useFinance();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const pageNames: Record<PageId, string> = {
    dashboard: 'Dashboard Geral',
    transactions: 'Extrato de Transações',
    incomes: 'Gestão de Receitas',
    expenses: 'Gestão de Despesas',
    budgets: 'Orçamento Mensal',
    'fixed-bills': 'Contas Fixas',
    subscriptions: 'Assinaturas & Serviços',
    installments: 'Compras Parceladas',
    goals: 'Metas Financeiras',
    forecasts: 'Previsões & Simulações',
    calendar: 'Calendário Financeiro',
    analytics: 'Análises Inteligentes',
    reports: 'Relatórios & Fechamentos',
    settings: 'Configurações do Sistema',
  };

  // Keyboard shortcut Ctrl+K / Cmd+K and Click Outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileSearchOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handlePrevMonth = () => {
    setSelectedMonth(getPreviousYearMonth(selectedMonth));
  };

  const handleNextMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    let nextMonth = m + 1;
    let nextYear = y;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setSelectedMonth(`${nextYear}-${String(nextMonth).padStart(2, '0')}`);
  };

  // Filtered categorized results across FinanceContext
  const query = globalSearchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!query) {
      return { transactions: [], budgets: [], goals: [], totalCount: 0 };
    }

    // 1. Transactions matching name, category, or description
    const matchedTx = transactions
      .filter((t) => {
        const nameMatch = t.name.toLowerCase().includes(query);
        const catMatch = t.category.toLowerCase().includes(query);
        const descMatch = (t.description || '').toLowerCase().includes(query);
        const amountMatch = t.amount.toString().includes(query);
        return nameMatch || catMatch || descMatch || amountMatch;
      })
      .slice(0, 5);

    // 2. Budget limits matching category name
    const matchedBudgets = budget.categoryLimits
      .filter((b) => b.category.toLowerCase().includes(query))
      .map((b) => {
        const currentSpent = transactions
          .filter(
            (t) =>
              t.type === 'expense' &&
              t.category === b.category &&
              t.date.startsWith(selectedMonth)
          )
          .reduce((acc, c) => acc + c.amount, 0);
        const percent = b.limit > 0 ? (currentSpent / b.limit) * 100 : 0;
        return {
          ...b,
          currentSpent,
          percent,
        };
      })
      .slice(0, 3);

    // 3. Goals matching title or notes
    const matchedGoals = goals
      .filter((g) => {
        const titleMatch = g.title.toLowerCase().includes(query);
        const notesMatch = (g.notes || '').toLowerCase().includes(query);
        return titleMatch || notesMatch;
      })
      .slice(0, 3);

    const totalCount = matchedTx.length + matchedBudgets.length + matchedGoals.length;

    return {
      transactions: matchedTx,
      budgets: matchedBudgets,
      goals: matchedGoals,
      totalCount,
    };
  }, [query, transactions, budget.categoryLimits, goals, selectedMonth]);

  const handleSelectTransaction = () => {
    onNavigatePage('transactions');
    setSearchOpen(false);
    setMobileSearchOpen(false);
  };

  const handleSelectBudget = () => {
    onNavigatePage('budgets');
    setSearchOpen(false);
    setMobileSearchOpen(false);
  };

  const handleSelectGoal = () => {
    onNavigatePage('goals');
    setSearchOpen(false);
    setMobileSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border-b border-slate-200 dark:border-neutral-800/80 px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors duration-200">
      {/* Left: Mobile hamburger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="p-2 -ml-2 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100 lg:hidden rounded-lg focus:outline-none cursor-pointer"
          aria-label="Abrir menu lateral"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5 truncate">
          <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium whitespace-nowrap">
            Finanças Privadas
          </span>
          <span className="text-xs text-slate-400 dark:text-neutral-600">/</span>
          <span className="text-sm font-semibold text-slate-900 dark:text-neutral-100 truncate">
            {pageNames[currentPage] || 'Dashboard'}
          </span>
        </div>
      </div>

      {/* Center: Month Selector Navigation */}
      <div className="flex items-center bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-1 text-xs shrink-0">
        <button
          onClick={handlePrevMonth}
          className="p-1 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100 hover:bg-white dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
          title="Mês anterior"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="px-2.5 py-0.5 flex items-center gap-1.5 font-semibold text-slate-800 dark:text-neutral-200 whitespace-nowrap">
          <Calendar className="w-3.5 h-3.5 text-accent" />
          <span>{getMonthYearLabel(selectedMonth)}</span>
        </div>

        <button
          onClick={handleNextMonth}
          className="p-1 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100 hover:bg-white dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
          title="Próximo mês"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Right: Search, Privacy, Notifications, Light/Dark Toggle, Quick Add */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Mobile Search Icon Button */}
        <button
          onClick={() => {
            setMobileSearchOpen(!mobileSearchOpen);
            setTimeout(() => mobileInputRef.current?.focus(), 100);
          }}
          className="p-2 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 md:hidden cursor-pointer"
          aria-label="Buscar"
          title="Buscar lançamentos, orçamentos e metas"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Global Live Search Bar with Results Dropdown (Desktop & Tablet) */}
        <div ref={searchContainerRef} className="relative hidden md:block w-52 lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={globalSearchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setGlobalSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Buscar transações, metas... (Ctrl+K)"
            className="w-full pl-8 pr-12 py-1.5 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-accent transition-colors"
          />

          {globalSearchQuery ? (
            <button
              onClick={() => {
                setGlobalSearchQuery('');
                setSearchOpen(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-neutral-200 cursor-pointer"
              title="Limpar busca"
            >
              <X className="w-3 h-3" />
            </button>
          ) : (
            <kbd className="hidden lg:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[9px] font-mono text-slate-500 dark:text-neutral-500 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded pointer-events-none">
              ⌘K
            </kbd>
          )}

          {/* Search Results Dropdown Overlay */}
          {searchOpen && (
            <div className="absolute right-0 left-0 top-full mt-2 w-80 lg:w-96 bg-white/98 dark:bg-neutral-900/98 backdrop-blur-xl border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-200/80 dark:divide-neutral-800/80">
              {/* Header */}
              <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-neutral-950/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400">
                <span className="font-semibold text-slate-800 dark:text-neutral-300">
                  {query
                    ? `${searchResults.totalCount} resultado(s) para "${globalSearchQuery}"`
                    : 'Busca Rápida no Aura Finance'}
                </span>
                <span className="text-[10px] text-slate-400 dark:text-neutral-500 font-mono">ESC para fechar</span>
              </div>

              {/* No query: Quick suggestions */}
              {!query && (
                <div className="p-3.5 space-y-2 text-xs">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-500 block">
                    Sugestões Rápidas
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Salário', 'Mercado', 'Aluguel', 'Reserva', 'Cartão', 'Netflix'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setGlobalSearchQuery(tag);
                          searchInputRef.current?.focus();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-neutral-950 hover:bg-slate-200 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-300 text-[11px] font-medium cursor-pointer transition-colors"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Has Query: Categorized Results */}
              {query && (
                <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-200/70 dark:divide-neutral-800/60">
                  {/* Category 1: TRANSAÇÕES */}
                  {searchResults.transactions.length > 0 && (
                    <div className="p-2.5">
                      <div className="px-2 py-1 text-[11px] font-bold text-slate-500 dark:text-neutral-400 flex items-center justify-between">
                        <span>Transações Encontradas</span>
                        <span className="text-[10px] text-slate-400 dark:text-neutral-500">
                          {searchResults.transactions.length} item(ns)
                        </span>
                      </div>
                      <div className="space-y-1 mt-1">
                        {searchResults.transactions.map((t) => (
                          <div
                            key={t.id}
                            onClick={handleSelectTransaction}
                            className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-neutral-800/80 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  t.type === 'income'
                                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {t.type === 'income' ? (
                                  <TrendingUp className="w-3.5 h-3.5" />
                                ) : (
                                  <TrendingDown className="w-3.5 h-3.5" />
                                )}
                              </div>
                              <div className="truncate">
                                <span className="text-xs font-semibold text-slate-900 dark:text-neutral-200 block truncate group-hover:text-accent">
                                  {t.name}
                                </span>
                                <span className="text-[10px] text-slate-500 dark:text-neutral-500 flex items-center gap-1.5">
                                  <span>{t.category}</span>
                                  <span>·</span>
                                  <span>{formatDateBR(t.date)}</span>
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0 ml-2">
                              <span
                                className={`text-xs font-mono tabular-nums font-bold block ${
                                  t.type === 'income'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {t.type === 'income' ? '+' : '-'}
                                {formatBRL(t.amount, settings.privacyMode)}
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-neutral-500 font-medium">
                                {t.status === 'paid' ? 'Pago' : 'Pendente'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Category 2: ORÇAMENTOS E LIMITES */}
                  {searchResults.budgets.length > 0 && (
                    <div className="p-2.5">
                      <div className="px-2 py-1 text-[11px] font-bold text-slate-500 dark:text-neutral-400 flex items-center justify-between">
                        <span>Orçamentos de Categoria</span>
                        <span className="text-[10px] text-slate-400 dark:text-neutral-500">
                          {searchResults.budgets.length} teto(s)
                        </span>
                      </div>
                      <div className="space-y-1.5 mt-1">
                        {searchResults.budgets.map((b) => (
                          <div
                            key={b.category}
                            onClick={handleSelectBudget}
                            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-neutral-800/80 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-semibold text-slate-900 dark:text-neutral-200 flex items-center gap-1.5 group-hover:text-accent">
                                <PieChart className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                                {b.category}
                              </span>
                              <span
                                className={`text-[10px] font-mono tabular-nums font-bold ${
                                  b.percent > 100
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : b.percent >= 80
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-500 dark:text-neutral-400'
                                }`}
                              >
                                {b.percent.toFixed(0)}% usado
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-200 dark:bg-neutral-950 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  b.percent > 100
                                    ? 'bg-rose-500'
                                    : b.percent >= 80
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(100, b.percent)}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-neutral-400 mt-1">
                              <span>Gasto: {formatBRL(b.currentSpent, settings.privacyMode)}</span>
                              <span>Teto: {formatBRL(b.limit, settings.privacyMode)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Category 3: METAS FINANCEIRAS */}
                  {searchResults.goals.length > 0 && (
                    <div className="p-2.5">
                      <div className="px-2 py-1 text-[11px] font-bold text-slate-500 dark:text-neutral-400 flex items-center justify-between">
                        <span>Metas Financeiras</span>
                        <span className="text-[10px] text-slate-400 dark:text-neutral-500">
                          {searchResults.goals.length} meta(s)
                        </span>
                      </div>
                      <div className="space-y-1.5 mt-1">
                        {searchResults.goals.map((g) => {
                          const pct =
                            g.targetAmount > 0
                              ? Math.min(100, (g.currentAmount / g.targetAmount) * 100)
                              : 0;
                          return (
                            <div
                              key={g.id}
                              onClick={handleSelectGoal}
                              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-neutral-800/80 transition-colors cursor-pointer group"
                            >
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-semibold text-slate-900 dark:text-neutral-200 flex items-center gap-1.5 group-hover:text-accent">
                                  <Target className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                                  {g.title}
                                </span>
                                <span className="text-[10px] font-mono tabular-nums font-bold text-cyan-600 dark:text-cyan-400">
                                  {pct.toFixed(0)}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-200 dark:bg-neutral-950 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-cyan-500 rounded-full"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-neutral-400 mt-1">
                                <span>{formatBRL(g.currentAmount, settings.privacyMode)}</span>
                                <span>Alvo: {formatBRL(g.targetAmount, settings.privacyMode)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Empty state when nothing matches */}
                  {searchResults.totalCount === 0 && (
                    <div className="p-6 text-center text-xs text-slate-500 dark:text-neutral-400 space-y-1">
                      <p className="font-semibold text-slate-800 dark:text-neutral-300">
                        Nenhum resultado encontrado para &quot;{globalSearchQuery}&quot;
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-500">
                        Tente buscar por nome de transação, categoria de orçamento ou título de meta.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Footer Quick Links */}
              <div className="p-2.5 bg-slate-50 dark:bg-neutral-950/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400">
                <button
                  type="button"
                  onClick={() => {
                    onNavigatePage('transactions');
                    setSearchOpen(false);
                  }}
                  className="hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer flex items-center gap-1 font-medium"
                >
                  <span>Ver todas as transações</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigatePage('budgets');
                    setSearchOpen(false);
                  }}
                  className="hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer font-medium"
                >
                  Orçamentos
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Search Overlay Modal */}
        {mobileSearchOpen && (
          <div className="fixed inset-0 z-50 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md p-4 flex flex-col md:hidden">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 dark:text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={mobileInputRef}
                  type="text"
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder="Buscar transações, metas, orçamentos..."
                  className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-accent"
                />
                {globalSearchQuery && (
                  <button
                    onClick={() => setGlobalSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                onClick={() => setMobileSearchOpen(false)}
                className="px-3 py-2 text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4">
              {searchResults.transactions.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-500">
                    Transações ({searchResults.transactions.length})
                  </span>
                  {searchResults.transactions.map((t) => (
                    <div
                      key={t.id}
                      onClick={handleSelectTransaction}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <span className="text-xs font-semibold text-slate-900 dark:text-neutral-200 block">
                          {t.name}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-neutral-500">
                          {t.category} · {formatDateBR(t.date)}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-mono tabular-nums font-bold ${
                          t.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatBRL(t.amount, settings.privacyMode)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {searchResults.budgets.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-500">
                    Orçamentos ({searchResults.budgets.length})
                  </span>
                  {searchResults.budgets.map((b) => (
                    <div
                      key={b.category}
                      onClick={handleSelectBudget}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 cursor-pointer"
                    >
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-900 dark:text-neutral-200">
                          {b.category}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                          {b.percent.toFixed(0)}%
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-neutral-500 font-mono tabular-nums">
                        {formatBRL(b.currentSpent, settings.privacyMode)} de{' '}
                        {formatBRL(b.limit, settings.privacyMode)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {searchResults.goals.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-500">
                    Metas ({searchResults.goals.length})
                  </span>
                  {searchResults.goals.map((g) => (
                    <div
                      key={g.id}
                      onClick={handleSelectGoal}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 cursor-pointer"
                    >
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-900 dark:text-neutral-200">
                          {g.title}
                        </span>
                        <span className="text-cyan-600 dark:text-cyan-400 font-mono tabular-nums">
                          {((g.currentAmount / g.targetAmount) * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-neutral-500 font-mono tabular-nums">
                        {formatBRL(g.currentAmount, settings.privacyMode)} de{' '}
                        {formatBRL(g.targetAmount, settings.privacyMode)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {query && searchResults.totalCount === 0 && (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-neutral-400">
                  Nenhum resultado encontrado para &quot;{globalSearchQuery}&quot;
                </div>
              )}
            </div>
          </div>
        )}

        {/* App Mode Switcher: Simulação vs Realista */}
        <button
          onClick={() => switchAppMode(appMode === 'simulation' ? 'realistic' : 'simulation')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            appMode === 'simulation'
              ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 shadow-xs'
              : 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 shadow-xs'
          }`}
          title={
            appMode === 'simulation'
              ? 'Modo Simulação Ativo (Dados fictícios de teste). Clique para alternar para o Modo Realista.'
              : 'Modo Realista Ativo (Seus dados reais). Clique para alternar para o Modo Simulação de teste.'
          }
        >
          {appMode === 'simulation' ? (
            <>
              <FlaskConical className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Simulação</span>
            </>
          ) : (
            <>
              <Briefcase className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">Modo Real</span>
            </>
          )}
        </button>

        {/* Privacy Mode Toggle */}
        <button
          onClick={togglePrivacyMode}
          className={`p-2 rounded-xl border transition-all cursor-pointer ${
            settings.privacyMode
              ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 shadow-xs'
              : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 hover:border-slate-300 dark:hover:border-neutral-700'
          }`}
          title={settings.privacyMode ? 'Modo Privacidade ativo (Valores ocultos)' : 'Ocultar valores na tela'}
          aria-label="Alternar modo privacidade"
        >
          {settings.privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>

        {/* Notifications Bell with Visual Alert Badge & Dropdown */}
        <NotificationsBell onNavigatePage={onNavigatePage} />

        {/* Theme Light/Dark Toggle ("Botão Luz") */}
        <button
          onClick={toggleTheme}
          className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            settings.theme === 'dark'
              ? 'bg-neutral-950 border-neutral-800 text-amber-300 hover:bg-amber-500/15 hover:border-amber-500/40 shadow-[0_0_12px_-4px_rgba(251,191,36,0.35)]'
              : 'bg-amber-50 border-amber-200 text-slate-800 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 shadow-xs'
          }`}
          title={settings.theme === 'dark' ? 'Acender tema claro' : 'Mudar para tema escuro'}
          aria-label={settings.theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
        >
          {settings.theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden xl:inline">Claro</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-600" />
              <span className="hidden xl:inline">Escuro</span>
            </>
          )}
        </button>

        {/* Quick Add Button */}
        <button
          onClick={onOpenQuickAdd}
          className="btn-luminous flex items-center gap-1.5 px-3.5 py-2 font-bold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Novo</span>
        </button>
      </div>
    </header>
  );
};


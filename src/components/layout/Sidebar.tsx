import React from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  PieChart,
  CalendarDays,
  Repeat,
  Tv,
  CreditCard,
  Target,
  Sparkles,
  BarChart3,
  FileText,
  Settings,
  X,
  Lock,
  FlaskConical,
  Briefcase,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

export type PageId =
  | 'dashboard'
  | 'transactions'
  | 'incomes'
  | 'expenses'
  | 'budgets'
  | 'fixed-bills'
  | 'subscriptions'
  | 'installments'
  | 'goals'
  | 'forecasts'
  | 'calendar'
  | 'analytics'
  | 'reports'
  | 'settings';

interface SidebarProps {
  currentPage: PageId;
  setCurrentPage: (page: PageId) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  setCurrentPage,
  isOpen,
  onClose,
}) => {
  const { lockSession, upcomingBillsCount, appMode, switchAppMode } = useFinance();

  const navItems: { id: PageId; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transações', icon: ArrowLeftRight },
    { id: 'incomes', label: 'Receitas', icon: TrendingUp },
    { id: 'expenses', label: 'Despesas', icon: TrendingDown },
    { id: 'budgets', label: 'Orçamento', icon: PieChart },
    { id: 'fixed-bills', label: 'Contas Fixas', icon: Repeat, badge: upcomingBillsCount },
    { id: 'subscriptions', label: 'Assinaturas', icon: Tv },
    { id: 'installments', label: 'Parcelamentos', icon: CreditCard },
    { id: 'goals', label: 'Metas', icon: Target },
    { id: 'forecasts', label: 'Previsões', icon: Sparkles },
    { id: 'calendar', label: 'Calendário', icon: CalendarDays },
    { id: 'analytics', label: 'Análises', icon: BarChart3 },
    { id: 'reports', label: 'Relatórios', icon: FileText },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 dark:bg-neutral-950/75 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white dark:bg-neutral-900 border-r border-slate-200 dark:border-neutral-800/80 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="btn-luminous w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0">
              A
            </div>
            <div>
              <span className="text-base font-bold text-slate-900 dark:text-neutral-100 tracking-tight block leading-tight">
                Aura Finance
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-neutral-400 font-medium">
                Gestão Privada
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 lg:hidden rounded-md cursor-pointer"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentPage(item.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-accent-subtle text-accent border border-accent-subtle font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800/60 hover:text-slate-900 dark:hover:text-neutral-100 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-accent' : 'text-slate-400 dark:text-neutral-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Mode Switcher Block */}
        <div className="p-3 border-t border-slate-200 dark:border-neutral-800 space-y-2">
          <button
            onClick={() => switchAppMode(appMode === 'simulation' ? 'realistic' : 'simulation')}
            className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
              appMode === 'simulation'
                ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20'
                : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              {appMode === 'simulation' ? (
                <FlaskConical className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <span className="truncate">
                {appMode === 'simulation' ? 'Modo Simulação' : 'Modo Realista'}
              </span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700/60 text-slate-700 dark:text-neutral-300 whitespace-nowrap shrink-0">
              Alternar
            </span>
          </button>

          <button
            onClick={lockSession}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4 shrink-0" />
            <span>Trancar Sessão</span>
          </button>
        </div>
      </aside>
    </>
  );
};

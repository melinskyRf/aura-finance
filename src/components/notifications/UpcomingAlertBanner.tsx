import React, { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  Tv,
  Repeat,
  CreditCard,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  X,
  Bell,
  Sparkles,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { DueNotificationItem } from '../../types/finance';
import { formatBRL, formatDateBR } from '../../utils/formatters';

interface UpcomingAlertBannerProps {
  onNavigateToBills?: () => void;
}

export const UpcomingAlertBanner: React.FC<UpcomingAlertBannerProps> = ({ onNavigateToBills }) => {
  const { dueIn3DaysItems, markDueItemAsPaid, settings } = useFinance();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || dueIn3DaysItems.length === 0) {
    return null;
  }

  const getDaysBadge = (days: number) => {
    if (days < 0) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse">
          Atrasado ({Math.abs(days)}d)
        </span>
      );
    }
    if (days === 0) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
          Vence Hoje!
        </span>
      );
    }
    if (days === 1) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
          Vence Amanhã
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
        Vence em {days} dias
      </span>
    );
  };

  const getItemIcon = (type: DueNotificationItem['type']) => {
    switch (type) {
      case 'subscription':
        return <Tv className="w-4 h-4 text-purple-400" />;
      case 'installment':
        return <CreditCard className="w-4 h-4 text-amber-400" />;
      default:
        return <Repeat className="w-4 h-4 text-rose-400" />;
    }
  };

  const totalDueAmount = dueIn3DaysItems.reduce((acc, it) => acc + it.amount, 0);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 surface-card p-4 sm:p-5 transition-all">
      {/* Header bar of the alert */}
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-500/20 border border-rose-200 dark:border-rose-500/40 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Atenção: {dueIn3DaysItems.length} conta(s) com vencimento nos próximos 3 dias
              </h3>
              <span className="hidden md:inline text-xs font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                · Total: {formatBRL(totalDueAmount, settings.privacyMode)}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
              Evite juros e multas quitando ou agendando essas pendências com 1 clique abaixo.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 hover:bg-white dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
            title={isCollapsed ? 'Expandir' : 'Recolher'}
          >
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 hover:bg-white dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
            title="Ocultar aviso temporariamente"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* List of Due Items */}
      {!isCollapsed && (
        <div className="mt-4 pt-3 border-t border-rose-200/70 dark:border-neutral-800/80 space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {dueIn3DaysItems.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-white dark:bg-neutral-950/80 border border-slate-200 dark:border-neutral-800/90 flex flex-col justify-between hover:border-slate-300 dark:hover:border-neutral-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shrink-0">
                      {getItemIcon(item.type)}
                    </div>
                    <div className="truncate">
                      <div className="font-semibold text-xs text-slate-900 dark:text-neutral-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-neutral-400">
                        {item.category} · Dia {item.dueDay}
                      </div>
                    </div>
                  </div>

                  {getDaysBadge(item.daysRemaining)}
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-neutral-900 flex items-center justify-between">
                  <span className="font-mono tabular-nums font-bold text-xs text-slate-900 dark:text-neutral-100">
                    {formatBRL(item.amount, settings.privacyMode)}
                  </span>

                  <button
                    onClick={() => markDueItemAsPaid(item)}
                    className="btn-luminous flex items-center gap-1.5 px-3 py-1 font-semibold rounded-lg text-[11px] cursor-pointer"
                    title="Registrar pagamento agora"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Pagar Agora</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {onNavigateToBills && (
            <div className="pt-2 flex justify-end">
              <button
                onClick={onNavigateToBills}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:opacity-80 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Ver todas as contas fixas e assinaturas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

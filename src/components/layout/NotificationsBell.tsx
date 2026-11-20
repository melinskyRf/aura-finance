import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Bell,
  Clock,
  CheckCircle2,
  Tv,
  Repeat,
  AlertCircle,
  X,
  CreditCard,
  ChevronRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { DueNotificationItem } from '../../types/finance';
import { formatBRL, formatDateBR } from '../../utils/formatters';
import { PageId } from './Sidebar';

interface NotificationsBellProps {
  onNavigatePage: (page: PageId) => void;
}

export const NotificationsBell: React.FC<NotificationsBellProps> = ({ onNavigatePage }) => {
  const {
    fixedBills,
    subscriptions,
    selectedMonth,
    settings,
    markDueItemAsPaid,
    dueIn3DaysItems,
  } = useFinance();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Filter items specifically for Contas Fixas and Assinaturas due in the next 3 days
  const filteredAlerts = useMemo<DueNotificationItem[]>(() => {
    return dueIn3DaysItems.filter(
      (item) => item.type === 'fixed_bill' || item.type === 'subscription'
    );
  }, [dueIn3DaysItems]);

  const totalUrgent = filteredAlerts.length;

  const getUrgencyBadge = (days: number) => {
    if (days < 0) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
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
        Em {days} dias
      </span>
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button with Visual Alert Badge */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2 rounded-xl border relative transition-all cursor-pointer ${
          totalUrgent > 0
            ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 shadow-xs'
            : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 hover:border-slate-300 dark:hover:border-neutral-700'
        }`}
        title={
          totalUrgent > 0
            ? `${totalUrgent} conta(s) ou assinatura(s) com vencimento nos próximos 3 dias`
            : 'Notificações de contas e assinaturas'
        }
        aria-label="Abrir notificações de contas"
      >
        <Bell className="w-4 h-4" />

        {/* Visual Alert Badge */}
        {totalUrgent > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-neutral-900 shadow-md tabular-nums">
            {totalUrgent}
          </span>
        )}
      </button>

      {/* Dropdown with detailed alerts */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-84 sm:w-96 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-4 z-50 text-xs">
          {/* Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-neutral-800 mb-3">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 dark:text-neutral-100">Contas & Assinaturas</span>
              {totalUrgent > 0 ? (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                  {totalUrgent} a vencer em ≤ 3 dias
                </span>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-neutral-500">Próximos 3 dias</span>
              )}
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-neutral-200 p-1 rounded-md hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
              aria-label="Fechar notificações"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* List or Empty State */}
          {filteredAlerts.length === 0 ? (
            <div className="py-6 text-center text-slate-500 dark:text-neutral-400 space-y-1">
              <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-emerald-600 dark:text-emerald-400 font-semibold text-xs">Tudo em dia!</div>
              <p className="text-[11px] text-slate-500 dark:text-neutral-500 max-w-xs mx-auto">
                Nenhuma conta fixa ou assinatura possui vencimento previsto para os próximos 3 dias.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {filteredAlerts.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800/90 flex items-center justify-between gap-3 hover:border-slate-300 dark:hover:border-neutral-700 transition-colors"
                >
                  <div className="flex items-center gap-2.5 truncate flex-1">
                    <div className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shrink-0">
                      {item.type === 'subscription' ? (
                        <Tv className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      ) : (
                        <Repeat className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                      )}
                    </div>
                    <div className="truncate">
                      <div className="font-semibold text-slate-900 dark:text-neutral-100 truncate text-xs">
                        {item.title}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-500 dark:text-neutral-400">
                          {item.type === 'subscription' ? 'Assinatura' : 'Conta Fixa'} · Dia {item.dueDay}
                        </span>
                        {getUrgencyBadge(item.daysRemaining)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums font-bold text-xs text-slate-900 dark:text-neutral-100">
                      {formatBRL(item.amount, settings.privacyMode)}
                    </div>
                    <button
                      onClick={() => markDueItemAsPaid(item)}
                      className="btn-luminous mt-1 px-2.5 py-1 font-semibold rounded-md text-[10px] cursor-pointer flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Pagar</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Footer quick links */}
          <div className="pt-3 mt-3 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between text-xs">
            <button
              onClick={() => {
                setIsOpen(false);
                onNavigatePage('fixed-bills');
              }}
              className="text-slate-600 dark:text-neutral-400 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium flex items-center gap-1 cursor-pointer"
            >
              <span>Contas Fixas</span>
              <ChevronRight className="w-3 h-3" />
            </button>
            <button
              onClick={() => {
                setIsOpen(false);
                onNavigatePage('subscriptions');
              }}
              className="text-slate-600 dark:text-neutral-400 hover:text-purple-600 dark:hover:text-purple-400 font-medium flex items-center gap-1 cursor-pointer"
            >
              <span>Assinaturas</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

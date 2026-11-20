import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Clock,
  Tv,
  Repeat,
  CreditCard,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatBRL, formatDateBR, getDaysInMonth, getMonthYearLabel, getPreviousYearMonth } from '../../utils/formatters';

export const CalendarPage: React.FC = () => {
  const {
    transactions,
    fixedBills,
    subscriptions,
    installments,
    selectedMonth,
    setSelectedMonth,
    settings,
  } = useFinance();

  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  const totalDays = getDaysInMonth(year, month);
  // First day of month (0 = Sun, 1 = Mon, ...)
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();

  // Aggregate items by day of the month
  interface CalendarEvent {
    id: string;
    day: number;
    title: string;
    amount: number;
    type: 'income' | 'expense';
    source: 'transaction' | 'fixed_bill' | 'subscription' | 'installment';
    status: 'paid' | 'pending';
  }

  const eventsByDay: Record<number, CalendarEvent[]> = {};

  // 1. Transactions in this month
  transactions
    .filter((t) => t.date.startsWith(selectedMonth))
    .forEach((tx) => {
      const day = parseInt(tx.date.split('-')[2], 10);
      if (!eventsByDay[day]) eventsByDay[day] = [];
      eventsByDay[day].push({
        id: tx.id,
        day,
        title: tx.name,
        amount: tx.amount,
        type: tx.type,
        source: 'transaction',
        status: tx.status,
      });
    });

  // 2. Fixed Bills for this month
  fixedBills.forEach((bill) => {
    if (!bill.isActive) return;
    const isPaid = bill.paidMonths.includes(selectedMonth);
    const day = Math.min(bill.dueDay, totalDays);
    if (!eventsByDay[day]) eventsByDay[day] = [];
    // Only add if not already present as transaction
    const alreadyAsTx = eventsByDay[day].some((e) => e.title.toLowerCase().includes(bill.name.toLowerCase()));
    if (!alreadyAsTx) {
      eventsByDay[day].push({
        id: `fb-${bill.id}`,
        day,
        title: bill.name,
        amount: bill.amount,
        type: 'expense',
        source: 'fixed_bill',
        status: isPaid ? 'paid' : 'pending',
      });
    }
  });

  // 3. Subscriptions
  subscriptions.forEach((sub) => {
    if (!sub.isActive) return;
    if (sub.nextBillingDate.startsWith(selectedMonth)) {
      const day = parseInt(sub.nextBillingDate.split('-')[2], 10);
      if (!eventsByDay[day]) eventsByDay[day] = [];
      const alreadyAsTx = eventsByDay[day].some((e) => e.title.toLowerCase().includes(sub.name.toLowerCase()));
      if (!alreadyAsTx) {
        eventsByDay[day].push({
          id: `sub-${sub.id}`,
          day,
          title: sub.name,
          amount: sub.amount,
          type: 'expense',
          source: 'subscription',
          status: 'pending',
        });
      }
    }
  });

  // 4. Installments
  installments.forEach((inst) => {
    const day = Math.min(inst.dueDay, totalDays);
    if (!eventsByDay[day]) eventsByDay[day] = [];
    const alreadyAsTx = eventsByDay[day].some((e) => e.title.toLowerCase().includes(inst.name.toLowerCase()));
    if (!alreadyAsTx) {
      eventsByDay[day].push({
        id: `inst-${inst.id}`,
        day,
        title: `${inst.name} (${inst.currentInstallment}/${inst.totalInstallments})`,
        amount: inst.installmentAmount,
        type: 'expense',
        source: 'installment',
        status: 'pending',
      });
    }
  });

  // Sort events inside each day: income first, then expense
  Object.keys(eventsByDay).forEach((d) => {
    eventsByDay[Number(d)].sort((a, b) => (a.type === 'income' ? -1 : 1));
  });

  // Timeline list for all days with events
  const daysWithEvents = Object.keys(eventsByDay)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Calendário Financeiro</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Mapeamento diário de salários, assinaturas, boletos e parcelas a vencer
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-neutral-200">
            {getMonthYearLabel(selectedMonth)}
          </span>
        </div>
      </div>

      {/* Main Grid: Calendar View & Day Events Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          {/* Days of week */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 dark:text-neutral-400 pb-2 border-b border-slate-200 dark:border-neutral-800 mb-2">
            <span>Dom</span>
            <span>Seg</span>
            <span>Ter</span>
            <span>Qua</span>
            <span>Qui</span>
            <span>Sex</span>
            <span>Sáb</span>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {/* Empty offset days */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="h-20 sm:h-24 rounded-xl bg-slate-50/60 dark:bg-neutral-950/20" />
            ))}

            {/* Actual Days */}
            {Array.from({ length: totalDays }).map((_, i) => {
              const dayNum = i + 1;
              const dayEvents = eventsByDay[dayNum] || [];
              const isSelected = selectedDay === dayNum;

              let hasIncome = false;
              let hasExpense = false;
              dayEvents.forEach((e) => {
                if (e.type === 'income') hasIncome = true;
                if (e.type === 'expense') hasExpense = true;
              });

              return (
                <div
                  key={`day-${dayNum}`}
                  onClick={() => setSelectedDay(selectedDay === dayNum ? null : dayNum)}
                  className={`h-20 sm:h-24 p-1.5 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-neutral-800 border-emerald-500 shadow-md ring-1 ring-emerald-500'
                      : dayEvents.length > 0
                      ? 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700'
                      : 'bg-slate-50/40 dark:bg-neutral-950/40 border-slate-200/60 dark:border-neutral-800/40 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-mono tabular-nums font-bold ${
                        isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-neutral-300'
                      }`}
                    >
                      {String(dayNum).padStart(2, '0')}
                    </span>
                    <div className="flex gap-1">
                      {hasIncome && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />}
                      {hasExpense && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400" />}
                    </div>
                  </div>

                  {/* Micro snippets */}
                  <div className="space-y-0.5 overflow-hidden">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className={`text-[9px] truncate px-1 py-0.5 rounded ${
                          ev.type === 'income'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {ev.type === 'income' ? '+' : '-'} {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <span className="text-[9px] text-slate-400 dark:text-neutral-500 block px-1">
                        +{dayEvents.length - 2} mais
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Day or Month Timeline List */}
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex flex-col justify-between surface-card">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-neutral-800 mb-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                {selectedDay
                  ? `Lançamentos do Dia ${String(selectedDay).padStart(2, '0')}/${monthStr}`
                  : 'Próximos Vencimentos do Mês'}
              </h2>
              {selectedDay && (
                <button
                  onClick={() => setSelectedDay(null)}
                  className="text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Ver todos
                </button>
              )}
            </div>

            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {(selectedDay ? [selectedDay] : daysWithEvents).map((d) => {
                const dayEvents = eventsByDay[d] || [];
                if (dayEvents.length === 0) return null;

                return (
                  <div key={`timeline-day-${d}`} className="space-y-2">
                    <div className="text-[11px] font-mono font-semibold text-slate-500 dark:text-neutral-400 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 flex items-center justify-center text-slate-800 dark:text-neutral-200 tabular-nums">
                        {String(d).padStart(2, '0')}
                      </span>
                      <span>de {getMonthYearLabel(selectedMonth)}</span>
                    </div>

                    <div className="space-y-1.5 pl-2 border-l border-slate-200 dark:border-neutral-800 ml-3">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-2 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800/80 flex items-center justify-between text-xs"
                        >
                          <div className="truncate pr-2">
                            <div className="font-semibold text-slate-800 dark:text-neutral-200 truncate">{ev.title}</div>
                            <div className="text-[10px] text-slate-500 dark:text-neutral-400 flex items-center gap-1.5 mt-0.5">
                              {ev.status === 'paid' ? (
                                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                                  <CheckCircle2 className="w-3 h-3" /> Pago/Recebido
                                </span>
                              ) : (
                                <span className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                                  <Clock className="w-3 h-3" /> Pendente
                                </span>
                              )}
                            </div>
                          </div>

                          <span
                            className={`font-mono tabular-nums font-bold shrink-0 ${
                              ev.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-neutral-100'
                            }`}
                          >
                            {ev.type === 'income' ? '+' : '-'}
                            {formatBRL(ev.amount, settings.privacyMode)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

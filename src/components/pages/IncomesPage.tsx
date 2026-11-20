import React, { useState } from 'react';
import {
  TrendingUp,
  Plus,
  Repeat,
  CheckCircle2,
  Clock,
  Trash2,
  Edit2,
  Calendar,
  Briefcase,
  DollarSign,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Transaction } from '../../types/finance';
import { formatBRL, formatDateBR } from '../../utils/formatters';
import { TransactionModal } from '../modals/TransactionModal';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

export const IncomesPage: React.FC = () => {
  const { transactions, deleteTransaction, updateTransaction, selectedMonth, settings } = useFinance();

  const [modalOpen, setModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Income transactions
  const monthIncomes = transactions.filter(
    (t) => t.type === 'income' && t.date.startsWith(selectedMonth)
  );

  const totalReceived = monthIncomes
    .filter((t) => t.status === 'paid')
    .reduce((acc, c) => acc + c.amount, 0);

  const totalPending = monthIncomes
    .filter((t) => t.status === 'pending')
    .reduce((acc, c) => acc + c.amount, 0);

  const totalMonthIncome = totalReceived + totalPending;

  const recurringIncomes = monthIncomes.filter((t) => t.isRecurring);

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const toggleStatus = (tx: Transaction) => {
    updateTransaction(tx.id, {
      status: tx.status === 'paid' ? 'pending' : 'paid',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Gestão de Receitas</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Controle de salários, freelas, rendimentos e receitas recorrentes
          </p>
        </div>

        <button
          onClick={() => {
            setTxToEdit(null);
            setModalOpen(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 btn-luminous font-semibold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Receita</span>
        </button>
      </div>

      {/* Income Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Total Recebido (Efetivado)</span>
          <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {formatBRL(totalReceived, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Já na conta</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">A Receber no Mês</span>
          <div className="text-lg font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
            {formatBRL(totalPending, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Previsão confirmada</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Total Previsto no Mês</span>
          <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
            {formatBRL(totalMonthIncome, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Recebido + a receber</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Receitas Recorrentes</span>
          <div className="text-lg font-bold font-mono tabular-nums text-purple-600 dark:text-purple-400 mt-1">
            {recurringIncomes.length} fonte(s)
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block font-mono tabular-nums">
            {formatBRL(
              recurringIncomes.reduce((acc, c) => acc + c.amount, 0),
              settings.privacyMode
            )}
            /mês
          </span>
        </div>
      </div>

      {/* Incomes Table */}
      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 overflow-hidden surface-card">
        <div className="p-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Lançamentos de Receita</h2>
          <span className="text-xs text-slate-500 dark:text-neutral-400">{monthIncomes.length} lançamento(s)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-400 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Nome / Fonte</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Recorrência</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-neutral-800/60">
              {monthIncomes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-neutral-400">
                    Nenhuma receita cadastrada neste mês.
                  </td>
                </tr>
              ) : (
                monthIncomes.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-neutral-800/40 transition-colors group">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-neutral-300">
                      {formatDateBR(tx.date)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-neutral-100">{tx.name}</div>
                      {tx.description && (
                        <div className="text-[11px] text-slate-500 dark:text-neutral-400 truncate max-w-xs">
                          {tx.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-neutral-300">{tx.category}</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-neutral-400">
                      {tx.isRecurring ? (
                        <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 font-medium">
                          <Repeat className="w-3 h-3" />
                          <span>Dia {tx.recurrenceDay || 5}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-neutral-500">Única</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleStatus(tx)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                          tx.status === 'paid'
                            ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                            : 'text-amber-700 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                        }`}
                      >
                        {tx.status === 'paid' ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Recebido</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" />
                            <span>Pendente</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                      +{formatBRL(tx.amount, settings.privacyMode)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100">
                        <button
                          onClick={() => {
                            setTxToEdit(tx);
                            setModalOpen(true);
                          }}
                          className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(tx.id, tx.name)}
                          className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setTxToEdit(null);
        }}
        transactionToEdit={txToEdit}
        defaultType="income"
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Excluir Receita"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir a receita "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Excluir Receita"
        onConfirm={() => {
          if (deleteTarget) {
            deleteTransaction(deleteTarget.id);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

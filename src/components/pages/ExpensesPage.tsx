import React, { useState } from 'react';
import {
  TrendingDown,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Clock,
  CreditCard,
  Repeat,
  AlertCircle,
  Filter,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Transaction } from '../../types/finance';
import { formatBRL, formatDateBR } from '../../utils/formatters';
import { TransactionModal } from '../modals/TransactionModal';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

export const ExpensesPage: React.FC = () => {
  const {
    transactions,
    deleteTransaction,
    updateTransaction,
    selectedMonth,
    settings,
    categories,
    summary,
  } = useFinance();

  const [modalOpen, setModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('all');

  const monthExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.date.startsWith(selectedMonth)
  );

  const filteredExpenses =
    categoryFilter === 'all'
      ? monthExpenses
      : monthExpenses.filter((t) => t.category === categoryFilter);

  const totalPaid = monthExpenses
    .filter((t) => t.status === 'paid')
    .reduce((acc, c) => acc + c.amount, 0);

  const totalPending = monthExpenses
    .filter((t) => t.status === 'pending')
    .reduce((acc, c) => acc + c.amount, 0);

  const highestExpense = monthExpenses.reduce((max, c) => (c.amount > max ? c.amount : max), 0);

  const installmentExpensesTotal = monthExpenses
    .filter((t) => t.isInstallment)
    .reduce((acc, c) => acc + c.amount, 0);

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
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Gestão de Despesas</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Controle minucioso de saídas, gastos fixos, variáveis e faturas de cartão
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
          <span>Nova Despesa</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Total Pago no Mês</span>
          <div className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
            {formatBRL(totalPaid, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Débitos já liquidados</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">A Pagar / Pendente</span>
          <div className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {formatBRL(totalPending, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Boletos e faturas em aberto</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Média Diária de Gastos</span>
          <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
            {formatBRL(summary.dailyAverageExpense, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Por dia decorrido</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Maior Gasto do Mês</span>
          <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
            {formatBRL(highestExpense, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block font-mono tabular-nums">
            Parcelas somam {formatBRL(installmentExpensesTotal, settings.privacyMode)}
          </span>
        </div>
      </div>

      {/* Filter and Table */}
      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 overflow-hidden surface-card">
        <div className="p-4 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Despesas Registradas</h2>
            <span className="text-xs text-slate-500 dark:text-neutral-400 font-mono tabular-nums">
              ({filteredExpenses.length} itens · {formatBRL(filteredExpenses.reduce((a, b) => a + b.amount, 0), settings.privacyMode)})
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-800 dark:text-neutral-200"
            >
              <option value="all">Todas as Categorias</option>
              {categories
                .filter((c) => c.type === 'expense' || c.type === 'both')
                .map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-400 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Nome / Despesa</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Pagamento</th>
                <th className="py-3 px-4">Parcela / Recorrência</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-neutral-800/60">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 dark:text-neutral-400">
                    Nenhuma despesa encontrada neste mês para o filtro selecionado.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((tx) => (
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
                    <td className="py-3 px-4 text-slate-500 dark:text-neutral-400 capitalize">
                      {tx.paymentMethod || 'outro'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-neutral-300">
                      {tx.isInstallment ? (
                        <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400 text-[11px]">
                          {tx.installmentCurrent} de {tx.installmentTotal}x
                        </span>
                      ) : tx.isRecurring ? (
                        <span className="text-cyan-600 dark:text-cyan-400 text-[11px] flex items-center gap-1">
                          <Repeat className="w-3 h-3" />
                          <span>Dia {tx.recurrenceDay || 10}</span>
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
                            <span>Pago</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" />
                            <span>Pendente</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-neutral-100">
                      -{formatBRL(tx.amount, settings.privacyMode)}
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
        defaultType="expense"
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Excluir Despesa"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir a despesa "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Excluir Despesa"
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

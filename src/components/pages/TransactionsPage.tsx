import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  ArrowUpDown,
  Download,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  X,
  CreditCard,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Transaction, TransactionType, PaymentMethod } from '../../types/finance';
import { formatBRL, formatDateBR, getCurrentYearMonth, getPreviousYearMonth, getTodayDateString } from '../../utils/formatters';
import { TransactionModal } from '../modals/TransactionModal';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

type PeriodFilter =
  | 'this_month'
  | 'today'
  | '7_days'
  | '30_days'
  | 'last_month'
  | 'this_year'
  | 'custom'
  | 'all';

export const TransactionsPage: React.FC = () => {
  const {
    transactions,
    deleteTransaction,
    updateTransaction,
    exportCSV,
    categories,
    selectedMonth,
    settings,
    globalSearchQuery,
  } = useFinance();

  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<PeriodFilter>('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'name'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Sync with globalSearchQuery if typed in header
  const activeSearch = search || globalSearchQuery;

  // Filter logic
  const filteredTransactions = useMemo(() => {
    const todayStr = getTodayDateString();
    const todayDate = new Date();
    const currentYear = todayDate.getFullYear().toString();
    const prevMonth = getPreviousYearMonth(selectedMonth);

    return transactions.filter((tx) => {
      // Search
      if (activeSearch) {
        const q = activeSearch.toLowerCase();
        const matches =
          tx.name.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          (tx.description && tx.description.toLowerCase().includes(q));
        if (!matches) return false;
      }

      // Period filter
      if (period === 'this_month') {
        if (!tx.date.startsWith(selectedMonth)) return false;
      } else if (period === 'today') {
        if (tx.date !== todayStr) return false;
      } else if (period === '7_days') {
        const txDate = new Date(tx.date);
        const diffDays = (todayDate.getTime() - txDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays < 0 || diffDays > 7) return false;
      } else if (period === '30_days') {
        const txDate = new Date(tx.date);
        const diffDays = (todayDate.getTime() - txDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays < 0 || diffDays > 30) return false;
      } else if (period === 'last_month') {
        if (!tx.date.startsWith(prevMonth)) return false;
      } else if (period === 'this_year') {
        if (!tx.date.startsWith(currentYear)) return false;
      } else if (period === 'custom') {
        if (customStart && tx.date < customStart) return false;
        if (customEnd && tx.date > customEnd) return false;
      }

      // Type filter
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;

      // Category filter
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;

      // Payment Method
      if (paymentFilter !== 'all' && tx.paymentMethod !== paymentFilter) return false;

      // Status
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;

      return true;
    });
  }, [
    transactions,
    activeSearch,
    period,
    selectedMonth,
    customStart,
    customEnd,
    typeFilter,
    categoryFilter,
    paymentFilter,
    statusFilter,
  ]);

  // Sort logic
  const sortedTransactions = useMemo(() => {
    return [...filteredTransactions].sort((a, b) => {
      let comp = 0;
      if (sortBy === 'date') comp = a.date.localeCompare(b.date);
      else if (sortBy === 'amount') comp = a.amount - b.amount;
      else if (sortBy === 'name') comp = a.name.localeCompare(b.name);
      return sortOrder === 'desc' ? -comp : comp;
    });
  }, [filteredTransactions, sortBy, sortOrder]);

  // Calculated totals of filtered
  const totalFilteredIncome = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, c) => acc + c.amount, 0);

  const totalFilteredExpense = filteredTransactions
    .filter((t) => t.type === 'expense')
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
    <div className="space-y-5">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Extrato de Transações</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            {filteredTransactions.length} registro(s) encontrado(s)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => exportCSV()}
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-slate-500 dark:text-neutral-400" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={() => {
              setTxToEdit(null);
              setModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 btn-luminous rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Transação</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 dark:text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por descrição, categoria..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Period Selector */}
          <div>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-800 dark:text-neutral-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="this_month">Este Mês</option>
              <option value="today">Hoje</option>
              <option value="7_days">Últimos 7 dias</option>
              <option value="30_days">Últimos 30 dias</option>
              <option value="last_month">Mês Passado</option>
              <option value="this_year">Este Ano</option>
              <option value="all">Todo o Histórico</option>
              <option value="custom">Período Personalizado</option>
            </select>
          </div>

          {/* Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-800 dark:text-neutral-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Todos os Tipos</option>
              <option value="income">Apenas Receitas (+)</option>
              <option value="expense">Apenas Despesas (-)</option>
            </select>
          </div>
        </div>

        {/* Custom Date Range if selected */}
        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-neutral-800">
            <span className="text-xs text-slate-500 dark:text-neutral-400">De:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-800 dark:text-neutral-200"
            />
            <span className="text-xs text-slate-500 dark:text-neutral-400">Até:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-800 dark:text-neutral-200"
            />
          </div>
        )}

        {/* Secondary Filter Chips: Category, Payment, Status, Sort */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-neutral-800 text-xs">
          {/* Category */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-neutral-400">Categoria:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-800 dark:text-neutral-200"
            >
              <option value="all">Todas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Payment */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-neutral-400">Pagamento:</span>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-800 dark:text-neutral-200"
            >
              <option value="all">Todas as formas</option>
              <option value="pix">PIX</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="debito">Débito</option>
              <option value="credito">Crédito</option>
              <option value="transferencia">Transferência</option>
              <option value="outro">Outro</option>
            </select>
          </div>

          {/* Status */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-neutral-400">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-800 dark:text-neutral-200"
            >
              <option value="all">Todos</option>
              <option value="paid">Pago / Recebido</option>
              <option value="pending">Pendente</option>
            </select>
          </div>

          {/* Sort */}
          <div className="flex items-center gap-1.5 ml-auto">
            <span className="text-slate-500 dark:text-neutral-400">Ordenar por:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2.5 py-1 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-800 dark:text-neutral-200"
            >
              <option value="date">Data</option>
              <option value="amount">Valor</option>
              <option value="name">Nome</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="p-1 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg cursor-pointer"
              title="Inverter ordem"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Summary of Filtered Results */}
      <div className="flex flex-wrap items-center gap-4 text-xs px-1">
        <div className="flex items-center gap-2">
          <span className="text-slate-500 dark:text-neutral-400">Receitas Filtradas:</span>
          <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
            +{formatBRL(totalFilteredIncome, settings.privacyMode)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-500 dark:text-neutral-400">Despesas Filtradas:</span>
          <span className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400">
            -{formatBRL(totalFilteredExpense, settings.privacyMode)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-500 dark:text-neutral-400">Saldo do Filtro:</span>
          <span
            className={`font-mono tabular-nums font-semibold ${
              totalFilteredIncome - totalFilteredExpense >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatBRL(totalFilteredIncome - totalFilteredExpense, settings.privacyMode)}
          </span>
        </div>
      </div>

      {/* Modern High-Density Table */}
      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 overflow-hidden surface-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-400 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Data</th>
                <th className="py-3.5 px-4 font-semibold">Descrição / Nome</th>
                <th className="py-3.5 px-4 font-semibold">Categoria</th>
                <th className="py-3.5 px-4 font-semibold">Pagamento</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Valor</th>
                <th className="py-3.5 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-neutral-800/60">
              {sortedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-neutral-400 text-xs">
                    Nenhuma transação encontrada com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                sortedTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-neutral-800/40 transition-colors group">
                    {/* Data */}
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-neutral-300 whitespace-nowrap">
                      {formatDateBR(tx.date)}
                    </td>

                    {/* Descrição / Nome */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-neutral-100 flex items-center gap-1.5">
                        {tx.name}
                        {tx.isRecurring && (
                          <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-normal">· Recorrente</span>
                        )}
                        {tx.isInstallment && (
                          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-normal font-mono tabular-nums">
                            · ({tx.installmentCurrent}/{tx.installmentTotal})
                          </span>
                        )}
                      </div>
                      {tx.description && (
                        <div className="text-[11px] text-slate-500 dark:text-neutral-400 truncate max-w-xs mt-0.5">
                          {tx.description}
                        </div>
                      )}
                    </td>

                    {/* Categoria */}
                    <td className="py-3 px-4 text-slate-700 dark:text-neutral-300">
                      <span>{tx.category}</span>
                    </td>

                    {/* Forma de Pagamento */}
                    <td className="py-3 px-4 text-slate-500 dark:text-neutral-400 capitalize">
                      {tx.paymentMethod || 'outro'}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleStatus(tx)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                          tx.status === 'paid'
                            ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                            : 'text-amber-700 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                        }`}
                        title="Clique para alternar status"
                      >
                        {tx.status === 'paid' ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{tx.type === 'income' ? 'Recebido' : 'Pago'}</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" />
                            <span>Pendente</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Valor */}
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap">
                      <span
                        className={
                          tx.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-neutral-100'
                        }
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatBRL(tx.amount, settings.privacyMode)}
                      </span>
                    </td>

                    {/* Ações */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setTxToEdit(tx);
                            setModalOpen(true);
                          }}
                          className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                          title="Editar transação"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(tx.id, tx.name)}
                          className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                          title="Excluir transação"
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

      {/* Transaction Modal */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setTxToEdit(null);
        }}
        transactionToEdit={txToEdit}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Excluir Transação"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir a transação "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Excluir Transação"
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

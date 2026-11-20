import React, { useState } from 'react';
import {
  Repeat,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Clock,
  Calendar,
  AlertCircle,
  X,
  Check,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { FixedBill, PaymentMethod } from '../../types/finance';
import { formatBRL } from '../../utils/formatters';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

export const FixedBillsPage: React.FC = () => {
  const {
    fixedBills,
    addFixedBill,
    updateFixedBill,
    deleteFixedBill,
    toggleBillPaidMonth,
    selectedMonth,
    settings,
    categories,
  } = useFinance();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<FixedBill | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dueDay, setDueDay] = useState(10);
  const [category, setCategory] = useState('Moradia');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [description, setDescription] = useState('');

  const totalMonthly = fixedBills
    .filter((b) => b.isActive)
    .reduce((acc, c) => acc + c.amount, 0);

  const totalYearly = totalMonthly * 12;

  const paidThisMonthCount = fixedBills.filter((b) => b.paidMonths.includes(selectedMonth)).length;

  const handleOpenCreate = () => {
    setEditingBill(null);
    setName('');
    setAmountStr('');
    setDueDay(10);
    setCategory('Moradia');
    setPaymentMethod('pix');
    setDescription('');
    setModalOpen(true);
  };

  const handleOpenEdit = (bill: FixedBill) => {
    setEditingBill(bill);
    setName(bill.name);
    setAmountStr(String(bill.amount));
    setDueDay(bill.dueDay);
    setCategory(bill.category);
    setPaymentMethod(bill.paymentMethod);
    setDescription(bill.description || '');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amountStr.replace(',', '.'));
    if (!name.trim() || isNaN(val) || val <= 0) return;

    if (editingBill) {
      updateFixedBill(editingBill.id, {
        name: name.trim(),
        amount: val,
        dueDay,
        category,
        paymentMethod,
        description: description.trim(),
      });
    } else {
      addFixedBill({
        name: name.trim(),
        amount: val,
        dueDay,
        category,
        paymentMethod,
        description: description.trim(),
        isActive: true,
      });
    }

    setModalOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Contas Fixas Recorrentes</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Despesas essenciais com vencimento mensal programado
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-4 py-2 btn-luminous font-semibold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Conta Fixa</span>
        </button>
      </div>

      {/* Metrics Cards: Monthly Total & Yearly Total */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Total Mensal de Contas Fixas</span>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
            {formatBRL(totalMonthly, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Compromisso recorrente mensal</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Custo Total Anual Estimado</span>
          <div className="text-xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
            {formatBRL(totalYearly, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">12 meses de contas fixas</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Status no Mês Atual</span>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {paidThisMonthCount} de {fixedBills.length} pagas
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">
            {fixedBills.length - paidThisMonthCount} pendente(s)
          </span>
        </div>
      </div>

      {/* Grid of Bills */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {fixedBills.map((bill) => {
          const isPaid = bill.paidMonths.includes(selectedMonth);

          return (
            <div
              key={bill.id}
              className={`p-5 rounded-2xl border transition-all surface-card ${
                isPaid
                  ? 'bg-white/80 dark:bg-neutral-900/60 border-slate-200 dark:border-neutral-800'
                  : 'bg-white dark:bg-neutral-900 border-amber-500/30 dark:border-amber-500/20'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">{bill.name}</h3>
                  <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {bill.category} · {bill.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(bill)}
                    className="p-1 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(bill.id, bill.name)}
                    className="p-1 text-slate-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="my-4">
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100">
                  {formatBRL(bill.amount, settings.privacyMode)}
                  <span className="text-xs font-normal text-slate-500 dark:text-neutral-400"> /mês</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1 mt-1">
                  <Calendar className="w-3 h-3 text-slate-400 dark:text-neutral-500" />
                  <span>Vencimento todo dia {bill.dueDay}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between">
                <button
                  onClick={() => toggleBillPaidMonth(bill.id, selectedMonth)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isPaid
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-50 dark:bg-neutral-950 text-amber-700 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/10'
                  }`}
                >
                  {isPaid ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Pago no mês</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-3.5 h-3.5" />
                      <span>Marcar como pago</span>
                    </>
                  )}
                </button>

                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                  {formatBRL(bill.amount * 12, settings.privacyMode)}/ano
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl surface-card p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-neutral-800 mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">
                {editingBill ? 'Editar Conta Fixa' : 'Nova Conta Fixa'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Nome da Conta *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Internet, Aluguel, Academia..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Valor Mensal (R$) *</label>
                  <input
                    type="text"
                    required
                    placeholder="0,00"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Dia do Vencimento *</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    value={dueDay}
                    onChange={(e) => setDueDay(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Categoria</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  >
                    {categories
                      .filter((c) => c.type === 'expense' || c.type === 'both')
                      .map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Forma de Pagamento</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  >
                    <option value="pix">PIX</option>
                    <option value="debito">Débito em Conta</option>
                    <option value="credito">Cartão de Crédito</option>
                    <option value="dinheiro">Boleto / Dinheiro</option>
                    <option value="transferencia">Transferência</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Descrição (Opcional)</label>
                <input
                  type="text"
                  placeholder="Observação..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-2 text-xs text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 btn-luminous font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Salvar Conta</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Excluir Conta Fixa"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir a conta fixa "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Excluir Conta"
        onConfirm={() => {
          if (deleteTarget) {
            deleteFixedBill(deleteTarget.id);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

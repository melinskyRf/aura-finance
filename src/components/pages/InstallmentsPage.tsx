import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  CheckCircle,
  Clock,
  ArrowRight,
  X,
  Check,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { InstallmentPurchase } from '../../types/finance';
import { formatBRL, formatDateBR, getTodayDateString } from '../../utils/formatters';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

export const InstallmentsPage: React.FC = () => {
  const {
    installments,
    addInstallment,
    updateInstallment,
    deleteInstallment,
    advanceInstallment,
    creditCards,
    settings,
  } = useFinance();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingInst, setEditingInst] = useState<InstallmentPurchase | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [totalStr, setTotalStr] = useState('');
  const [totalInstallments, setTotalInstallments] = useState(12);
  const [currentInstallment, setCurrentInstallment] = useState(1);
  const [dueDay, setDueDay] = useState(10);
  const [creditCardId, setCreditCardId] = useState('');
  const [description, setDescription] = useState('');

  // Calculations
  const totalDebt = installments.reduce((acc, i) => acc + (i.totalAmount - i.installmentAmount * (i.currentInstallment - 1)), 0);
  const totalMonthlyImpact = installments.reduce((acc, i) => acc + i.installmentAmount, 0);

  const handleOpenCreate = () => {
    setEditingInst(null);
    setName('');
    setTotalStr('');
    setTotalInstallments(12);
    setCurrentInstallment(1);
    setDueDay(10);
    setCreditCardId(creditCards[0]?.id || '');
    setDescription('');
    setModalOpen(true);
  };

  const handleOpenEdit = (inst: InstallmentPurchase) => {
    setEditingInst(inst);
    setName(inst.name);
    setTotalStr(String(inst.totalAmount));
    setTotalInstallments(inst.totalInstallments);
    setCurrentInstallment(inst.currentInstallment);
    setDueDay(inst.dueDay);
    setCreditCardId(inst.creditCardId || '');
    setDescription(inst.description || '');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const total = parseFloat(totalStr.replace(',', '.'));
    if (!name.trim() || isNaN(total) || total <= 0) return;
    const installmentsNum = Number(totalInstallments) || 1;
    const perMonth = total / installmentsNum;

    if (editingInst) {
      updateInstallment(editingInst.id, {
        name: name.trim(),
        totalAmount: total,
        installmentAmount: perMonth,
        totalInstallments: installmentsNum,
        currentInstallment: Number(currentInstallment),
        dueDay,
        creditCardId,
        description: description.trim(),
      });
    } else {
      addInstallment({
        name: name.trim(),
        totalAmount: total,
        installmentAmount: perMonth,
        totalInstallments: installmentsNum,
        currentInstallment: Number(currentInstallment),
        firstDueDate: getTodayDateString(),
        dueDay,
        category: 'Tecnologia',
        paymentMethod: 'credito',
        creditCardId,
        description: description.trim(),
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
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Compras Parceladas</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Acompanhamento de prestações ativas e saldo devedor futuro
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-4 py-2 btn-luminous font-semibold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Parcelamento</span>
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Total Comprometido no Mês</span>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
            {formatBRL(totalMonthlyImpact, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Soma de todas as parcelas atuais</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Saldo Devedor Futuro Restante</span>
          <div className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {formatBRL(totalDebt, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Todas as parcelas a vencer</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Parcelamentos Ativos</span>
          <div className="text-xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
            {installments.length} compras
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Impacto automático nas projeções</span>
        </div>
      </div>

      {/* Installments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {installments.map((inst) => {
          const card = creditCards.find((c) => c.id === inst.creditCardId);
          const paidAmount = inst.installmentAmount * inst.currentInstallment;
          const remainingAmount = Math.max(0, inst.totalAmount - paidAmount);
          const percent = (inst.currentInstallment / inst.totalInstallments) * 100;
          const isComplete = inst.currentInstallment >= inst.totalInstallments;

          return (
            <div
              key={inst.id}
              className={`p-5 rounded-2xl border transition-all surface-card ${
                isComplete
                  ? 'bg-white/60 dark:bg-neutral-900/40 border-slate-200/60 dark:border-neutral-800/50 opacity-70'
                  : 'bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-neutral-100">{inst.name}</h3>
                  <div className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1.5 mt-0.5">
                    {card ? <span>{card.name}</span> : <span>Cartão de Crédito</span>}
                    <span>· Vence dia {inst.dueDay}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(inst)}
                    className="p-1 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(inst.id, inst.name)}
                    className="p-1 text-slate-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Installment Badge and Monthly Cost */}
              <div className="my-4 flex items-baseline justify-between">
                <div>
                  <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100">
                    {formatBRL(inst.installmentAmount, settings.privacyMode)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-neutral-400"> /mês</span>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-xs font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                  {inst.currentInstallment} / {inst.totalInstallments} parcelas
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isComplete ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(100, percent)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                  <span>Pago: {formatBRL(paidAmount, settings.privacyMode)}</span>
                  <span>Resta: {formatBRL(remainingAmount, settings.privacyMode)}</span>
                </div>
              </div>

              {/* Action */}
              <div className="pt-3 mt-4 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                  Total: <strong className="text-slate-900 dark:text-neutral-200 font-mono tabular-nums">{formatBRL(inst.totalAmount, settings.privacyMode)}</strong>
                </span>

                {!isComplete ? (
                  <button
                    onClick={() => advanceInstallment(inst.id)}
                    className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 dark:hover:text-emerald-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Pagar parcela +1</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Quitado</span>
                  </span>
                )}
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
                {editingInst ? 'Editar Parcelamento' : 'Novo Parcelamento'}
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
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Nome do Item *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Notebook Dell, Smartphone..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Valor Total (R$) *</label>
                  <input
                    type="text"
                    required
                    placeholder="3600,00"
                    value={totalStr}
                    onChange={(e) => setTotalStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Total de Parcelas *</label>
                  <input
                    type="number"
                    min="2"
                    max="96"
                    required
                    value={totalInstallments}
                    onChange={(e) => setTotalInstallments(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Parcela Atual</label>
                  <input
                    type="number"
                    min="1"
                    max={totalInstallments}
                    value={currentInstallment}
                    onChange={(e) => setCurrentInstallment(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Dia Vencimento</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
              </div>

              {creditCards.length > 0 && (
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Cartão Vinculado</label>
                  <select
                    value={creditCardId}
                    onChange={(e) => setCreditCardId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  >
                    {creditCards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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
                  <span>Salvar Parcelamento</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Excluir Parcelamento"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir o parcelamento "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Excluir Parcelamento"
        onConfirm={() => {
          if (deleteTarget) {
            deleteInstallment(deleteTarget.id);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

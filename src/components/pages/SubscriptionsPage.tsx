import React, { useState } from 'react';
import {
  Tv,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  CreditCard,
  CheckCircle,
  PauseCircle,
  X,
  Check,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Subscription, PaymentMethod } from '../../types/finance';
import { formatBRL, formatDateBR, getTodayDateString } from '../../utils/formatters';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

export const SubscriptionsPage: React.FC = () => {
  const {
    subscriptions,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    summary,
    settings,
  } = useFinance();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [billingFrequency, setBillingFrequency] = useState<'monthly' | 'yearly'>('monthly');
  const [nextBillingDate, setNextBillingDate] = useState(getTodayDateString());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credito');

  // Calculations
  const activeSubs = subscriptions.filter((s) => s.isActive);

  const monthlyCost = activeSubs.reduce((acc, s) => {
    return acc + (s.billingFrequency === 'monthly' ? s.amount : s.amount / 12);
  }, 0);

  const yearlyCost = activeSubs.reduce((acc, s) => {
    return acc + (s.billingFrequency === 'yearly' ? s.amount : s.amount * 12);
  }, 0);

  const percentOfIncome =
    summary.monthIncome > 0 ? (monthlyCost / summary.monthIncome) * 100 : 0;

  const handleOpenCreate = () => {
    setEditingSub(null);
    setName('');
    setAmountStr('');
    setBillingFrequency('monthly');
    setNextBillingDate(getTodayDateString());
    setPaymentMethod('credito');
    setModalOpen(true);
  };

  const handleOpenEdit = (sub: Subscription) => {
    setEditingSub(sub);
    setName(sub.name);
    setAmountStr(String(sub.amount));
    setBillingFrequency(sub.billingFrequency);
    setNextBillingDate(sub.nextBillingDate);
    setPaymentMethod(sub.paymentMethod);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amountStr.replace(',', '.'));
    if (!name.trim() || isNaN(val) || val <= 0) return;

    if (editingSub) {
      updateSubscription(editingSub.id, {
        name: name.trim(),
        amount: val,
        billingFrequency,
        nextBillingDate,
        paymentMethod,
      });
    } else {
      addSubscription({
        name: name.trim(),
        amount: val,
        billingFrequency,
        nextBillingDate,
        category: 'Assinaturas',
        paymentMethod,
        isActive: true,
      });
    }

    setModalOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const toggleActive = (sub: Subscription) => {
    updateSubscription(sub.id, {
      isActive: !sub.isActive,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Controle de Assinaturas</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Acompanhamento de streamings, plataformas e serviços recorrentes
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-4 py-2 btn-luminous font-semibold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Assinatura</span>
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Custo Mensal de Assinaturas</span>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
            {formatBRL(monthlyCost, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 block tabular-nums">
            {percentOfIncome.toFixed(1)}% da sua renda mensal
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Custo Anual de Assinaturas</span>
          <div className="text-xl font-bold font-mono tabular-nums text-purple-600 dark:text-purple-400 mt-1">
            {formatBRL(yearlyCost, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">Impacto anual consolidado</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Serviços Ativos</span>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {activeSubs.length} assinaturas
          </div>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 block">
            {subscriptions.length - activeSubs.length} pausada(s)
          </span>
        </div>
      </div>

      {/* Subscriptions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {subscriptions.map((sub) => (
          <div
            key={sub.id}
            className={`p-5 rounded-2xl border transition-all surface-card ${
              sub.isActive
                ? 'bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700'
                : 'bg-white/60 dark:bg-neutral-900/40 border-slate-200/60 dark:border-neutral-800/50 opacity-60'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                <Tv className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenEdit(sub)}
                  className="p-1 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(sub.id, sub.name)}
                  className="p-1 text-slate-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-neutral-100">{sub.name}</h3>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
                {formatBRL(sub.amount, settings.privacyMode)}
                <span className="text-xs font-normal text-slate-500 dark:text-neutral-400">
                  {sub.billingFrequency === 'monthly' ? ' /mês' : ' /ano'}
                </span>
              </div>
            </div>

            <div className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1.5 mt-3">
              <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500" />
              <span>Próxima cobrança: {formatDateBR(sub.nextBillingDate)}</span>
            </div>

            <div className="pt-3 mt-4 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between">
              <button
                onClick={() => toggleActive(sub)}
                className={`text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                  sub.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-neutral-500'
                }`}
              >
                {sub.isActive ? (
                  <>
                    <CheckCircle className="w-3 h-3" />
                    <span>Ativa</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-3 h-3" />
                    <span>Pausada</span>
                  </>
                )}
              </button>

              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                {formatBRL(
                  sub.billingFrequency === 'monthly' ? sub.amount * 12 : sub.amount,
                  settings.privacyMode
                )}
                /ano
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl surface-card p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-neutral-800 mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">
                {editingSub ? 'Editar Assinatura' : 'Nova Assinatura'}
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
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Nome do Serviço *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Netflix, Prime Video, Spotify..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Valor (R$) *</label>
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
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Cobrança</label>
                  <select
                    value={billingFrequency}
                    onChange={(e) => setBillingFrequency(e.target.value as 'monthly' | 'yearly')}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  >
                    <option value="monthly">Mensal</option>
                    <option value="yearly">Anual</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Data da Próxima Cobrança</label>
                <input
                  type="date"
                  value={nextBillingDate}
                  onChange={(e) => setNextBillingDate(e.target.value)}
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
                  <span>Salvar Assinatura</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Excluir Assinatura"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir a assinatura "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Excluir Assinatura"
        onConfirm={() => {
          if (deleteTarget) {
            deleteSubscription(deleteTarget.id);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

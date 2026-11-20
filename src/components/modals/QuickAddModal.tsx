import React, { useState } from 'react';
import {
  X,
  TrendingUp,
  TrendingDown,
  Repeat,
  Target,
  Tv,
  CreditCard,
  Check,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { TransactionModal } from './TransactionModal';
import { PaymentMethod, TransactionType } from '../../types/finance';
import { getTodayDateString } from '../../utils/formatters';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type QuickTab = 'menu' | 'bill' | 'subscription' | 'goal' | 'installment';

export const QuickAddModal: React.FC<QuickAddModalProps> = ({ isOpen, onClose }) => {
  const {
    addFixedBill,
    addSubscription,
    addGoal,
    addInstallment,
    creditCards,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<QuickTab>('menu');
  const [transactionModalOpen, setTransactionModalOpen] = useState(false);
  const [transactionDefaultType, setTransactionDefaultType] = useState<TransactionType>('expense');

  // Form states for Fixed Bill
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState(10);
  const [billCategory, setBillCategory] = useState('Moradia');
  const [billPaymentMethod, setBillPaymentMethod] = useState<PaymentMethod>('pix');

  // Form states for Subscription
  const [subName, setSubName] = useState('');
  const [subAmount, setSubAmount] = useState('');
  const [subFreq, setSubFreq] = useState<'monthly' | 'yearly'>('monthly');
  const [subDate, setSubDate] = useState(getTodayDateString());

  // Form states for Goal
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalMonthly, setGoalMonthly] = useState('');

  // Form states for Installment
  const [instName, setInstName] = useState('');
  const [instTotal, setInstTotal] = useState('');
  const [instCount, setInstCount] = useState(10);
  const [instCurrent, setInstCurrent] = useState(1);
  const [instDueDay, setInstDueDay] = useState(10);
  const [instCardId, setInstCardId] = useState(creditCards[0]?.id || '');

  if (!isOpen) return null;

  const resetForms = () => {
    setActiveTab('menu');
    setBillName('');
    setBillAmount('');
    setSubName('');
    setSubAmount('');
    setGoalTitle('');
    setGoalTarget('');
    setGoalCurrent('');
    setInstName('');
    setInstTotal('');
  };

  const handleCloseAll = () => {
    resetForms();
    onClose();
  };

  // Submit Fixed Bill
  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(billAmount.replace(',', '.'));
    if (!billName.trim() || isNaN(val) || val <= 0) return;
    addFixedBill({
      name: billName.trim(),
      amount: val,
      dueDay: billDueDay,
      category: billCategory,
      paymentMethod: billPaymentMethod,
      isActive: true,
    });
    handleCloseAll();
  };

  // Submit Subscription
  const handleSaveSub = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(subAmount.replace(',', '.'));
    if (!subName.trim() || isNaN(val) || val <= 0) return;
    addSubscription({
      name: subName.trim(),
      amount: val,
      billingFrequency: subFreq,
      nextBillingDate: subDate,
      category: 'Assinaturas',
      paymentMethod: 'credito',
      isActive: true,
    });
    handleCloseAll();
  };

  // Submit Goal
  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(goalTarget.replace(',', '.'));
    const curr = parseFloat(goalCurrent.replace(',', '.') || '0');
    const monthly = parseFloat(goalMonthly.replace(',', '.') || '0');
    if (!goalTitle.trim() || isNaN(target) || target <= 0) return;

    addGoal({
      title: goalTitle.trim(),
      targetAmount: target,
      currentAmount: curr,
      deadline: goalDeadline || undefined,
      monthlySavingsAllocated: monthly > 0 ? monthly : undefined,
    });
    handleCloseAll();
  };

  // Submit Installment
  const handleSaveInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    const total = parseFloat(instTotal.replace(',', '.'));
    if (!instName.trim() || isNaN(total) || total <= 0) return;
    const count = Number(instCount) || 1;
    const installmentVal = total / count;

    addInstallment({
      name: instName.trim(),
      totalAmount: total,
      installmentAmount: installmentVal,
      totalInstallments: count,
      currentInstallment: Number(instCurrent) || 1,
      firstDueDate: getTodayDateString(),
      dueDay: instDueDay,
      category: 'Compras',
      paymentMethod: 'credito',
      creditCardId: instCardId,
    });
    handleCloseAll();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
        <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl surface-card p-6 relative">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-neutral-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">
              {activeTab === 'menu' && 'Lançamento Rápido'}
              {activeTab === 'bill' && 'Nova Conta Fixa'}
              {activeTab === 'subscription' && 'Nova Assinatura'}
              {activeTab === 'goal' && 'Nova Meta Financeira'}
              {activeTab === 'installment' && 'Novo Parcelamento'}
            </h2>
            <button
              onClick={handleCloseAll}
              className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Choice Menu */}
          {activeTab === 'menu' && (
            <div className="grid grid-cols-2 gap-3 pt-4">
              <button
                onClick={() => {
                  setTransactionDefaultType('income');
                  setTransactionModalOpen(true);
                  onClose();
                }}
                className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all text-center group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-neutral-200">Nova Receita</span>
                <span className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Salário, freelance...</span>
              </button>

              <button
                onClick={() => {
                  setTransactionDefaultType('expense');
                  setTransactionModalOpen(true);
                  onClose();
                }}
                className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-rose-500/50 hover:bg-rose-500/5 transition-all text-center group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <TrendingDown className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-neutral-200">Nova Despesa</span>
                <span className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Alimentação, compras...</span>
              </button>

              <button
                onClick={() => setActiveTab('bill')}
                className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-cyan-500/50 hover:bg-cyan-500/5 transition-all text-center group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Repeat className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-neutral-200">Conta Fixa</span>
                <span className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Luz, internet, condomínio</span>
              </button>

              <button
                onClick={() => setActiveTab('subscription')}
                className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-purple-500/50 hover:bg-purple-500/5 transition-all text-center group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Tv className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-neutral-200">Assinatura</span>
                <span className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Streaming, apps...</span>
              </button>

              <button
                onClick={() => setActiveTab('installment')}
                className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-amber-500/50 hover:bg-amber-500/5 transition-all text-center group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <CreditCard className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-neutral-200">Parcelamento</span>
                <span className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Notebook, celular 12x</span>
              </button>

              <button
                onClick={() => setActiveTab('goal')}
                className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all text-center group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Target className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-neutral-200">Nova Meta</span>
                <span className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Reserva, carro, viagem</span>
              </button>
            </div>
          )}

          {/* Form Conta Fixa */}
          {activeTab === 'bill' && (
            <form onSubmit={handleSaveBill} className="space-y-3 pt-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Nome da Conta *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Condomínio, Energia..."
                  value={billName}
                  onChange={(e) => setBillName(e.target.value)}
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
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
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
                    value={billDueDay}
                    onChange={(e) => setBillDueDay(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="px-3 py-2 text-xs text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 btn-luminous font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Cadastrar Conta</span>
                </button>
              </div>
            </form>
          )}

          {/* Form Assinatura */}
          {activeTab === 'subscription' && (
            <form onSubmit={handleSaveSub} className="space-y-3 pt-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Nome do Serviço *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Netflix, Disney+, Spotify..."
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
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
                    value={subAmount}
                    onChange={(e) => setSubAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Cobrança</label>
                  <select
                    value={subFreq}
                    onChange={(e) => setSubFreq(e.target.value as 'monthly' | 'yearly')}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  >
                    <option value="monthly">Mensal</option>
                    <option value="yearly">Anual</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Próxima Cobrança</label>
                <input
                  type="date"
                  value={subDate}
                  onChange={(e) => setSubDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="px-3 py-2 text-xs text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 btn-luminous font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Cadastrar Assinatura</span>
                </button>
              </div>
            </form>
          )}

          {/* Form Meta */}
          {activeTab === 'goal' && (
            <form onSubmit={handleSaveGoal} className="space-y-3 pt-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Título da Meta *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Comprar Carro, Reserva 6 Meses..."
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Objetivo (R$) *</label>
                  <input
                    type="text"
                    required
                    placeholder="10000,00"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Já tenho (R$)</label>
                  <input
                    type="text"
                    placeholder="0,00"
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Aporte Mensal Previsto</label>
                  <input
                    type="text"
                    placeholder="R$ / mês"
                    value={goalMonthly}
                    onChange={(e) => setGoalMonthly(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Prazo Estimado</label>
                  <input
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="px-3 py-2 text-xs text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 btn-luminous font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Cadastrar Meta</span>
                </button>
              </div>
            </form>
          )}

          {/* Form Parcelamento */}
          {activeTab === 'installment' && (
            <form onSubmit={handleSaveInstallment} className="space-y-3 pt-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Nome do Item *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Notebook Dell, iPhone 16..."
                  value={instName}
                  onChange={(e) => setInstName(e.target.value)}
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
                    value={instTotal}
                    onChange={(e) => setInstTotal(e.target.value)}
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
                    value={instCount}
                    onChange={(e) => setInstCount(Number(e.target.value))}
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
                    max={instCount}
                    value={instCurrent}
                    onChange={(e) => setInstCurrent(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-neutral-400 mb-1">Dia Vencimento</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={instDueDay}
                    onChange={(e) => setInstDueDay(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="px-3 py-2 text-xs text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 btn-luminous font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Cadastrar Parcelamento</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Transaction Modal fallback */}
      <TransactionModal
        isOpen={transactionModalOpen}
        onClose={() => setTransactionModalOpen(false)}
        defaultType={transactionDefaultType}
      />
    </>
  );
};

import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { Transaction, PaymentMethod, RecurrenceFrequency, TransactionType } from '../../types/finance';
import { useFinance } from '../../context/FinanceContext';
import { getTodayDateString } from '../../utils/formatters';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactionToEdit?: Transaction | null;
  defaultType?: TransactionType;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  transactionToEdit,
  defaultType = 'expense',
}) => {
  const { addTransaction, updateTransaction, categories, creditCards, addCategory } = useFinance();

  const [type, setType] = useState<TransactionType>(defaultType);
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [creditCardId, setCreditCardId] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'paid' | 'pending'>('paid');
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('monthly');
  const [recurrenceDay, setRecurrenceDay] = useState(5);
  const [isInstallment, setIsInstallment] = useState(false);
  const [installmentTotal, setInstallmentTotal] = useState(1);
  const [installmentCurrent, setInstallmentCurrent] = useState(1);

  // New category creation within modal
  const [showNewCatInput, setShowNewCatInput] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setValidationError(null);
    if (transactionToEdit) {
      setType(transactionToEdit.type);
      setName(transactionToEdit.name);
      setAmountStr(String(transactionToEdit.amount));
      setCategory(transactionToEdit.category);
      setDate(transactionToEdit.date);
      setPaymentMethod(transactionToEdit.paymentMethod || 'pix');
      setCreditCardId(transactionToEdit.creditCardId || '');
      setDescription(transactionToEdit.description || '');
      setStatus(transactionToEdit.status);
      setIsRecurring(transactionToEdit.isRecurring);
      setFrequency(transactionToEdit.frequency || 'monthly');
      setRecurrenceDay(transactionToEdit.recurrenceDay || 5);
      setIsInstallment(!!transactionToEdit.isInstallment);
      setInstallmentTotal(transactionToEdit.installmentTotal || 1);
      setInstallmentCurrent(transactionToEdit.installmentCurrent || 1);
    } else {
      setType(defaultType);
      setName('');
      setAmountStr('');
      setDate(getTodayDateString());
      setPaymentMethod('pix');
      setCreditCardId(creditCards[0]?.id || '');
      setDescription('');
      setStatus('paid');
      setIsRecurring(false);
      setFrequency('monthly');
      setRecurrenceDay(5);
      setIsInstallment(false);
      setInstallmentTotal(1);
      setInstallmentCurrent(1);
      // Default category for type
      const firstCat = categories.find((c) => c.type === defaultType || c.type === 'both');
      setCategory(firstCat ? firstCat.name : 'Outros');
    }
  }, [transactionToEdit, defaultType, isOpen]);

  // Adjust category when type changes if current category is invalid
  useEffect(() => {
    const validCats = categories.filter((c) => c.type === type || c.type === 'both');
    if (!validCats.some((c) => c.name === category) && validCats.length > 0) {
      setCategory(validCats[0].name);
    }
  }, [type, categories]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amountStr.replace(',', '.'));
    if (isNaN(parsedAmount) || parsedAmount <= 0 || !name.trim()) {
      setValidationError('Informe um nome válido e um valor maior que zero.');
      return;
    }

    const payload = {
      name: name.trim(),
      amount: parsedAmount,
      type,
      category: category || 'Outros',
      date,
      paymentMethod,
      creditCardId: paymentMethod === 'credito' ? creditCardId : undefined,
      description: description.trim(),
      status,
      isRecurring,
      frequency: isRecurring ? frequency : undefined,
      recurrenceDay: isRecurring ? recurrenceDay : undefined,
      isInstallment,
      installmentTotal: isInstallment ? Number(installmentTotal) : undefined,
      installmentCurrent: isInstallment ? Number(installmentCurrent) : undefined,
    };

    if (transactionToEdit) {
      updateTransaction(transactionToEdit.id, payload);
    } else {
      addTransaction(payload);
    }

    onClose();
  };

  const handleCreateCategory = () => {
    if (!newCatName.trim()) return;
    const trimmed = newCatName.trim();
    addCategory({
      name: trimmed,
      type: type,
      icon: 'Tag',
      color: type === 'income' ? '#10B981' : '#F43F5E',
    });
    setCategory(trimmed);
    setNewCatName('');
    setShowNewCatInput(false);
  };

  const filteredCategories = categories.filter((c) => c.type === type || c.type === 'both');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl surface-card p-6 relative my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-neutral-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-neutral-100">
            {transactionToEdit ? 'Editar Transação' : 'Nova Transação'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-4">
          {validationError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400">
              {validationError}
            </div>
          )}

          {/* Type Toggle: Receita vs Despesa */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl">
            <button
              type="button"
              onClick={() => setType('income')}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-emerald-500 text-neutral-950 shadow-xs'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
              }`}
            >
              + Receita
            </button>
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
              }`}
            >
              - Despesa
            </button>
          </div>

          {/* Nome e Valor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">
                Nome do Lançamento *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setValidationError(null);
                }}
                placeholder="Ex: Salário, Supermercado..."
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">
                Valor (R$) *
              </label>
              <input
                type="text"
                required
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setValidationError(null);
                }}
                placeholder="0,00"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Categoria e Data */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600 dark:text-neutral-400">Categoria</label>
                <button
                  type="button"
                  onClick={() => setShowNewCatInput(!showNewCatInput)}
                  className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {showNewCatInput ? 'Cancelar' : '+ Nova'}
                </button>
              </div>

              {showNewCatInput ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Nome da categoria"
                    className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-900 dark:text-neutral-100"
                  />
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    className="px-2.5 py-1.5 btn-luminous rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-emerald-500"
                >
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">Data</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Forma de Pagamento e Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">
                Forma de Pagamento
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="pix">PIX</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="debito">Débito</option>
                <option value="credito">Crédito</option>
                <option value="transferencia">Transferência</option>
                <option value="outro">Outro</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'paid' | 'pending')}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="paid">{type === 'income' ? 'Recebido' : 'Pago'}</option>
                <option value="pending">Pendente (Agendado)</option>
              </select>
            </div>
          </div>

          {/* Cartão de Crédito se forma de pagamento = crédito */}
          {paymentMethod === 'credito' && creditCards.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">
                Cartão de Crédito
              </label>
              <select
                value={creditCardId}
                onChange={(e) => setCreditCardId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-emerald-500"
              >
                {creditCards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.digits ? `(•••• ${c.digits})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Opções de Recorrência e Parcelamento */}
          <div className="pt-2 border-t border-slate-200 dark:border-neutral-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-slate-700 dark:text-neutral-300">Lançamento Recorrente</span>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">Repete periodicamente (ex: salário, aluguel)</p>
              </div>
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
            </div>

            {isRecurring && (
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-neutral-950 rounded-xl border border-slate-200 dark:border-neutral-800">
                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-neutral-400 mb-1">Frequência</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-900 dark:text-neutral-200"
                  >
                    <option value="monthly">Mensal</option>
                    <option value="biweekly">Quinzenal</option>
                    <option value="weekly">Semanal</option>
                    <option value="yearly">Anual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-neutral-400 mb-1">Dia do Mês</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={recurrenceDay}
                    onChange={(e) => setRecurrenceDay(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-900 dark:text-neutral-200"
                  />
                </div>
              </div>
            )}

            {/* Parcelamento (apenas para despesas) */}
            {type === 'expense' && (
              <div className="flex items-center justify-between pt-1">
                <div>
                  <span className="text-xs font-medium text-slate-700 dark:text-neutral-300">Compra Parcelada</span>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">Ex: 12x no cartão de crédito</p>
                </div>
                <input
                  type="checkbox"
                  checked={isInstallment}
                  onChange={(e) => setIsInstallment(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                />
              </div>
            )}

            {isInstallment && type === 'expense' && (
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-neutral-950 rounded-xl border border-slate-200 dark:border-neutral-800">
                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-neutral-400 mb-1">Parcela Atual</label>
                  <input
                    type="number"
                    min="1"
                    max={installmentTotal}
                    value={installmentCurrent}
                    onChange={(e) => setInstallmentCurrent(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-900 dark:text-neutral-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-neutral-400 mb-1">Total de Parcelas</label>
                  <input
                    type="number"
                    min="2"
                    max="96"
                    value={installmentTotal}
                    onChange={(e) => setInstallmentTotal(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-lg text-slate-900 dark:text-neutral-200"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Descrição opcional */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-neutral-400 mb-1">
              Observações / Detalhes (Opcional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhes adicionais..."
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Botões de Ação */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 btn-luminous font-semibold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>{transactionToEdit ? 'Salvar Alterações' : 'Confirmar Lançamento'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

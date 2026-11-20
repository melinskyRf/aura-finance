import React, { useState } from 'react';
import {
  Target,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  PiggyBank,
  CheckCircle,
  TrendingUp,
  X,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { FinancialGoal } from '../../types/finance';
import { formatBRL, formatDateBR, getMonthYearLabel } from '../../utils/formatters';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

export const GoalsPage: React.FC = () => {
  const {
    goals,
    addGoal,
    updateGoal,
    deleteGoal,
    contributeToGoal,
    summary,
    settings,
  } = useFinance();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FinancialGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Contribute / Withdraw modal state
  const [contributeModalOpen, setContributeModalOpen] = useState(false);
  const [targetGoal, setTargetGoal] = useState<FinancialGoal | null>(null);
  const [contributeAmountStr, setContributeAmountStr] = useState('');
  const [contributeType, setContributeType] = useState<'deposit' | 'withdraw'>('deposit');

  // Form states
  const [title, setTitle] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [currentStr, setCurrentStr] = useState('');
  const [deadline, setDeadline] = useState('');
  const [monthlyAllocatedStr, setMonthlyAllocatedStr] = useState('');
  const [notes, setNotes] = useState('');

  // Total saved across all goals
  const totalTargetAllGoals = goals.reduce((acc, g) => acc + g.targetAmount, 0);
  const totalSavedAllGoals = goals.reduce((acc, g) => acc + g.currentAmount, 0);
  const totalRemainingAllGoals = Math.max(0, totalTargetAllGoals - totalSavedAllGoals);

  const handleOpenCreate = () => {
    setEditingGoal(null);
    setTitle('');
    setTargetStr('');
    setCurrentStr('');
    setDeadline('');
    setMonthlyAllocatedStr('1000');
    setNotes('');
    setModalOpen(true);
  };

  const handleOpenEdit = (goal: FinancialGoal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setTargetStr(String(goal.targetAmount));
    setCurrentStr(String(goal.currentAmount));
    setDeadline(goal.deadline || '');
    setMonthlyAllocatedStr(String(goal.monthlySavingsAllocated || 0));
    setNotes(goal.notes || '');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetStr.replace(',', '.'));
    const current = parseFloat(currentStr.replace(',', '.') || '0');
    const monthly = parseFloat(monthlyAllocatedStr.replace(',', '.') || '0');
    if (!title.trim() || isNaN(target) || target <= 0) return;

    if (editingGoal) {
      updateGoal(editingGoal.id, {
        title: title.trim(),
        targetAmount: target,
        currentAmount: current,
        deadline: deadline || undefined,
        monthlySavingsAllocated: monthly > 0 ? monthly : undefined,
        notes: notes.trim(),
      });
    } else {
      addGoal({
        title: title.trim(),
        targetAmount: target,
        currentAmount: current,
        deadline: deadline || undefined,
        monthlySavingsAllocated: monthly > 0 ? monthly : undefined,
        notes: notes.trim(),
      });
    }

    setModalOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  // Contribute / Withdraw submit
  const handleContributeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetGoal) return;
    const amount = parseFloat(contributeAmountStr.replace(',', '.'));
    if (isNaN(amount) || amount <= 0) return;

    const delta = contributeType === 'deposit' ? amount : -amount;
    contributeToGoal(targetGoal.id, delta);
    setContributeModalOpen(false);
    setTargetGoal(null);
    setContributeAmountStr('');
  };

  // Calculate estimated completion date based on monthly savings
  const calculateEstimatedDate = (remaining: number, monthlySaving: number) => {
    if (remaining <= 0) return 'Meta Atingida! 🎉';
    if (!monthlySaving || monthlySaving <= 0) return 'Defina um aporte mensal';

    const monthsNeeded = Math.ceil(remaining / monthlySaving);
    const date = new Date();
    date.setMonth(date.getMonth() + monthsNeeded);

    const yearMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return `${getMonthYearLabel(yearMonth)} (~${monthsNeeded} meses)`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Metas Financeiras</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Planejamento e acompanhamento de objetivos de curto, médio e longo prazo
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="btn-luminous flex items-center gap-1.5 px-4 py-2 font-semibold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Meta</span>
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Total Acumulado em Metas</span>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {formatBRL(totalSavedAllGoals, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-400 dark:text-neutral-500 mt-1 block tabular-nums">
            {totalTargetAllGoals > 0
              ? `${((totalSavedAllGoals / totalTargetAllGoals) * 100).toFixed(1)}% do objetivo total`
              : '0%'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Restante para Conclusão</span>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
            {formatBRL(totalRemainingAllGoals, settings.privacyMode)}
          </div>
          <span className="text-[11px] text-slate-400 dark:text-neutral-500 mt-1 block tabular-nums">Meta consolidada de {formatBRL(totalTargetAllGoals, settings.privacyMode)}</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
          <span className="text-xs text-slate-500 dark:text-neutral-400">Metas Ativas</span>
          <div className="text-xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
            {goals.length} objetivos
          </div>
          <span className="text-[11px] text-slate-400 dark:text-neutral-500 mt-1 block tabular-nums">
            Economia média do mês: {formatBRL(summary.monthSaved, settings.privacyMode)}
          </span>
        </div>
      </div>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals.map((goal) => {
          const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
          const percent = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100);
          const isComplete = goal.currentAmount >= goal.targetAmount;
          const monthlyAporte = goal.monthlySavingsAllocated || summary.monthSaved || 500;
          const estimatedArrival = calculateEstimatedDate(remaining, monthlyAporte);

          return (
            <div
              key={goal.id}
              className={`p-6 rounded-2xl border transition-all flex flex-col justify-between surface-card ${
                isComplete
                  ? 'bg-emerald-50/70 dark:bg-neutral-900/50 border-emerald-300 dark:border-emerald-500/30 ring-1 ring-emerald-500/20'
                  : 'bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-neutral-100">{goal.title}</h3>
                      {goal.deadline && (
                        <span className="text-[11px] text-slate-500 dark:text-neutral-400 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-slate-400 dark:text-neutral-500" />
                          <span>Prazo: {formatDateBR(goal.deadline)}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(goal)}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(goal.id, goal.title)}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Values & Progress */}
                <div className="my-5 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-xs text-slate-500 dark:text-neutral-400">Já tenho:</span>
                      <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatBRL(goal.currentAmount, settings.privacyMode)}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-500 dark:text-neutral-400">Objetivo:</span>
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-800 dark:text-neutral-200">
                        {formatBRL(goal.targetAmount, settings.privacyMode)}
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isComplete ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400 font-mono tabular-nums">
                    <span>{percent.toFixed(1)}% concluído</span>
                    <span>Falta: {formatBRL(remaining, settings.privacyMode)}</span>
                  </div>
                </div>

                {/* Estimate calculation note as requested */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800/80 text-xs text-slate-700 dark:text-neutral-300 space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-neutral-400 flex items-center justify-between">
                    <span>Previsão de Conclusão:</span>
                    <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-400 font-semibold">
                      {formatBRL(monthlyAporte, settings.privacyMode)}/mês
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    {isComplete
                      ? 'Meta atingida com sucesso! 🎉'
                      : `Economizando ${formatBRL(monthlyAporte, settings.privacyMode)}/mês, você atingirá essa meta em ${estimatedArrival}.`}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 mt-5 border-t border-slate-200 dark:border-neutral-800 flex items-center gap-2">
                <button
                  onClick={() => {
                    setTargetGoal(goal);
                    setContributeType('deposit');
                    setContributeAmountStr('');
                    setContributeModalOpen(true);
                  }}
                  className="btn-luminous flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Aportar</span>
                </button>

                <button
                  onClick={() => {
                    setTargetGoal(goal);
                    setContributeType('withdraw');
                    setContributeAmountStr('');
                    setContributeModalOpen(true);
                  }}
                  className="py-2 px-3 bg-slate-50 dark:bg-neutral-950 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Resgatar</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Goal Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 surface-card">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-neutral-800 mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">
                {editingGoal ? 'Editar Meta Financeira' : 'Nova Meta Financeira'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Título do Objetivo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Comprar Carro, Viagem para Europa..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Valor Alvo (R$) *</label>
                  <input
                    type="text"
                    required
                    placeholder="100000,00"
                    value={targetStr}
                    onChange={(e) => setTargetStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Valor Atual Já Guardado</label>
                  <input
                    type="text"
                    placeholder="0,00"
                    value={currentStr}
                    onChange={(e) => setCurrentStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Aporte Mensal Previsto</label>
                  <input
                    type="text"
                    placeholder="R$/mês"
                    value={monthlyAllocatedStr}
                    onChange={(e) => setMonthlyAllocatedStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Data Limite (Prazo)</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Observações</label>
                <input
                  type="text"
                  placeholder="Ex: Alocado em Tesouro Selic..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-2 text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-luminous px-4 py-2 font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Salvar Meta</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribute / Withdraw Modal */}
      {contributeModalOpen && targetGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 surface-card">
            <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100 mb-1">
              {contributeType === 'deposit' ? 'Aportar na Meta' : 'Resgatar da Meta'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mb-4">{targetGoal.title}</p>

            <form onSubmit={handleContributeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Valor (R$) *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="0,00"
                  value={contributeAmountStr}
                  onChange={(e) => setContributeAmountStr(e.target.value)}
                  className="w-full px-3 py-2.5 text-base bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums text-center focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContributeModalOpen(false)}
                  className="px-3 py-2 text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    contributeType === 'deposit'
                      ? 'btn-luminous'
                      : 'bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-500/20'
                  }`}
                >
                  Confirmar {contributeType === 'deposit' ? 'Aporte' : 'Resgate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Excluir Meta Financeira"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir a meta "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Excluir Meta"
        onConfirm={() => {
          if (deleteTarget) {
            deleteGoal(deleteTarget.id);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

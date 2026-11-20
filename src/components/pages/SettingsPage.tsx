import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  CreditCard as CreditCardIcon,
  KeyRound,
  ShieldAlert,
  Database,
  Download,
  Upload,
  RefreshCw,
  Trash2,
  Plus,
  Check,
  Calendar,
  Tag,
  Palette,
  Sun,
  Moon,
  FlaskConical,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Server,
  Globe,
  Laptop,
  Terminal,
  Copy,
  Wifi,
  Sparkles,
  FileSpreadsheet,
  Eye,
  EyeOff,
  Lock,
  Shield,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatBRL } from '../../utils/formatters';
import { CreditCard, CategoryItem, ThemeColor, DeploymentMode, AiStrategy } from '../../types/finance';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    creditCards,
    addCreditCard,
    deleteCreditCard,
    categories,
    addCategory,
    deleteCategory,
    transactions,
    exportJSON,
    exportCSV,
    importBackup,
    resetToDefaults,
    clearAllData,
    appMode,
    switchAppMode,
    resetSimulationToDefaults,
    clearRealisticData,
  } = useFinance();

  // Notification and confirmation states
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    onConfirm: () => void;
    isDestructive?: boolean;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  // Settings form states
  const [userName, setUserName] = useState(settings.userName);
  const [cycleStartDay, setCycleStartDay] = useState(settings.cycleStartDay);
  const [autoLockMinutes, setAutoLockMinutes] = useState(settings.autoLockMinutes);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinMessage, setPinMessage] = useState('');

  // Card modal
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [cardName, setCardName] = useState('');
  const [cardLimit, setCardLimit] = useState('');
  const [cardClosing, setCardClosing] = useState(25);
  const [cardDue, setCardDue] = useState(5);
  const [cardDigits, setCardDigits] = useState('');
  const [cardColor, setCardColor] = useState('#820AD1');

  // Category creation
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<'income' | 'expense' | 'both'>('expense');
  const [newCatColor, setNewCatColor] = useState('#3B82F6');

  // File input ref for restore
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Theme & Server Deployment States
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [themeColor, setThemeColor] = useState<ThemeColor>(settings.themeColor || 'emerald');
  const [deploymentMode, setDeploymentMode] = useState<DeploymentMode>(settings.deploymentMode || 'web');
  const [customServerUrl, setCustomServerUrl] = useState(settings.customServerUrl || '');
  const [serverHealth, setServerHealth] = useState<{
    status: string;
    gemini: boolean;
    port: number;
    loading: boolean;
    checked: boolean;
  } | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleTestServer = async () => {
    setServerHealth({ status: 'Testando...', gemini: false, port: 3000, loading: true, checked: false });
    try {
      const targetUrl = customServerUrl ? `${customServerUrl.replace(/\/$/, '')}/api/health` : '/api/health';
      const res = await fetch(targetUrl);
      if (res.ok) {
        const json = await res.json();
        setServerHealth({
          status: 'Online',
          gemini: Boolean(json.geminiConfigured),
          port: json.port || 3000,
          loading: false,
          checked: true,
        });
        setFeedbackMsg({
          type: 'success',
          text: `Servidor conectado na porta ${json.port || 3000}! Gemini IA: ${json.geminiConfigured ? 'Ativa' : 'Aguardando GEMINI_API_KEY'}.`,
        });
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch {
      setServerHealth({
        status: 'Offline / Inacessível',
        gemini: false,
        port: 3000,
        loading: false,
        checked: true,
      });
      setFeedbackMsg({
        type: 'error',
        text: 'Não foi possível conectar ao servidor backend.',
      });
    }
  };

  const handleSaveThemeColor = (color: ThemeColor) => {
    setThemeColor(color);
    updateSettings({ themeColor: color });
    setFeedbackMsg({ type: 'success', text: `Tema de cor atualizado para ${color.toUpperCase()}!` });
  };

  const handleSaveDeploymentConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      deploymentMode,
      customServerUrl: customServerUrl.trim(),
    });
    setFeedbackMsg({ type: 'success', text: 'Configurações de hospedagem e servidor salvas com sucesso!' });
  };

  const copyToClipboard = (cmd: string, id: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      userName: userName.trim(),
      cycleStartDay: Number(cycleStartDay),
      autoLockMinutes: Number(autoLockMinutes),
    });
    setFeedbackMsg({ type: 'success', text: 'Preferências de perfil salvas com sucesso!' });
  };

  const handleUpdatePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPin.trim() !== settings.masterPin.trim()) {
      setPinMessage('PIN atual incorreto.');
      return;
    }
    if (!newPin.trim() || newPin.length < 4) {
      setPinMessage('O novo PIN deve ter pelo menos 4 dígitos.');
      return;
    }
    updateSettings({ masterPin: newPin.trim() });
    setPinMessage('PIN alterado com sucesso!');
    setCurrentPin('');
    setNewPin('');
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = parseFloat(cardLimit.replace(',', '.'));
    if (!cardName.trim() || isNaN(limit) || limit <= 0) return;

    addCreditCard({
      name: cardName.trim(),
      totalLimit: limit,
      closingDay: cardClosing,
      dueDay: cardDue,
      digits: cardDigits.trim(),
      color: cardColor,
    });

    setCardModalOpen(false);
    setCardName('');
    setCardLimit('');
    setCardDigits('');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    addCategory({
      name: newCatName.trim(),
      type: newCatType,
      color: newCatColor,
      icon: 'Tag',
    });

    setNewCatName('');
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const ok = importBackup(json);
        if (ok) {
          setFeedbackMsg({ type: 'success', text: 'Backup importado e restaurado com sucesso!' });
        } else {
          setFeedbackMsg({ type: 'error', text: 'Formato de backup inválido.' });
        }
      } catch (err) {
        setFeedbackMsg({ type: 'error', text: 'Erro ao processar arquivo JSON de backup.' });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Card limit calculations based on unpaid credit expenses
  const calculateCardUsage = (cardId: string, limit: number) => {
    const used = transactions
      .filter((t) => t.type === 'expense' && t.paymentMethod === 'credito' && t.creditCardId === cardId && t.status === 'pending')
      .reduce((acc, c) => acc + c.amount, 0);
    const available = Math.max(0, limit - used);
    return { used, available };
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Configurações & Preferências</h1>
        <p className="text-xs text-slate-500 dark:text-neutral-400">
          Gerenciamento de segurança, modo de operação, cartões, categorias e rotinas de backup
        </p>
      </div>

      {/* Global Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs font-semibold ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="p-1 hover:opacity-80 transition-opacity cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* 0. MODO DE OPERAÇÃO: SIMULAÇÃO VS. REALISTA */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-4 surface-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {appMode === 'simulation' ? (
              <FlaskConical className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            ) : (
              <Briefcase className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            )}
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Modo de Operação do Sistema
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Alterne entre dados de demonstração para testes ou seu ambiente financeiro real
              </p>
            </div>
          </div>

          <div className="flex items-center bg-slate-100 dark:bg-neutral-950 p-1 rounded-xl border border-slate-200 dark:border-neutral-800 self-start sm:self-auto">
            <button
              onClick={() => switchAppMode('simulation')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                appMode === 'simulation'
                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40 shadow-sm'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Modo Simulação</span>
            </button>
            <button
              onClick={() => switchAppMode('realistic')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                appMode === 'realistic'
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Modo Realista</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div
            className={`p-4 rounded-xl border transition-all ${
              appMode === 'simulation'
                ? 'bg-amber-50/70 dark:bg-amber-500/5 border-amber-300 dark:border-amber-500/30'
                : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800/80 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5" />
                Modo Simulação (Demo)
              </span>
              {appMode === 'simulation' && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  Ativo Agora
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-neutral-400 leading-relaxed mb-3">
              Ambiente pré-carregado com dados fictícios para você experimentar todas as telas, relatórios, cadastros e edições livremente.
            </p>
            <button
              onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'Restaurar Dados da Simulação',
                  description:
                    'Deseja restaurar as transações e metas de demonstração para os valores iniciais?',
                  confirmLabel: 'Restaurar Simulação',
                  isDestructive: false,
                  onConfirm: () => {
                    resetSimulationToDefaults();
                    setFeedbackMsg({
                      type: 'success',
                      text: 'Dados de demonstração restaurados com sucesso!',
                    });
                  },
                });
              }}
              className="px-3 py-1.5 bg-white dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-700/60 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Restaurar Demonstração Padrão
            </button>
          </div>

          <div
            className={`p-4 rounded-xl border transition-all ${
              appMode === 'realistic'
                ? 'bg-emerald-50/70 dark:bg-emerald-500/5 border-emerald-300 dark:border-emerald-500/30'
                : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800/80 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                Modo Realista (Seus Dados)
              </span>
              {appMode === 'realistic' && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  Ativo Agora
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-neutral-400 leading-relaxed mb-3">
              Seu ambiente oficial e limpo. Ao entrar pela primeira vez, ele inicia sem transações fictícias para você cadastrar sua vida financeira real.
            </p>
            <button
              onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'Limpar Dados do Modo Realista',
                  description:
                    'Tem certeza que deseja zerar todas as transações cadastradas no Modo Realista?',
                  confirmLabel: 'Zerar Dados Reais',
                  isDestructive: true,
                  onConfirm: () => {
                    clearRealisticData();
                    setFeedbackMsg({
                      type: 'success',
                      text: 'Dados do Modo Realista foram zerados.',
                    });
                  },
                });
              }}
              className="px-3 py-1.5 bg-white dark:bg-neutral-900 hover:bg-rose-50 dark:hover:bg-neutral-800 text-rose-600 dark:text-rose-300 border border-slate-200 dark:border-neutral-700/60 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Zerar Dados Reais
            </button>
          </div>
        </div>
      </div>

      {/* 1. CARTÕES DE CRÉDITO */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-4 surface-card">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCardIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Cartões de Crédito</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Limites totais, dias de fechamento e vencimento de fatura
              </p>
            </div>
          </div>

          <button
            onClick={() => setCardModalOpen(true)}
            className="btn-luminous flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg text-xs cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Cartão</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {creditCards.map((card) => {
            const { used, available } = calculateCardUsage(card.id, card.totalLimit);
            const percentUsed = (used / card.totalLimit) * 100;

            return (
              <div
                key={card.id}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 space-y-3 relative overflow-hidden"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-1"
                  style={{ backgroundColor: card.color }}
                />

                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-neutral-100">{card.name}</h3>
                    <span className="text-xs text-slate-400 dark:text-neutral-500 font-mono tabular-nums">
                      {card.digits ? `•••• ${card.digits}` : 'Cartão de Crédito'}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setConfirmModal({
                        isOpen: true,
                        title: 'Excluir Cartão de Crédito',
                        description: `Tem certeza que deseja remover o cartão "${card.name}"?`,
                        confirmLabel: 'Excluir Cartão',
                        isDestructive: true,
                        onConfirm: () => {
                          deleteCreditCard(card.id);
                          setFeedbackMsg({ type: 'success', text: `Cartão "${card.name}" removido.` });
                        },
                      });
                    }}
                    className="p-1 text-slate-400 dark:text-neutral-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    title="Excluir cartão"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                  <div>
                    <span className="text-slate-500 dark:text-neutral-400 text-[10px]">Limite Total</span>
                    <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-neutral-100">
                      {formatBRL(card.totalLimit, settings.privacyMode)}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-neutral-400 text-[10px]">Utilizado</span>
                    <div className="font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                      {formatBRL(used, settings.privacyMode)}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-neutral-400 text-[10px]">Disponível</span>
                    <div className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                      {formatBRL(available, settings.privacyMode)}
                    </div>
                  </div>
                </div>

                {/* Mini usage bar */}
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-neutral-900 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.min(100, percentUsed)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400 pt-1 border-t border-slate-200 dark:border-neutral-900">
                  <span>Fechamento: dia {card.closingDay}</span>
                  <span>Vencimento: dia {card.dueDay}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. PREFERÊNCIAS & SEGURANÇA (PIN MESTRE & AUTO-LOCK) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile & Cycle */}
        <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-4 surface-card">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Ciclo Financeiro & Perfil</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">Identificação e dia de início do mês financeiro</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3 pt-2">
            <div>
              <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Nome do Proprietário</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">
                Dia de Início do Ciclo Financeiro
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={cycleStartDay}
                onChange={(e) => setCycleStartDay(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 tabular-nums"
              />
              <span className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1 block">
                Útil se seu mês financeiro inicia no dia do pagamento (ex: dia 5).
              </span>
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Tempo de Bloqueio Automático</label>
              <select
                value={autoLockMinutes}
                onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
              >
                <option value={5}>5 minutos de inatividade</option>
                <option value={15}>15 minutos de inatividade</option>
                <option value={30}>30 minutos de inatividade</option>
                <option value={0}>Nunca bloquear automaticamente</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn-luminous px-4 py-2 font-semibold rounded-xl text-xs cursor-pointer mt-2 whitespace-nowrap shrink-0"
            >
              Salvar Preferências
            </button>
          </form>
        </div>

        {/* Master PIN */}
        <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-4 surface-card">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Segurança & PIN Mestre</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">Alterar senha do cofre privado</p>
            </div>
          </div>

          <form onSubmit={handleUpdatePin} className="space-y-3 pt-2">
            <div>
              <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">PIN Atual</label>
              <input
                type="password"
                required
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value)}
                placeholder="Digite o PIN atual..."
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tracking-widest"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Novo PIN / Senha</label>
              <input
                type="password"
                required
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Digite o novo PIN..."
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tracking-widest"
              />
            </div>

            {pinMessage && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{pinMessage}</p>
            )}

            <button
              type="submit"
              className="btn-luminous px-4 py-2 font-semibold rounded-xl text-xs cursor-pointer mt-2 whitespace-nowrap shrink-0"
            >
              Atualizar PIN Mestre
            </button>
          </form>
        </div>
      </div>

      {/* 3. CATEGORIAS PERSONALIZADAS */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-4 surface-card">
        <div className="flex items-center gap-2">
          <Tag className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Categorias Personalizadas</h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400">Crie e organize categorias para suas receitas e despesas</p>
          </div>
        </div>

        {/* Add Category Form */}
        <form onSubmit={handleAddCategory} className="flex flex-wrap items-center gap-3 pt-2">
          <input
            type="text"
            required
            placeholder="Nome da nova categoria..."
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 flex-1 min-w-[180px]"
          />
          <select
            value={newCatType}
            onChange={(e) => setNewCatType(e.target.value as any)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-800 dark:text-neutral-200"
          >
            <option value="expense">Despesa</option>
            <option value="income">Receita</option>
            <option value="both">Ambos</option>
          </select>
          <input
            type="color"
            value={newCatColor}
            onChange={(e) => setNewCatColor(e.target.value)}
            className="w-9 h-8 rounded-lg cursor-pointer bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 p-0.5"
            title="Cor da categoria"
          />
          <button
            type="submit"
            className="btn-luminous px-4 py-2 font-semibold rounded-xl text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar</span>
          </button>
        </form>

        {/* Categories Pills Grid */}
        <div className="flex flex-wrap gap-2 pt-2 max-h-48 overflow-y-auto">
          {categories.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-xs"
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
              <span className="text-slate-800 dark:text-neutral-200">{c.name}</span>
              <span className="text-[10px] text-slate-400 dark:text-neutral-500 uppercase">
                {c.type === 'expense' ? 'Desp' : c.type === 'income' ? 'Rec' : 'Ambos'}
              </span>
              <button
                onClick={() => {
                  setConfirmModal({
                    isOpen: true,
                    title: 'Excluir Categoria',
                    description: `Tem certeza que deseja remover a categoria "${c.name}"?`,
                    confirmLabel: 'Excluir Categoria',
                    isDestructive: true,
                    onConfirm: () => {
                      deleteCategory(c.id);
                      setFeedbackMsg({ type: 'success', text: `Categoria "${c.name}" removida.` });
                    },
                  });
                }}
                className="text-slate-400 dark:text-neutral-500 hover:text-rose-600 dark:hover:text-rose-400 ml-1 cursor-pointer"
                title="Excluir categoria"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 4. BACKUP, IMPORTAÇÃO & ZERAR DADOS */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-4 surface-card">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Gerenciamento de Dados & Backup</h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Exportação para CSV / JSON e restauração completa offline
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <button
            onClick={exportJSON}
            className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-emerald-500/50 transition-colors text-center cursor-pointer"
          >
            <Download className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-2" />
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Exportar Backup JSON</span>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1">Cópia completa e segura</span>
          </button>

          <button
            onClick={() => setCsvModalOpen(true)}
            className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-emerald-500/50 transition-colors text-center cursor-pointer"
          >
            <FileSpreadsheet className="w-5 h-5 text-cyan-600 dark:text-cyan-400 mb-2" />
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Exportar Backup CSV</span>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1">Compatível com Excel/Sheets</span>
          </button>

          <label className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-emerald-500/50 transition-colors text-center cursor-pointer">
            <Upload className="w-5 h-5 text-purple-600 dark:text-purple-400 mb-2" />
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Restaurar Backup JSON</span>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1">Carregar arquivo salvo</span>
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleFileImport}
              className="hidden"
            />
          </label>

          <button
            onClick={() => {
              setConfirmModal({
                isOpen: true,
                title: 'Restaurar Dados de Exemplo',
                description:
                  'Isso substituirá os dados atuais pelo conjunto inicial de demonstração. Deseja continuar?',
                confirmLabel: 'Carregar Demonstração',
                isDestructive: false,
                onConfirm: () => {
                  resetToDefaults();
                  setFeedbackMsg({
                    type: 'success',
                    text: 'Dados de demonstração carregados com sucesso!',
                  });
                },
              });
            }}
            className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 hover:border-amber-500/50 transition-colors text-center cursor-pointer"
          >
            <RefreshCw className="w-5 h-5 text-amber-600 dark:text-amber-400 mb-2" />
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">Carregar Demonstração</span>
            <span className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1">Restaurar conjunto inicial</span>
          </button>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">Zona de Perigo</span>
            <p className="text-[11px] text-slate-500 dark:text-neutral-500">
              Apagar todas as transações, metas e contas para começar um cadastro 100% limpo
            </p>
          </div>
          <button
            onClick={() => {
              setConfirmModal({
                isOpen: true,
                title: 'ATENÇÃO: Zerar Todos os Dados',
                description:
                  'Deseja realmente apagar todas as transações, metas, cartões e contas? Esta ação é irreversível.',
                confirmLabel: 'Zerar Tudo Definitivamente',
                isDestructive: true,
                onConfirm: () => {
                  clearAllData();
                  setFeedbackMsg({
                    type: 'success',
                    text: 'Todos os registros foram zerados.',
                  });
                },
              });
            }}
            className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Zerar Todos os Dados
          </button>
        </div>
      </div>

      {/* 5. PERSONALIZAÇÃO DE CORES & TEMA VISUAL */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-5 surface-card">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-accent" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Cores de Destaque & Tema Visual</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Personalize a identidade visual e a cor predominante de todo o Aura Finance
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-accent-subtle text-accent border border-accent-subtle uppercase whitespace-nowrap shrink-0">
            Cor Atual: {settings.themeColor || 'emerald'}
          </span>
        </div>

        {/* Color Palette Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
          {[
            { id: 'emerald' as ThemeColor, name: 'Esmeralda', hex: '#10b981', desc: 'Clássico & Prosperidade' },
            { id: 'cyan' as ThemeColor, name: 'Ciano', hex: '#06b6d4', desc: 'Moderno & Tecnológico' },
            { id: 'violet' as ThemeColor, name: 'Violeta', hex: '#8b5cf6', desc: 'Nubank & Sofisticado' },
            { id: 'amber' as ThemeColor, name: 'Âmbar', hex: '#f59e0b', desc: 'Ouro & Energia' },
            { id: 'rose' as ThemeColor, name: 'Rose', hex: '#f43f5e', desc: 'Vibrante & Elegante' },
            { id: 'indigo' as ThemeColor, name: 'Índigo', hex: '#6366f1', desc: 'Sólido & Corporativo' },
          ].map((theme) => {
            const isSelected = (settings.themeColor || 'emerald') === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSaveThemeColor(theme.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between h-28 relative ${
                  isSelected
                    ? 'bg-slate-50 dark:bg-neutral-950 border-slate-400 dark:border-neutral-600 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-neutral-900 ring-slate-400 dark:ring-neutral-400'
                    : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800/80 hover:border-slate-300 dark:hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-5 h-5 rounded-full shadow-sm flex items-center justify-center shrink-0"
                    style={{ backgroundColor: theme.hex }}
                  >
                    {isSelected && <Check className="w-3 h-3 text-neutral-950 stroke-[3]" />}
                  </span>
                  {isSelected && (
                    <span className="text-[10px] font-bold text-slate-700 dark:text-neutral-300 bg-slate-200 dark:bg-neutral-800 px-1.5 py-0.5 rounded">
                      Ativo
                    </span>
                  )}
                </div>
                <div>
                  <span className="font-bold text-xs text-slate-800 dark:text-neutral-200 block">{theme.name}</span>
                  <span className="text-[10px] text-slate-500 dark:text-neutral-500 leading-tight block">{theme.desc}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Theme mode: Dark / Light info & preview banner */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-center justify-center text-slate-700 dark:text-neutral-300">
              {settings.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-500" />}
            </div>
            <div>
              <span className="font-semibold text-slate-800 dark:text-neutral-200">
                Modo de Visualização: {settings.theme === 'dark' ? 'Modo Escuro (OLED)' : 'Modo Claro'}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                Você pode alternar o tema pelo botão rápido de Sol/Lua no topo da tela a qualquer momento.
              </p>
            </div>
          </div>
          <button
            onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className="btn-luminous px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>Mudar para {settings.theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>
          </button>
        </div>
      </div>

      {/* 6. CONFIGURAÇÃO DE HOSPEDAGEM: SERVIDOR WEB VS. EXECUÇÃO LOCAL */}
      <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-6 surface-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5 text-accent" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Configuração de Hospedagem: Servidor Web vs. Execução Local
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Defina e configure onde o sistema roda: Localmente no seu computador ou hospedado na nuvem/web como site
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-md border whitespace-nowrap shrink-0 self-start sm:self-auto ${
              deploymentMode === 'web'
                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30'
                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
            }`}
          >
            {deploymentMode === 'web' ? 'Modo Servidor Web / Site' : 'Modo Execução Local'}
          </span>
        </div>

        {/* Selector Cards between Local and Web */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card A: Local */}
          <div
            onClick={() => setDeploymentMode('local')}
            className={`p-5 rounded-xl border transition-all cursor-pointer relative flex flex-col justify-between ${
              deploymentMode === 'local'
                ? 'bg-emerald-50/70 dark:bg-emerald-500/5 border-emerald-400 dark:border-emerald-500/40 ring-1 ring-emerald-500/40'
                : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 opacity-85'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Laptop className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 dark:text-neutral-100 block">Execução Local (Computador)</span>
                    <span className="text-[10px] text-slate-500 dark:text-neutral-400">Desktop / Dev / Offline</span>
                  </div>
                </div>
                {deploymentMode === 'local' && (
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-neutral-950 flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed mb-3">
                Roda no seu computador via <code className="text-emerald-700 dark:text-emerald-400 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 px-1 py-0.5 rounded font-mono">localhost:3000</code>. Todos os dados permanecem no navegador, com total privacidade, sem necessidade de internet para as funcionalidades essenciais de finanças.
              </p>

              <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-neutral-400">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Sem custos de servidores ou hospedagem</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Armazenamento local persistente e backup exportável</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Suporte completo ao Gemini via chave local no .env</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-neutral-800">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-neutral-400 block mb-1">Comandos para iniciar local:</span>
              <div className="flex items-center justify-between bg-white dark:bg-neutral-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 font-mono text-[11px] text-slate-700 dark:text-neutral-300">
                <span>npm install && npm run dev</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    copyToClipboard('npm install && npm run dev', 'cmd-local');
                  }}
                  className="text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-200 cursor-pointer ml-2"
                  title="Copiar comando"
                >
                  {copiedCmd === 'cmd-local' ? <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Card B: Web Server */}
          <div
            onClick={() => setDeploymentMode('web')}
            className={`p-5 rounded-xl border transition-all cursor-pointer relative flex flex-col justify-between ${
              deploymentMode === 'web'
                ? 'bg-blue-50/70 dark:bg-blue-500/5 border-blue-400 dark:border-blue-500/40 ring-1 ring-blue-500/40'
                : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 opacity-85'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 dark:text-neutral-100 block">Servidor Web / Site Online</span>
                    <span className="text-[10px] text-slate-500 dark:text-neutral-400">Nuvem / VPS / Docker / PWA</span>
                  </div>
                </div>
                {deploymentMode === 'web' && (
                  <span className="w-5 h-5 rounded-full bg-blue-500 text-white dark:text-neutral-950 flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed mb-3">
                Hospedado em um servidor web (Render, Railway, VPS Ubuntu, Docker ou GCP). Você acessa pelo celular ou computador em qualquer lugar como um aplicativo web moderno (PWA).
              </p>

              <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-neutral-400">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Acesso remoto pelo celular, tablet ou desktop</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Express Fullstack integrado para servir SPA e API Gemini</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Pronto para produção com build otimizado</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-neutral-800">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-neutral-400 block mb-1">Comandos para servidor em produção:</span>
              <div className="flex items-center justify-between bg-white dark:bg-neutral-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 font-mono text-[11px] text-slate-700 dark:text-neutral-300">
                <span>npm run build && npm start</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    copyToClipboard('npm run build && npm start', 'cmd-web');
                  }}
                  className="text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-200 cursor-pointer ml-2"
                  title="Copiar comando"
                >
                  {copiedCmd === 'cmd-web' ? <Check className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Server Config & Diagnostics Section */}
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 block">Diagnóstico do Servidor Backend</span>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                Verifique se o backend Express e a conexão com a API do Gemini estão respondendo normalmente
              </p>
            </div>
            <button
              type="button"
              onClick={handleTestServer}
              disabled={serverHealth?.loading}
              className="px-3.5 py-2 bg-white dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-neutral-200 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${serverHealth?.loading ? 'animate-spin' : ''}`} />
              <span>{serverHealth?.loading ? 'Testando Conexão...' : 'Testar Conexão com Servidor'}</span>
            </button>
          </div>

          {serverHealth?.checked && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 dark:text-neutral-500 block uppercase font-bold">Status do Servidor</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {serverHealth.status}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 dark:text-neutral-500 block uppercase font-bold">Porta HTTP</span>
                <span className="font-mono tabular-nums text-slate-800 dark:text-neutral-200 font-semibold mt-0.5 block">
                  Porta {serverHealth.port}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 dark:text-neutral-500 block uppercase font-bold">Inteligência Artificial</span>
                <span
                  className={`font-semibold flex items-center gap-1 mt-0.5 ${
                    serverHealth.gemini ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {serverHealth.gemini ? 'Gemini IA Configurado' : 'Aguardando GEMINI_API_KEY'}
                </span>
              </div>
            </div>
          )}

          {/* Custom Server URL Form */}
          <form onSubmit={handleSaveDeploymentConfig} className="pt-2 border-t border-slate-200 dark:border-neutral-800 space-y-3">
            <div>
              <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">
                URL Personalizada do Servidor Web (Opcional)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="https://seu-servidor-finance.app ou vazio para relativo"
                  value={customServerUrl}
                  onChange={(e) => setCustomServerUrl(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono"
                />
                <button
                  type="submit"
                  className="btn-luminous px-4 py-2 font-semibold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  Salvar Configuração
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1 block">
                Deixe em branco se a aplicação web e o backend estiverem rodando no mesmo domínio ou na mesma porta.
              </span>
            </div>
          </form>

          {/* Quick Guide: How to deploy on Web vs Local */}
          <div className="pt-3 border-t border-slate-200 dark:border-neutral-800">
            <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 block mb-2">
              Guia Prático: Como Hospedar e Rodar
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-600 dark:text-neutral-400">
              <div className="p-3 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800/80 space-y-1.5">
                <span className="font-semibold text-slate-800 dark:text-neutral-200 block flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  1. No Computador (Local)
                </span>
                <p>1. Clone ou baixe o projeto na sua pasta preferida.</p>
                <p>2. Abra o terminal e rode <code className="text-slate-800 dark:text-neutral-300 font-mono">npm install</code>.</p>
                <p>3. Crie o arquivo <code className="text-slate-800 dark:text-neutral-300 font-mono">.env</code> com <code className="text-slate-800 dark:text-neutral-300 font-mono">GEMINI_API_KEY=sua_chave</code>.</p>
                <p>4. Execute <code className="text-slate-800 dark:text-neutral-300 font-mono">npm run dev</code> e acesse <code className="text-slate-800 dark:text-neutral-300 font-mono">localhost:3000</code>.</p>
              </div>

              <div className="p-3 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800/80 space-y-1.5">
                <span className="font-semibold text-slate-800 dark:text-neutral-200 block flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  2. No Servidor Web / Nuvem (Online)
                </span>
                <p>1. No seu servidor VPS, Render ou Railway, configure a variável <code className="text-slate-800 dark:text-neutral-300 font-mono">PORT=3000</code>.</p>
                <p>2. Adicione a chave secreta <code className="text-slate-800 dark:text-neutral-300 font-mono">GEMINI_API_KEY</code>.</p>
                <p>3. O comando de build é <code className="text-slate-800 dark:text-neutral-300 font-mono">npm run build</code>.</p>
                <p>4. O comando de start é <code className="text-slate-800 dark:text-neutral-300 font-mono">npm start</code> (roda o <code className="text-slate-800 dark:text-neutral-300 font-mono">server.ts</code> na porta 3000).</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Credit Card Modal */}
      {cardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 surface-card">
            <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100 mb-4">Adicionar Cartão de Crédito</h3>

            <form onSubmit={handleAddCard} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Nome do Cartão *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Nubank, C6 Carbon..."
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Limite Total (R$) *</label>
                <input
                  type="text"
                  required
                  placeholder="10000,00"
                  value={cardLimit}
                  onChange={(e) => setCardLimit(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Dia Fechamento</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={cardClosing}
                    onChange={(e) => setCardClosing(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Dia Vencimento</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={cardDue}
                    onChange={(e) => setCardDue(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Últimos 4 Dígitos</label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="1234"
                    value={cardDigits}
                    onChange={(e) => setCardDigits(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-900 dark:text-neutral-100 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-neutral-400 mb-1">Cor do Cartão</label>
                  <input
                    type="color"
                    value={cardColor}
                    onChange={(e) => setCardColor(e.target.value)}
                    className="w-full h-8 rounded-lg cursor-pointer bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 p-0.5"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setCardModalOpen(false)}
                  className="px-3 py-2 text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-luminous px-4 py-2 font-semibold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  Salvar Cartão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        description={confirmModal.description}
        confirmLabel={confirmModal.confirmLabel || 'Confirmar'}
        isDestructive={confirmModal.isDestructive}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* CSV Export & Backup Modal with Privacy Mode Consideration */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-4 surface-card">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">
                    Exportar Backup Financeiro (CSV)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">
                    Planilha compatível com Excel, Google Sheets e LibreOffice
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCsvModalOpen(false)}
                className="text-slate-400 dark:text-neutral-500 hover:text-slate-700 dark:hover:text-neutral-200 text-lg cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Privacy Mode Status Callout */}
            <div
              className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                settings.privacyMode
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-300'
              }`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5">
                  {settings.privacyMode ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Modo Privacidade: ATIVADO</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-400" />
                      <span>Modo Privacidade: DESATIVADO</span>
                    </>
                  )}
                </span>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-200">
                  {settings.privacyMode ? 'Protegido' : 'Padrão'}
                </span>
              </div>
              <p className="text-[11px] opacity-90 leading-relaxed">
                {settings.privacyMode
                  ? 'Como o Modo Privacidade está ativo, você pode escolher exportar com as quantias monetárias mascaradas (••••) para proteger seus dados ao compartilhar a tela ou enviar o arquivo.'
                  : 'Seus dados serão exportados em formato estruturado contendo transações, contas fixas, assinaturas, metas e orçamentos.'}
              </p>
            </div>

            {/* Export Actions List */}
            <div className="space-y-2.5 pt-1">
              <button
                onClick={() => {
                  exportCSV({ maskValues: false, fullBackup: true });
                  setCsvModalOpen(false);
                  setFeedbackMsg({
                    type: 'success',
                    text: 'Backup completo gerado com valores reais para Excel/Sheets!',
                  });
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-neutral-950 hover:bg-slate-100 dark:hover:bg-neutral-800/80 border border-slate-200 dark:border-neutral-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer group"
              >
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-neutral-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    Backup Completo (Valores Reais)
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-neutral-400 block mt-0.5">
                    Todas as transações, contas, metas e orçamentos com valores numéricos exatos
                  </span>
                </div>
                <span className="text-xs text-slate-400 dark:text-neutral-500 group-hover:text-cyan-600 dark:group-hover:text-cyan-400">→</span>
              </button>

              <button
                onClick={() => {
                  exportCSV({ maskValues: true, fullBackup: true });
                  setCsvModalOpen(false);
                  setFeedbackMsg({
                    type: 'success',
                    text: 'Backup CSV confidencial exportado com valores mascarados (••••)!',
                  });
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-neutral-950 hover:bg-slate-100 dark:hover:bg-neutral-800/80 border border-amber-500/30 hover:border-amber-500/60 text-left transition-all cursor-pointer group"
              >
                <div>
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    Backup com Privacidade (Valores Ocultos ••••)
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-neutral-400 block mt-0.5">
                    Exporta a estrutura completa, mas mascara os valores monetários com segurança
                  </span>
                </div>
                <span className="text-xs text-slate-400 dark:text-neutral-500 group-hover:text-amber-600 dark:group-hover:text-amber-400">→</span>
              </button>

              <button
                onClick={() => {
                  exportCSV({ maskValues: settings.privacyMode, fullBackup: false });
                  setCsvModalOpen(false);
                  setFeedbackMsg({
                    type: 'success',
                    text: `Planilha de transações exportada (Privacidade: ${settings.privacyMode ? 'Ativa' : 'Desativada'})!`,
                  });
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-neutral-950 hover:bg-slate-100 dark:hover:bg-neutral-800/80 border border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 text-left transition-all cursor-pointer group"
              >
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">
                    Apenas Tabela de Transações (CSV Simples)
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-neutral-500 block mt-0.5">
                    Exporta estritamente o histórico de lançamentos no formato padrão
                  </span>
                </div>
                <span className="text-xs text-slate-400 dark:text-neutral-500">→</span>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

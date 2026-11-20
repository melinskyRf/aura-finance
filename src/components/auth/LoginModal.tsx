import React, { useState } from 'react';
import { ShieldCheck, Lock, ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

export const LoginModal: React.FC = () => {
  const { unlockSession, settings } = useFinance();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin) return;
    const success = unlockSession(pin);
    if (!success) {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-neutral-950/95 backdrop-blur-md">
      <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 shadow-2xl surface-card relative overflow-hidden">
        {/* Subtle top ambient light */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent" />

        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center mb-4 text-emerald-600 dark:text-emerald-400">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-neutral-100 tracking-tight">Aura Finance</h1>
          <p className="text-sm text-slate-600 dark:text-neutral-400 mt-1 max-w-xs">
            Cofre financeiro privado. Insira seu PIN mestre para desbloquear suas finanças.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-neutral-300 flex items-center justify-between">
              <span>PIN ou Senha Mestre</span>
              <span className="text-[11px] text-slate-500 dark:text-neutral-400">PIN padrão: 1234</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError(false);
                }}
                autoFocus
                placeholder="Digite seu PIN..."
                className={`w-full px-4 py-3 bg-slate-50 dark:bg-neutral-950 border rounded-xl text-slate-900 dark:text-neutral-100 font-mono tracking-widest text-center text-lg placeholder:text-slate-400 dark:placeholder:text-neutral-600 focus:outline-none transition-colors ${
                  error
                    ? 'border-rose-500 focus:border-rose-500 ring-1 ring-rose-500'
                    : 'border-slate-200 dark:border-neutral-800 focus:border-emerald-500 ring-0'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                aria-label="Mostrar ou ocultar senha"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 text-center pt-1">
                PIN incorreto. Tente novamente ou use 1234.
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 btn-luminous font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>Acessar Painel Privado</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-neutral-800/80 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-neutral-400">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-500" />
          <span>Criptografia local e isolamento de sessão seguro</span>
        </div>
      </div>
    </div>
  );
};

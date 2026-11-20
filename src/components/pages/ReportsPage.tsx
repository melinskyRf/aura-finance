import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  FileDown,
  CheckCircle2,
  Lock,
  Eye,
  X,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  formatBRL,
  formatPercentage,
  formatSimplePercentage,
  getMonthYearLabel,
  getPreviousYearMonth,
} from '../../utils/formatters';
import { generateFinancialReportPDF } from '../../services/pdfReport';

export const ReportsPage: React.FC = () => {
  const {
    transactions,
    budget,
    fixedBills,
    goals,
    selectedMonth,
    settings,
    appMode,
    exportMonthCSV,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<'monthly_close' | 'annual_report'>('monthly_close');
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfToast, setPdfToast] = useState<string | null>(null);

  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = parseInt(yearStr, 10);
  const currentMonthIdx = parseInt(monthStr, 10) - 1;

  // Selected Month Metrics
  const currentMonthTxs = transactions.filter((t) => t.date.startsWith(selectedMonth));
  const prevMonth = getPreviousYearMonth(selectedMonth);
  const prevMonthTxs = transactions.filter((t) => t.date.startsWith(prevMonth));

  let monthIncome = 0;
  let monthExpense = 0;
  let highestExpense = { name: '', amount: 0 };
  const categoryExpenses: Record<string, number> = {};

  currentMonthTxs.forEach((t) => {
    if (t.type === 'income') {
      monthIncome += t.amount;
    } else {
      monthExpense += t.amount;
      categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + t.amount;
      if (t.amount > highestExpense.amount) {
        highestExpense = { name: t.name, amount: t.amount };
      }
    }
  });

  let prevExpense = 0;
  prevMonthTxs.forEach((t) => {
    if (t.type === 'expense') prevExpense += t.amount;
  });

  const monthSaved = monthIncome - monthExpense;
  const savingsRate = monthIncome > 0 ? (monthSaved / monthIncome) * 100 : 0;
  const expenseDiffRate =
    prevExpense > 0 ? ((monthExpense - prevExpense) / prevExpense) * 100 : 0;

  let topCategory = { name: 'Nenhuma', amount: 0 };
  Object.entries(categoryExpenses).forEach(([cat, amt]) => {
    if (amt > topCategory.amount) topCategory = { name: cat, amount: amt };
  });

  // ANNUAL REPORT: All 12 Months of the selected year
  interface MonthRowData {
    monthIndex: number;
    name: string;
    income: number;
    expense: number;
    saved: number;
    balance: number;
    savingsRate: number;
  }

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];

  let cumulativeBalance = 0;
  let annualIncome = 0;
  let annualExpense = 0;
  let annualSaved = 0;
  let bestMonth = { name: '', saved: -Infinity };
  let worstExpenseMonth = { name: '', expense: -Infinity };

  const annualMonthsData: MonthRowData[] = monthNames.map((name, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`;
    const txsInMonth = transactions.filter((t) => t.date.startsWith(key));

    let inc = 0;
    let exp = 0;
    txsInMonth.forEach((t) => {
      if (t.type === 'income') inc += t.amount;
      else exp += t.amount;
    });

    const saved = inc - exp;
    cumulativeBalance += saved;
    annualIncome += inc;
    annualExpense += exp;
    annualSaved += saved;

    if (saved > bestMonth.saved && (inc > 0 || exp > 0)) {
      bestMonth = { name, saved };
    }
    if (exp > worstExpenseMonth.expense && exp > 0) {
      worstExpenseMonth = { name, expense: exp };
    }

    const rate = inc > 0 ? (saved / inc) * 100 : 0;

    return {
      monthIndex: i,
      name,
      income: inc,
      expense: exp,
      saved,
      balance: cumulativeBalance,
      savingsRate: rate,
    };
  });

  const avgMonthlyExpense = annualExpense / 12;
  const avgMonthlySaved = annualSaved / 12;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = (maskValues: boolean, reportScope: 'monthly_close' | 'annual_report') => {
    const filename =
      reportScope === 'monthly_close'
        ? generateFinancialReportPDF({
            mode: 'monthly_close',
            selectedMonth,
            transactions,
            budget,
            fixedBills,
            goals,
            settings,
            appMode,
            maskValues,
          })
        : generateFinancialReportPDF({
            mode: 'annual_report',
            year,
            selectedMonth,
            transactions,
            budget,
            goals,
            settings,
            appMode,
            maskValues,
          });

    setPdfModalOpen(false);
    setPdfToast(`PDF gerado e baixado: ${filename}`);
    setTimeout(() => setPdfToast(null), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Header and Print / Export Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100 tracking-tight">
            Relatórios & Fechamentos
          </h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
            Resumo contábil do mês, consolidação anual e exportação em PDF detalhado
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tab selector */}
          <div className="flex items-center p-1 bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs">
            <button
              onClick={() => setActiveTab('monthly_close')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'monthly_close'
                  ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 shadow-xs border border-slate-200/80 dark:border-neutral-700'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
              }`}
            >
              Fechamento do Mês
            </button>
            <button
              onClick={() => setActiveTab('annual_report')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'annual_report'
                  ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 shadow-xs border border-slate-200/80 dark:border-neutral-700'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
              }`}
            >
              Relatório Anual {year}
            </button>
          </div>

          <button
            onClick={() => exportMonthCSV(selectedMonth)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            title="Exportar Resumo do Mês em Planilha CSV"
          >
            <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            title="Abrir visualização de impressão"
          >
            <Printer className="w-4 h-4 text-slate-500 dark:text-neutral-400" />
            <span className="hidden sm:inline">Imprimir</span>
          </button>

          <button
            onClick={() => setPdfModalOpen(true)}
            className="btn-luminous flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            title="Gerar e baixar relatório financeiro detalhado em PDF"
          >
            <FileDown className="w-4 h-4" />
            <span>Baixar PDF Detalhado</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
      {pdfToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{pdfToast}</span>
          </div>
          <button
            onClick={() => setPdfToast(null)}
            className="text-emerald-600 dark:text-emerald-400 hover:opacity-75 cursor-pointer"
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Printable Title Block */}
      <div className="hidden print:block text-center border-b pb-4 mb-6 text-black">
        <h1 className="text-2xl font-bold">Aura Finance — Relatório Oficial</h1>
        <p className="text-sm text-neutral-600">
          Gerado em {new Date().toLocaleDateString('pt-BR')} · Período:{' '}
          {activeTab === 'monthly_close' ? getMonthYearLabel(selectedMonth) : `Ano Fiscal ${year}`}
        </p>
      </div>

      {/* 1. FECHAMENTO DO MÊS */}
      {activeTab === 'monthly_close' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
              <div>
                <span className="text-xs text-slate-500 dark:text-neutral-400 font-semibold">
                  Fechamento Contábil
                </span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-neutral-100 mt-0.5 capitalize">
                  {getMonthYearLabel(selectedMonth)}
                </h2>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-slate-500 dark:text-neutral-400">Resultado Líquido</span>
                <div
                  className={`text-xl font-bold font-mono tabular-nums ${
                    monthSaved >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatBRL(monthSaved, settings.privacyMode)}
                </div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-xs text-slate-500 dark:text-neutral-400">Receitas</span>
                <div className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                  {formatBRL(monthIncome, settings.privacyMode)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-xs text-slate-500 dark:text-neutral-400">Despesas</span>
                <div className="text-base font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                  {formatBRL(monthExpense, settings.privacyMode)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-xs text-slate-500 dark:text-neutral-400">Economizado</span>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
                  {formatBRL(monthSaved, settings.privacyMode)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-xs text-slate-500 dark:text-neutral-400">Taxa de Economia</span>
                <div className="text-base font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
                  {formatSimplePercentage(savingsRate)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-xs text-slate-500 dark:text-neutral-400">Maior Gasto</span>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1 truncate">
                  {formatBRL(highestExpense.amount, settings.privacyMode)}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-neutral-400 truncate block">
                  {highestExpense.name || 'N/A'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-xs text-slate-500 dark:text-neutral-400">Maior Categoria</span>
                <div className="text-base font-bold text-slate-900 dark:text-neutral-100 mt-1 truncate">
                  {topCategory.name}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                  {formatBRL(topCategory.amount, settings.privacyMode)}
                </span>
              </div>
            </div>

            {/* Category Breakdown Preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                  Composição de Despesas por Categoria
                </h3>
                <span className="text-xs text-slate-500 dark:text-neutral-400">
                  {Object.keys(categoryExpenses).length} categoria(s) · {currentMonthTxs.length} lançamento(s)
                </span>
              </div>

              {Object.keys(categoryExpenses).length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-center text-xs text-slate-500 dark:text-neutral-400">
                  Nenhuma despesa registrada em {getMonthYearLabel(selectedMonth)}.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Object.entries(categoryExpenses)
                    .sort((a, b) => b[1] - a[1])
                    .map(([cat, amt]) => {
                      const pct = monthExpense > 0 ? (amt / monthExpense) * 100 : 0;
                      return (
                        <div
                          key={cat}
                          className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800 dark:text-neutral-200 truncate">
                              {cat}
                            </span>
                            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-neutral-100">
                              {formatBRL(amt, settings.privacyMode)}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-neutral-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-accent"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400 text-right">
                            {pct.toFixed(1)}% do total gasto
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Comparison with previous month */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 dark:text-neutral-400">
                Comparação com o mês anterior:
              </span>
              <span
                className={`font-semibold font-mono tabular-nums ${
                  expenseDiffRate <= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatPercentage(expenseDiffRate)} de despesas em relação a{' '}
                {getMonthYearLabel(prevMonth)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 2. RELATÓRIO ANUAL (12 Meses) */}
      {activeTab === 'annual_report' && (
        <div className="space-y-6">
          {/* Annual Top Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
              <span className="text-xs text-slate-500 dark:text-neutral-400">Total Recebido</span>
              <div className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                {formatBRL(annualIncome, settings.privacyMode)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
              <span className="text-xs text-slate-500 dark:text-neutral-400">Total Gasto</span>
              <div className="text-base font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                {formatBRL(annualExpense, settings.privacyMode)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
              <span className="text-xs text-slate-500 dark:text-neutral-400">Economia Anual</span>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
                {formatBRL(annualSaved, settings.privacyMode)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
              <span className="text-xs text-slate-500 dark:text-neutral-400">Média Gastos</span>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100 mt-1">
                {formatBRL(avgMonthlyExpense, settings.privacyMode)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
              <span className="text-xs text-slate-500 dark:text-neutral-400">Média Poupança</span>
              <div className="text-base font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
                {formatBRL(avgMonthlySaved, settings.privacyMode)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
              <span className="text-xs text-slate-500 dark:text-neutral-400">Melhor Mês</span>
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                {bestMonth.name || '--'}
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                +{formatBRL(bestMonth.saved > 0 ? bestMonth.saved : 0, settings.privacyMode)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 surface-card">
              <span className="text-xs text-slate-500 dark:text-neutral-400">Maior Gasto</span>
              <div className="text-base font-bold text-rose-600 dark:text-rose-400 mt-1 truncate">
                {worstExpenseMonth.name || '--'}
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                {formatBRL(worstExpenseMonth.expense > 0 ? worstExpenseMonth.expense : 0, settings.privacyMode)}
              </span>
            </div>
          </div>

          {/* Table with all 12 Months */}
          <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 overflow-hidden surface-card">
            <div className="p-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                Desempenho Mês a Mês ({year})
              </h2>
              <span className="text-xs text-slate-500 dark:text-neutral-400">12 meses consolidados</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-400 font-semibold text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Mês</th>
                    <th className="py-3 px-4 text-right">Receitas</th>
                    <th className="py-3 px-4 text-right">Despesas</th>
                    <th className="py-3 px-4 text-right">Economia Líquida</th>
                    <th className="py-3 px-4 text-right">Taxa Poupança</th>
                    <th className="py-3 px-4 text-right">Saldo Acumulado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-neutral-800/60">
                  {annualMonthsData.map((row) => (
                    <tr
                      key={row.name}
                      className={`hover:bg-slate-50 dark:hover:bg-neutral-800/40 transition-colors ${
                        row.monthIndex === currentMonthIdx
                          ? 'bg-emerald-50/70 dark:bg-emerald-500/5'
                          : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                        <span>{row.name}</span>
                        {row.monthIndex === currentMonthIdx && (
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono">
                            · Atual
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                        {formatBRL(row.income, settings.privacyMode)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-rose-600 dark:text-rose-400">
                        {formatBRL(row.expense, settings.privacyMode)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-bold ${
                          row.saved >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatBRL(row.saved, settings.privacyMode)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-neutral-300">
                        {formatSimplePercentage(row.savingsRate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-neutral-100">
                        {formatBRL(row.balance, settings.privacyMode)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PDF Export Configuration Modal */}
      {pdfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-subtle border border-accent-subtle text-accent flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">
                    Gerar Relatório Financeiro em PDF
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">
                    Documento estruturado com resumo executivo, categorias, contas e extrato
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPdfModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-neutral-200 rounded-lg cursor-pointer"
                aria-label="Fechar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Privacy Status Notice */}
            <div
              className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                settings.privacyMode
                  ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {settings.privacyMode ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Modo Privacidade Ativado na Tela</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-neutral-400" />
                    <span>Modo Privacidade Desativado</span>
                  </>
                )}
              </div>
              <p className="text-[11px] opacity-90">
                Escolha se o arquivo PDF baixado deve conter os valores financeiros reais ou ocultos por segurança.
              </p>
            </div>

            {/* Download Choices */}
            <div className="space-y-2.5">
              <button
                onClick={() => handleDownloadPDF(false, activeTab)}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 hover:bg-slate-100 dark:hover:bg-neutral-800/80 border border-slate-200 dark:border-neutral-800 hover:border-accent text-left transition-all cursor-pointer group"
              >
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-neutral-100 group-hover:text-accent flex items-center gap-1.5">
                    <FileDown className="w-4 h-4 text-accent" />
                    <span>
                      {activeTab === 'monthly_close'
                        ? `Baixar Fechamento de ${getMonthYearLabel(selectedMonth)} (Valores Reais)`
                        : `Baixar Consolidado Anual ${year} (Valores Reais)`}
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-neutral-400 block mt-0.5">
                    Resumo executivo completo, tabelas por categoria, contas fixas, metas e lançamentos
                  </span>
                </div>
              </button>

              <button
                onClick={() => handleDownloadPDF(true, activeTab)}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950 hover:bg-slate-100 dark:hover:bg-neutral-800/80 border border-amber-200 dark:border-amber-500/30 hover:border-amber-400 text-left transition-all cursor-pointer"
              >
                <div>
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Baixar Versão Confidencial (Valores Mascarados ••••)</span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-neutral-400 block mt-0.5">
                    Ideal para demonstrações ou compartilhamento sem expor valores monetários
                  </span>
                </div>
              </button>

              <button
                onClick={() =>
                  handleDownloadPDF(
                    settings.privacyMode,
                    activeTab === 'monthly_close' ? 'annual_report' : 'monthly_close'
                  )
                }
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800 text-left transition-all cursor-pointer"
              >
                <div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-neutral-200">
                    {activeTab === 'monthly_close'
                      ? `Gerar também o Relatório Anual ${year}`
                      : `Gerar também o Fechamento de ${getMonthYearLabel(selectedMonth)}`}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-neutral-400 block mt-0.5">
                    Respeita o status atual do Modo Privacidade ({settings.privacyMode ? 'Oculto' : 'Visível'})
                  </span>
                </div>
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setPdfModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

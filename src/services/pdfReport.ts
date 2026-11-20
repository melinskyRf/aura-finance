import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Transaction,
  BudgetConfig,
  FixedBill,
  FinancialGoal,
  UserSettings,
} from '../types/finance';
import {
  formatBRL,
  formatDateBR,
  formatSimplePercentage,
  getMonthYearLabel,
  getPreviousYearMonth,
} from '../utils/formatters';

export interface MonthlyPDFReportInput {
  mode: 'monthly_close';
  selectedMonth: string;
  transactions: Transaction[];
  budget: BudgetConfig;
  fixedBills: FixedBill[];
  goals: FinancialGoal[];
  settings: UserSettings;
  appMode: 'simulation' | 'realistic';
  maskValues?: boolean;
}

export interface AnnualPDFReportInput {
  mode: 'annual_report';
  year: number;
  selectedMonth: string;
  transactions: Transaction[];
  budget: BudgetConfig;
  goals: FinancialGoal[];
  settings: UserSettings;
  appMode: 'simulation' | 'realistic';
  maskValues?: boolean;
}

export type PDFReportInput = MonthlyPDFReportInput | AnnualPDFReportInput;

type JsPDFWithAutoTable = jsPDF & {
  lastAutoTable?: { finalY: number };
};

const ACCENT_RGB_MAP: Record<string, [number, number, number]> = {
  emerald: [16, 185, 129],
  cyan: [6, 182, 212],
  violet: [139, 92, 246],
  amber: [245, 158, 11],
  rose: [244, 63, 94],
  indigo: [99, 102, 241],
};

function money(val: number, mask: boolean): string {
  return formatBRL(val, mask);
}

function drawExecutiveHeader(
  doc: JsPDFWithAutoTable,
  title: string,
  subtitle: string,
  settings: UserSettings,
  appMode: 'simulation' | 'realistic',
  maskValues: boolean
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const accent = ACCENT_RGB_MAP[settings.themeColor || 'emerald'] || [16, 185, 129];

  // Top dark slate executive header bar
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Accent stripe at top edge
  doc.setFillColor(accent[0], accent[1], accent[2]);
  doc.rect(0, 0, pageWidth, 2.5, 'F');

  // Brand + Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('AURA FINANCE', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(title, 14, 21);

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(subtitle, 14, 27);

  // Right metadata block
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240);
  const nowStr = new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.text(`Titular: ${settings.userName || 'Usuário'}`, pageWidth - 14, 13, { align: 'right' });
  doc.text(
    `Ambiente: ${appMode === 'simulation' ? 'Simulação' : 'Realista'}`,
    pageWidth - 14,
    19,
    { align: 'right' }
  );
  doc.text(
    `Gerado em ${nowStr}${maskValues ? ' · Privacidade Oculta' : ''}`,
    pageWidth - 14,
    25,
    { align: 'right' }
  );

  return 42;
}

function drawKPICards(
  doc: JsPDFWithAutoTable,
  y: number,
  cards: { label: string; value: string; sub?: string; color?: [number, number, number] }[]
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const gap = 4;
  const totalWidth = pageWidth - margin * 2;
  const cardWidth = (totalWidth - gap * (cards.length - 1)) / cards.length;
  const cardHeight = 20;

  cards.forEach((card, idx) => {
    const x = margin + idx * (cardWidth + gap);
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(card.label.toUpperCase(), x + 3.5, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const valColor = card.color || [15, 23, 42];
    doc.setTextColor(valColor[0], valColor[1], valColor[2]);
    doc.text(card.value, x + 3.5, y + 12.5);

    if (card.sub) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      doc.text(card.sub, x + 3.5, y + 17.5);
    }
  });

  return y + cardHeight + 8;
}

function drawSectionHeading(doc: JsPDFWithAutoTable, y: number, title: string): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, y);
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y + 2, doc.internal.pageSize.getWidth() - 14, y + 2);
  return y + 7;
}

function applyPageFooters(doc: JsPDFWithAutoTable) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Aura Finance · Documento Financeiro Confidencial', 14, pageHeight - 7);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
  }
}

export function generateFinancialReportPDF(input: PDFReportInput): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPDFWithAutoTable;
  const mask = input.maskValues !== undefined ? input.maskValues : input.settings.privacyMode;
  const accent = ACCENT_RGB_MAP[input.settings.themeColor || 'emerald'] || [16, 185, 129];

  if (input.mode === 'monthly_close') {
    const { selectedMonth, transactions, budget, fixedBills, goals, settings, appMode } = input;
    const monthLabel = getMonthYearLabel(selectedMonth);
    const prevMonth = getPreviousYearMonth(selectedMonth);
    const prevMonthLabel = getMonthYearLabel(prevMonth);

    const monthTxs = transactions
      .filter((t) => t.date.startsWith(selectedMonth))
      .sort((a, b) => b.date.localeCompare(a.date));
    const prevTxs = transactions.filter((t) => t.date.startsWith(prevMonth));

    let monthIncome = 0;
    let monthExpense = 0;
    let prevExpense = 0;
    const catExpenses: Record<string, number> = {};

    monthTxs.forEach((t) => {
      if (t.type === 'income') {
        monthIncome += t.amount;
      } else {
        monthExpense += t.amount;
        catExpenses[t.category] = (catExpenses[t.category] || 0) + t.amount;
      }
    });

    prevTxs.forEach((t) => {
      if (t.type === 'expense') prevExpense += t.amount;
    });

    const monthSaved = monthIncome - monthExpense;
    const savingsRate = monthIncome > 0 ? (monthSaved / monthIncome) * 100 : 0;
    const expenseDiffRate = prevExpense > 0 ? ((monthExpense - prevExpense) / prevExpense) * 100 : 0;
    const budgetPercent = budget.monthlyLimit > 0 ? (monthExpense / budget.monthlyLimit) * 100 : 0;

    let y = drawExecutiveHeader(
      doc,
      `Resumo Financeiro Detalhado — ${monthLabel}`,
      `Fechamento Contábil Mensal · ${monthTxs.length} lançamento(s) registrado(s)`,
      settings,
      appMode,
      mask
    );

    // 1. KPI Summary Cards
    y = drawSectionHeading(doc, y, '1. Resumo Executivo do Período');
    y = drawKPICards(doc, y, [
      {
        label: 'Receitas Totais',
        value: money(monthIncome, mask),
        sub: `${monthTxs.filter((t) => t.type === 'income').length} entradas`,
        color: [5, 150, 105],
      },
      {
        label: 'Despesas Totais',
        value: money(monthExpense, mask),
        sub: `${prevExpense > 0 ? `${expenseDiffRate >= 0 ? '+' : ''}${expenseDiffRate.toFixed(1)}% vs ${prevMonthLabel}` : 'Sem base anterior'}`,
        color: [225, 29, 72],
      },
      {
        label: 'Saldo Líquido',
        value: money(monthSaved, mask),
        sub: `Poupança: ${formatSimplePercentage(savingsRate)}`,
        color: monthSaved >= 0 ? [5, 150, 105] : [225, 29, 72],
      },
      {
        label: 'Uso do Orçamento',
        value: budget.monthlyLimit > 0 ? `${budgetPercent.toFixed(1)}%` : 'N/D',
        sub: budget.monthlyLimit > 0 ? `Teto: ${money(budget.monthlyLimit, mask)}` : 'Sem teto geral',
        color: budgetPercent > 100 ? [225, 29, 72] : budgetPercent >= 80 ? [217, 119, 6] : [15, 23, 42],
      },
    ]);

    // 2. Category Breakdown & Budget Compliance
    y = drawSectionHeading(doc, y, '2. Distribuição por Categoria & Teto Orçamentário');
    const allExpenseCats = Array.from(
      new Set([
        ...Object.keys(catExpenses),
        ...budget.categoryLimits.map((b) => b.category),
      ])
    ).sort((a, b) => (catExpenses[b] || 0) - (catExpenses[a] || 0));

    const categoryRows = allExpenseCats.map((cat) => {
      const spent = catExpenses[cat] || 0;
      const share = monthExpense > 0 ? (spent / monthExpense) * 100 : 0;
      const limitObj = budget.categoryLimits.find((b) => b.category === cat);
      const limit = limitObj?.limit || 0;
      const limitPct = limit > 0 ? (spent / limit) * 100 : 0;
      let statusLabel = 'Sem teto';
      if (limit > 0) {
        if (limitPct > 100) statusLabel = `Estourado (${limitPct.toFixed(0)}%)`;
        else if (limitPct >= 90) statusLabel = `Crítico >=90% (${limitPct.toFixed(0)}%)`;
        else if (limitPct >= 80) statusLabel = `Alerta >=80% (${limitPct.toFixed(0)}%)`;
        else statusLabel = `Normal (${limitPct.toFixed(0)}%)`;
      }
      return [
        cat,
        money(spent, mask),
        `${share.toFixed(1)}%`,
        limit > 0 ? money(limit, mask) : '—',
        statusLabel,
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [['Categoria', 'Gasto no Mês', '% das Despesas', 'Teto Configurado', 'Status do Limite']],
      body:
        categoryRows.length > 0
          ? categoryRows
          : [['Nenhuma despesa registrada neste mês', '—', '—', '—', '—']],
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.2, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
      },
      margin: { left: 14, right: 14 },
    });

    y = (doc.lastAutoTable?.finalY ?? y) + 8;

    // 3. Fixed Bills & Goals Summary (if space or new page)
    if (fixedBills.length > 0 || goals.length > 0) {
      if (y > 235) {
        doc.addPage();
        y = 18;
      }
      y = drawSectionHeading(doc, y, '3. Contas Fixas & Metas Financeiras');

      const activeBills = fixedBills.filter((b) => b.isActive);
      const billsRows = activeBills.map((b) => [
        b.name,
        b.category,
        `Dia ${b.dueDay}`,
        b.paidMonths.includes(selectedMonth) ? 'Pago' : 'Pendente',
        money(b.amount, mask),
      ]);

      if (billsRows.length > 0) {
        autoTable(doc, {
          startY: y,
          head: [['Conta Fixa', 'Categoria', 'Vencimento', 'Status no Mês', 'Valor']],
          body: billsRows,
          theme: 'grid',
          headStyles: { fillColor: accent, textColor: 255, fontSize: 8, fontStyle: 'bold' },
          bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59] },
          columnStyles: { 4: { halign: 'right' } },
          margin: { left: 14, right: 14 },
        });
        y = (doc.lastAutoTable?.finalY ?? y) + 6;
      }

      if (goals.length > 0) {
        if (y > 245) {
          doc.addPage();
          y = 18;
        }
        const goalRows = goals.map((g) => {
          const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
          return [
            g.title,
            money(g.currentAmount, mask),
            money(g.targetAmount, mask),
            `${pct.toFixed(1)}%`,
            g.deadline ? formatDateBR(g.deadline) : 'Sem prazo',
          ];
        });

        autoTable(doc, {
          startY: y,
          head: [['Meta Financeira', 'Acumulado', 'Objetivo', 'Progresso', 'Prazo']],
          body: goalRows,
          theme: 'grid',
          headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8, fontStyle: 'bold' },
          bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59] },
          columnStyles: {
            1: { halign: 'right' },
            2: { halign: 'right' },
            3: { halign: 'right' },
          },
          margin: { left: 14, right: 14 },
        });
        y = (doc.lastAutoTable?.finalY ?? y) + 8;
      }
    }

    // 4. Detailed Transactions Table
    if (y > 230) {
      doc.addPage();
      y = 18;
    }
    y = drawSectionHeading(doc, y, `4. Extrato Detalhado de Lançamentos (${monthTxs.length})`);

    const txRows = monthTxs.map((t) => [
      formatDateBR(t.date),
      t.name,
      t.category,
      t.type === 'income' ? 'Receita' : 'Despesa',
      t.status === 'paid' ? 'Pago' : 'Pendente',
      `${t.type === 'income' ? '+' : '-'}${money(t.amount, mask)}`,
    ]);

    autoTable(doc, {
      startY: y,
      head: [['Data', 'Descrição', 'Categoria', 'Tipo', 'Status', 'Valor']],
      body:
        txRows.length > 0
          ? txRows
          : [['—', 'Nenhum lançamento encontrado neste período', '—', '—', '—', '—']],
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.6, textColor: [30, 41, 59] },
      columnStyles: {
        0: { cellWidth: 22 },
        5: { halign: 'right', fontStyle: 'bold' },
      },
      margin: { left: 14, right: 14 },
    });

    applyPageFooters(doc);
    const filename = `Aura_Relatorio_Detalhado_${selectedMonth}${mask ? '_privado' : ''}.pdf`;
    doc.save(filename);
    return filename;
  } else {
    // ANNUAL REPORT
    const { year, transactions, goals, settings, appMode } = input;
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
    ];

    let cumulative = 0;
    let annualIncome = 0;
    let annualExpense = 0;
    let annualSaved = 0;
    const annualCatExpenses: Record<string, number> = {};

    const monthlyRows = monthNames.map((name, i) => {
      const key = `${year}-${String(i + 1).padStart(2, '0')}`;
      const txsInMonth = transactions.filter((t) => t.date.startsWith(key));
      let inc = 0;
      let exp = 0;
      txsInMonth.forEach((t) => {
        if (t.type === 'income') inc += t.amount;
        else {
          exp += t.amount;
          annualCatExpenses[t.category] = (annualCatExpenses[t.category] || 0) + t.amount;
        }
      });
      const saved = inc - exp;
      cumulative += saved;
      annualIncome += inc;
      annualExpense += exp;
      annualSaved += saved;
      const rate = inc > 0 ? (saved / inc) * 100 : 0;

      return [
        name,
        money(inc, mask),
        money(exp, mask),
        money(saved, mask),
        formatSimplePercentage(rate),
        money(cumulative, mask),
      ];
    });

    const annualRate = annualIncome > 0 ? (annualSaved / annualIncome) * 100 : 0;

    let y = drawExecutiveHeader(
      doc,
      `Relatório Financeiro Anual Consolidado — Exercício ${year}`,
      `Consolidado dos 12 meses e distribuição por categoria`,
      settings,
      appMode,
      mask
    );

    y = drawSectionHeading(doc, y, `1. Consolidado Anual (${year})`);
    y = drawKPICards(doc, y, [
      { label: 'Receita Anual', value: money(annualIncome, mask), color: [5, 150, 105] },
      { label: 'Despesa Anual', value: money(annualExpense, mask), color: [225, 29, 72] },
      {
        label: 'Economia Líquida',
        value: money(annualSaved, mask),
        sub: `Taxa média: ${formatSimplePercentage(annualRate)}`,
        color: annualSaved >= 0 ? [5, 150, 105] : [225, 29, 72],
      },
      {
        label: 'Média Gasto/Mês',
        value: money(annualExpense / 12, mask),
        sub: `Média poup./mês: ${money(annualSaved / 12, mask)}`,
      },
    ]);

    y = drawSectionHeading(doc, y, '2. Desempenho Mês a Mês');
    autoTable(doc, {
      startY: y,
      head: [['Mês', 'Receitas', 'Despesas', 'Economia Líquida', 'Taxa Poupança', 'Saldo Acumulado']],
      body: monthlyRows,
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.2, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right', fontStyle: 'bold' },
        4: { halign: 'right' },
        5: { halign: 'right' },
      },
      margin: { left: 14, right: 14 },
    });

    y = (doc.lastAutoTable?.finalY ?? y) + 8;
    if (y > 225) {
      doc.addPage();
      y = 18;
    }

    y = drawSectionHeading(doc, y, `3. Maiores Categorias de Despesa em ${year}`);
    const catRows = Object.entries(annualCatExpenses)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, amt]) => [
        cat,
        money(amt, mask),
        annualExpense > 0 ? `${((amt / annualExpense) * 100).toFixed(1)}%` : '0%',
      ]);

    autoTable(doc, {
      startY: y,
      head: [['Categoria', 'Total Anual Gasto', '% do Orçamento Anual']],
      body: catRows.length > 0 ? catRows : [['Sem despesas registradas no ano', '—', '—']],
      theme: 'grid',
      headStyles: { fillColor: accent, textColor: 255, fontSize: 8.2, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
      },
      margin: { left: 14, right: 14 },
    });

    if (goals.length > 0) {
      y = (doc.lastAutoTable?.finalY ?? y) + 8;
      if (y > 235) {
        doc.addPage();
        y = 18;
      }
      y = drawSectionHeading(doc, y, '4. Progresso das Metas Financeiras');
      autoTable(doc, {
        startY: y,
        head: [['Meta', 'Acumulado', 'Alvo', 'Progresso']],
        body: goals.map((g) => [
          g.title,
          money(g.currentAmount, mask),
          money(g.targetAmount, mask),
          `${(g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0).toFixed(1)}%`,
        ]),
        theme: 'striped',
        headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8, fontStyle: 'bold' },
        bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
        margin: { left: 14, right: 14 },
      });
    }

    applyPageFooters(doc);
    const filename = `Aura_Relatorio_Anual_${year}${mask ? '_privado' : ''}.pdf`;
    doc.save(filename);
    return filename;
  }
}

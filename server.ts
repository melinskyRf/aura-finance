import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(express.json());

// Initialize Gemini SDK with User-Agent header as required
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export interface SpendingAnalysisPayload {
  monthLabel: string;
  income: number;
  expenses: number;
  saved: number;
  savingsRate: number;
  topCategories: { category: string; amount: number; percentage: number }[];
  flaggedCategories: { category: string; limit: number; spent: number; percent: number }[];
  subscriptionsCount: number;
  subscriptionsMonthlyTotal: number;
  fixedBillsCount: number;
  fixedBillsMonthlyTotal: number;
  goals: { title: string; current: number; target: number }[];
  strategy?: 'balanced' | 'aggressive_cuts' | 'debt_focus' | 'goals_focus';
}

export interface SmartInsightResponse {
  score: number;
  headline: string;
  summaryDiagnosis: string;
  strategyUsed: string;
  tips: {
    id: string;
    title: string;
    category: string;
    recommendation: string;
    actionableStep: string;
    impact: 'alto' | 'medio' | 'baixo';
    estimatedMonthlySavings: number;
    estimatedYearlySavings: number;
  }[];
  totalPotentialMonthlySavings: number;
  totalPotentialYearlySavings: number;
  budgetRebalanceAdvice: string[];
  keyQuote: string;
}

// Fallback heuristic generator when API key is not present or API call fails
function generateFallbackInsights(data: SpendingAnalysisPayload): SmartInsightResponse {
  const tips: SmartInsightResponse['tips'] = [];
  let totalSavings = 0;

  // 1. High category cuts
  if (data.topCategories.length > 0) {
    const highest = data.topCategories[0];
    const cutAmount = Math.round(highest.amount * 0.18);
    totalSavings += cutAmount;
    tips.push({
      id: 'tip-1',
      title: `Otimização em ${highest.category}`,
      category: highest.category,
      recommendation: `Sua maior despesa no mês foi em ${highest.category} (${highest.percentage.toFixed(0)}% dos gastos). Reduzir supérfluos nesta área gera impacto imediato.`,
      actionableStep: `Estabeleça um teto semanal e substitua itens por alternativas 15% a 20% mais em conta nos próximos 30 dias.`,
      impact: 'alto',
      estimatedMonthlySavings: cutAmount,
      estimatedYearlySavings: cutAmount * 12,
    });
  }

  // 2. Subscriptions optimization
  if (data.subscriptionsMonthlyTotal > 0) {
    const subCut = Math.round(data.subscriptionsMonthlyTotal * 0.35);
    totalSavings += subCut;
    tips.push({
      id: 'tip-2',
      title: 'Auditoria em Assinaturas Recorrentes',
      category: 'Assinaturas',
      recommendation: `Você possui ${data.subscriptionsCount} assinatura(s) somando R$ ${data.subscriptionsMonthlyTotal.toFixed(2)}/mês. Frequentemente plataformas ficam ociosas.`,
      actionableStep: `Pause temporariamente 1 ou 2 serviços que você usou menos de 3 vezes nas últimas duas semanas ou migre para planos anuais/família com desconto.`,
      impact: 'medio',
      estimatedMonthlySavings: subCut,
      estimatedYearlySavings: subCut * 12,
    });
  }

  // 3. Over-limit categories
  if (data.flaggedCategories.length > 0) {
    const flagged = data.flaggedCategories[0];
    const recovery = Math.round(flagged.spent - flagged.limit);
    tips.push({
      id: 'tip-3',
      title: `Contenção de Limite em ${flagged.category}`,
      category: flagged.category,
      recommendation: `A categoria ${flagged.category} atingiu ${flagged.percent.toFixed(0)}% do teto mensal estipulado.`,
      actionableStep: `Adote a regra das 48 horas para novas compras não essenciais nesta categoria até o encerramento do ciclo mensal.`,
      impact: 'alto',
      estimatedMonthlySavings: recovery > 0 ? recovery : 120,
      estimatedYearlySavings: (recovery > 0 ? recovery : 120) * 12,
    });
    totalSavings += recovery > 0 ? recovery : 120;
  }

  // 4. Savings rate recommendation
  if (data.savingsRate < 20) {
    const extraSave = Math.max(100, Math.round(data.income * 0.05));
    tips.push({
      id: 'tip-4',
      title: 'Regra Pague-se Primeiro (Aporte Automático)',
      category: 'Investimentos',
      recommendation: `Sua taxa de poupança atual é de ${data.savingsRate.toFixed(1)}%. O patamar recomendado é de pelo menos 20% da renda líquida.`,
      actionableStep: `Programe uma transferência automática de 5% a 10% assim que o salário cair, antes de começar os gastos do mês.`,
      impact: 'alto',
      estimatedMonthlySavings: extraSave,
      estimatedYearlySavings: extraSave * 12,
    });
    totalSavings += extraSave;
  }

  return {
    score: Math.min(95, Math.max(40, Math.round(data.savingsRate * 2 + 45))),
    headline: data.savingsRate >= 20 ? 'Finanças Saudáveis com Margem para Aceleração' : 'Atenção Necessária: Oportunidades Claras de Economia',
    summaryDiagnosis: `Com receitas de R$ ${data.income.toFixed(2)} e despesas de R$ ${data.expenses.toFixed(2)}, você está economizando ${data.savingsRate.toFixed(1)}% da renda. Há potencial para resgatar até R$ ${totalSavings.toFixed(2)}/mês ajustando gastos variáveis e recorrências.`,
    strategyUsed: data.strategy || 'balanced',
    tips,
    totalPotentialMonthlySavings: totalSavings,
    totalPotentialYearlySavings: totalSavings * 12,
    budgetRebalanceAdvice: [
      'Alocar pelo menos 50% dos cortes diretamente para a meta prioritária ou reserva de liquidez.',
      'Revisar categorias com mais de 80% de consumo antes da terceira semana do mês.',
      'Manter custos fixos abaixo de 55% da renda mensal líquida.',
    ],
    keyQuote: 'Pequenas fugas diárias de capital são responsáveis por grandes atrasos em metas de longo prazo.',
  };
}

// POST: Generate AI Financial Insights via Gemini 3.8 Flash
app.post('/api/insights', async (req: Request, res: Response) => {
  try {
    const payload = req.body as SpendingAnalysisPayload;

    if (!payload || typeof payload.income !== 'number') {
      res.status(400).json({ error: 'Dados financeiros inválidos para análise.' });
      return;
    }

    if (!apiKey) {
      // Graceful heuristic fallback if API key is not configured
      const fallback = generateFallbackInsights(payload);
      res.json({ ...fallback, isAiGenerated: false, notice: 'Análise gerada pelo motor analítico interno (configure GEMINI_API_KEY para IA generativa avançada).' });
      return;
    }

    const strategyMap = {
      balanced: 'Equilíbrio 50/30/20 e construção sustentável de patrimônio',
      aggressive_cuts: 'Corte agressivo e emergencial de gastos para estancar perdas e acumular capital rápido',
      debt_focus: 'Foco total em eliminação de juros, parcelamentos e compromissos futuros',
      goals_focus: 'Maximização da taxa de aporte para acelerar a realização das metas financeiras ativas',
    };

    const chosenStrategy = strategyMap[payload.strategy || 'balanced'] || strategyMap.balanced;

    const promptText = `
Você é o mais experiente consultor financeiro pessoal (CFA/CFP).
Analise com rigor e empatia os seguintes números reais do mês ${payload.monthLabel}:

- Renda Mensal Líquida: R$ ${payload.income.toFixed(2)}
- Despesas Totais do Mês: R$ ${payload.expenses.toFixed(2)}
- Economizado / Saldo Líquido: R$ ${payload.saved.toFixed(2)}
- Taxa de Poupança: ${payload.savingsRate.toFixed(1)}%
- Maiores Categorias de Despesa: ${JSON.stringify(payload.topCategories)}
- Categorias em Alerta/Estouradas (≥ 80% do limite): ${JSON.stringify(payload.flaggedCategories)}
- Contas Fixas Mensais: ${payload.fixedBillsCount} contas, totalizando R$ ${payload.fixedBillsMonthlyTotal.toFixed(2)}
- Assinaturas e Serviços: ${payload.subscriptionsCount} serviços, totalizando R$ ${payload.subscriptionsMonthlyTotal.toFixed(2)}
- Metas Financeiras em Andamento: ${JSON.stringify(payload.goals)}
- Estratégia Desejada pelo Usuário: ${chosenStrategy}

Retorne ESTRITAMENTE um objeto JSON válido (sem tags markdown de bloco, sem explicações fora do JSON) com a seguinte estrutura:
{
  "score": <número inteiro de 0 a 100 indicando a nota de saúde financeira>,
  "headline": "<título impactante e direto sobre o momento financeiro>",
  "summaryDiagnosis": "<diagnóstico objetivo de 2 a 3 frases apontando onde o dinheiro está vazando e o maior ponto forte>",
  "strategyUsed": "${payload.strategy || 'balanced'}",
  "tips": [
    {
      "id": "tip-1",
      "title": "<nome curto da oportunidade de corte>",
      "category": "<categoria envolvida>",
      "recommendation": "<análise clara de por que essa despesa pode ser otimizada>",
      "actionableStep": "<passo prático e imediato que o usuário pode fazer hoje>",
      "impact": "<'alto' | 'medio' | 'baixo'>",
      "estimatedMonthlySavings": <número estimado em reais economizados por mês>,
      "estimatedYearlySavings": <número estimado em reais economizados em 12 meses>
    }
  ],
  "totalPotentialMonthlySavings": <soma total estimada de economia mensal em reais>,
  "totalPotentialYearlySavings": <soma total estimada de economia anual em reais>,
  "budgetRebalanceAdvice": [
    "<dica 1 de rebalanceamento de teto>",
    "<dica 2 de rebalanceamento de teto>",
    "<dica 3 de rebalanceamento de teto>"
  ],
  "keyQuote": "<frase reflexiva de impacto sobre disciplina ou foco financeiro>"
}
    `.trim();

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: promptText,
      config: {
        systemInstruction: 'Você é um estrategista financeiro de alto nível. Responda em português brasileiro impecável, de forma direta, motivadora, com números práticos e sem jargões desnecessários. Retorne apenas JSON válido.',
        responseMimeType: 'application/json',
      },
    });

    const rawText = response.text || '';
    try {
      const parsed = JSON.parse(rawText.trim()) as SmartInsightResponse;
      res.json({ ...parsed, isAiGenerated: true });
    } catch (parseError) {
      console.warn('Failed to parse Gemini response as JSON, falling back:', rawText);
      const fallback = generateFallbackInsights(payload);
      res.json({ ...fallback, isAiGenerated: false, raw: rawText });
    }
  } catch (error: any) {
    console.error('Error generating insights with Gemini API:', error);
    try {
      const fallback = generateFallbackInsights(req.body as SpendingAnalysisPayload);
      res.json({ ...fallback, isAiGenerated: false, error: error?.message || 'Erro temporário na chamada da IA.' });
    } catch {
      res.status(500).json({ error: 'Falha ao processar análise inteligente.' });
    }
  }
});

// GET: Health check endpoint & deployment diagnostics
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Aura Finance Fullstack Server',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    model: 'gemini-3.8-flash',
    uptime: process.uptime(),
    port: PORT,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Aura Finance] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Aura Finance] Failed to start server:', err);
  process.exit(1);
});

import React, { useState } from 'react';
import { formatBRL } from '../../utils/formatters';
import { useFinance } from '../../context/FinanceContext';

interface MonthlyData {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  saved: number;
  balance: number;
}

// 1. Receitas x Despesas por Mês (Bar Chart)
export const IncomeExpenseBarChart: React.FC<{ data: MonthlyData[] }> = ({ data }) => {
  const { settings } = useFinance();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-neutral-400">
        Nenhum dado mensal registrado para exibição do gráfico.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => Math.max(d.income, d.expense, 100)));
  const chartHeight = 220;
  const paddingBottom = 30;
  const paddingTop = 20;
  const availableHeight = chartHeight - paddingBottom - paddingTop;

  return (
    <div className="relative w-full">
      <div className="flex items-center justify-end gap-6 mb-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-emerald-500" />
          <span className="text-slate-600 dark:text-neutral-400">Receitas</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-rose-500" />
          <span className="text-slate-600 dark:text-neutral-400">Despesas</span>
        </div>
      </div>

      <div className="h-[230px] flex items-end gap-3 sm:gap-6 pt-6 pb-2 border-b border-slate-200 dark:border-neutral-800">
        {data.map((item, idx) => {
          const incomeHeight = Math.max(4, (item.income / maxVal) * availableHeight);
          const expenseHeight = Math.max(4, (item.expense / maxVal) * availableHeight);
          const isHovered = hoveredIndex === idx;

          return (
            <div
              key={item.monthKey}
              className="flex-1 flex flex-col items-center justify-end h-full relative group cursor-pointer"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {isHovered && (
                <div className="absolute -top-16 z-20 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700/80 rounded-lg p-2.5 shadow-xl text-xs whitespace-nowrap pointer-events-none transition-all">
                  <div className="font-semibold text-slate-900 dark:text-neutral-200 mb-1">{item.label}</div>
                  <div className="text-emerald-600 dark:text-emerald-400 flex items-center justify-between gap-3">
                    <span>Receitas:</span>
                    <span className="font-mono tabular-nums">{formatBRL(item.income, settings.privacyMode)}</span>
                  </div>
                  <div className="text-rose-600 dark:text-rose-400 flex items-center justify-between gap-3">
                    <span>Despesas:</span>
                    <span className="font-mono tabular-nums">{formatBRL(item.expense, settings.privacyMode)}</span>
                  </div>
                </div>
              )}

              <div className="w-full flex items-end justify-center gap-1.5 h-full">
                <div
                  className="w-1/2 max-w-[20px] rounded-t bg-emerald-500/90 hover:bg-emerald-400 transition-all duration-300"
                  style={{ height: `${incomeHeight}px` }}
                />
                <div
                  className="w-1/2 max-w-[20px] rounded-t bg-rose-500/90 hover:bg-rose-400 transition-all duration-300"
                  style={{ height: `${expenseHeight}px` }}
                />
              </div>

              <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-2 font-medium">
                {item.label.split(' ')[0]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 2. Evolução do Saldo Acumulado (Line Chart)
export const BalanceEvolutionLineChart: React.FC<{ data: MonthlyData[] }> = ({ data }) => {
  const { settings } = useFinance();
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-neutral-400">
        Sem dados suficientes para calcular a evolução do saldo.
      </div>
    );
  }

  const values = data.map((d) => d.balance);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(100, ...values);
  const range = maxVal - minVal || 1;

  const width = 600;
  const height = 200;
  const paddingX = 40;
  const paddingY = 25;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1 || 1)) * (width - 2 * paddingX);
    const y = height - paddingY - ((d.balance - minVal) / range) * (height - 2 * paddingY);
    return { x, y, ...d };
  });

  const pathD = points.reduce((acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`), '');
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

  return (
    <div className="relative w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 overflow-visible">
        <defs>
          <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Zero baseline if in range */}
        {minVal < 0 && (
          <line
            x1={paddingX}
            y1={height - paddingY - ((0 - minVal) / range) * (height - 2 * paddingY)}
            x2={width - paddingX}
            y2={height - paddingY - ((0 - minVal) / range) * (height - 2 * paddingY)}
            stroke="#94a3b8"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
        )}

        {/* Fill Area */}
        <path d={areaD} fill="url(#balanceGrad)" />

        {/* Line */}
        <path d={pathD} fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Points */}
        {points.map((pt, i) => (
          <g key={pt.monthKey} onMouseEnter={() => setHoveredPoint(i)} onMouseLeave={() => setHoveredPoint(null)}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredPoint === i ? 6 : 4}
              className="fill-emerald-500 dark:fill-emerald-400 stroke-white dark:stroke-neutral-900 cursor-pointer transition-all duration-200"
              strokeWidth="2"
            />
          </g>
        ))}
      </svg>

      {/* Hover Info Tooltip */}
      {hoveredPoint !== null && (
        <div
          className="absolute z-20 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 rounded-lg p-2.5 shadow-xl text-xs pointer-events-none -translate-x-1/2 -top-2"
          style={{
            left: `${(points[hoveredPoint].x / width) * 100}%`,
          }}
        >
          <div className="font-semibold text-slate-800 dark:text-neutral-300">{points[hoveredPoint].label}</div>
          <div className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
            {formatBRL(points[hoveredPoint].balance, settings.privacyMode)}
          </div>
        </div>
      )}

      {/* X Labels */}
      <div className="flex justify-between px-6 pt-2 text-[11px] text-slate-500 dark:text-neutral-400">
        {data.map((item) => (
          <span key={item.monthKey}>{item.label.split(' ')[0]}</span>
        ))}
      </div>
    </div>
  );
};

// 3. Gastos por Categoria (Donut / Rosca Chart)
export interface CategoryShare {
  category: string;
  amount: number;
  percentage: number;
  color: string;
}

export const CategoryDonutChart: React.FC<{ data: CategoryShare[] }> = ({ data }) => {
  const { settings } = useFinance();
  const [hoveredCat, setHoveredCat] = useState<CategoryShare | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-500 dark:text-neutral-400">
        Nenhum gasto por categoria registrado no período selecionado.
      </div>
    );
  }

  const total = data.reduce((acc, curr) => acc + curr.amount, 0);

  // SVG Donut calculation
  const size = 180;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 justify-center">
      <div className="relative w-[180px] h-[180px] shrink-0">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            className="stroke-slate-200/70 dark:stroke-white/5"
            strokeWidth={strokeWidth}
          />
          {data.map((item) => {
            const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
            accumulatedPercent += item.percentage;

            return (
              <circle
                key={item.category}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={item.color}
                strokeWidth={hoveredCat?.category === item.category ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-300 cursor-pointer"
                onMouseEnter={() => setHoveredCat(item)}
                onMouseLeave={() => setHoveredCat(null)}
              />
            );
          })}
        </svg>

        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-[10px] text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
            {hoveredCat ? hoveredCat.category : 'Total'}
          </span>
          <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-neutral-100">
            {hoveredCat
              ? `${hoveredCat.percentage.toFixed(1)}%`
              : formatBRL(total, settings.privacyMode)}
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 w-full max-h-48 overflow-y-auto space-y-2 pr-2">
        {data.slice(0, 7).map((item) => (
          <div
            key={item.category}
            className={`flex items-center justify-between text-xs p-1.5 rounded transition-colors cursor-pointer ${
              hoveredCat?.category === item.category
                ? 'bg-slate-100 dark:bg-neutral-800'
                : 'hover:bg-slate-100/60 dark:hover:bg-neutral-800/40'
            }`}
            onMouseEnter={() => setHoveredCat(item)}
            onMouseLeave={() => setHoveredCat(null)}
          >
            <div className="flex items-center gap-2 truncate">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
              <span className="text-slate-700 dark:text-neutral-300 truncate">{item.category}</span>
            </div>
            <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
              <span className="text-slate-500 dark:text-neutral-400 text-[11px]">{item.percentage.toFixed(1)}%</span>
              <span className="font-semibold text-slate-900 dark:text-neutral-200">
                {formatBRL(item.amount, settings.privacyMode)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 4. Economia Mensal (Bar Chart)
export const MonthlySavingsBarChart: React.FC<{ data: MonthlyData[] }> = ({ data }) => {
  const { settings } = useFinance();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-slate-500 dark:text-neutral-400">
        Nenhum dado para o cálculo de economia mensal.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => Math.abs(d.saved)), 500);
  const chartHeight = 170;

  return (
    <div className="relative w-full pt-4">
      <div className="h-[170px] flex items-end gap-3 sm:gap-6 pb-2 border-b border-slate-200 dark:border-neutral-800">
        {data.map((item, idx) => {
          const isPositive = item.saved >= 0;
          const height = Math.max(4, (Math.abs(item.saved) / maxVal) * (chartHeight - 40));
          const isHovered = hoveredIndex === idx;

          return (
            <div
              key={item.monthKey}
              className="flex-1 flex flex-col items-center justify-end h-full relative group cursor-pointer"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {isHovered && (
                <div className="absolute -top-12 z-20 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 rounded-lg p-2 shadow-xl text-xs whitespace-nowrap pointer-events-none">
                  <div className="font-semibold text-slate-900 dark:text-neutral-200">{item.label}</div>
                  <div className={`font-mono tabular-nums font-bold ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {formatBRL(item.saved, settings.privacyMode)}
                  </div>
                </div>
              )}

              <div
                className={`w-full max-w-[28px] rounded-t transition-all duration-300 ${
                  isPositive ? 'bg-emerald-500/80 hover:bg-emerald-400' : 'bg-rose-500/80 hover:bg-rose-400'
                }`}
                style={{ height: `${height}px` }}
              />

              <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-2 font-medium">
                {item.label.split(' ')[0]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 5. Previsão Financeira: Realizado vs Projeção Futura (Solid vs Dotted Line)
export interface ForecastPoint {
  label: string;
  actual?: number;
  projected?: number;
}

export const ForecastProjectionChart: React.FC<{ points: ForecastPoint[] }> = ({ points }) => {
  const { settings } = useFinance();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!points || points.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-500 dark:text-neutral-400">
        Dados insuficientes para gerar a curva de projeção financeira.
      </div>
    );
  }

  const allVals = points.flatMap((p) => [p.actual, p.projected]).filter((v): v is number => v !== undefined);
  const minVal = Math.min(...allVals, 0);
  const maxVal = Math.max(...allVals, 1000);
  const range = maxVal - minVal || 1;

  const width = 640;
  const height = 220;
  const padX = 45;
  const padY = 30;

  const getCoord = (idx: number, val: number) => {
    const x = padX + (idx / (points.length - 1 || 1)) * (width - 2 * padX);
    const y = height - padY - ((val - minVal) / range) * (height - 2 * padY);
    return { x, y };
  };

  // Actual points (historical)
  const actualCoords = points
    .map((p, i) => (p.actual !== undefined ? { ...getCoord(i, p.actual), index: i, val: p.actual, label: p.label } : null))
    .filter(Boolean) as { x: number; y: number; index: number; val: number; label: string }[];

  // Projected points (future)
  const projectedCoords = points
    .map((p, i) =>
      p.projected !== undefined ? { ...getCoord(i, p.projected), index: i, val: p.projected, label: p.label } : null
    )
    .filter(Boolean) as { x: number; y: number; index: number; val: number; label: string }[];

  const actualPath = actualCoords.reduce(
    (acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
    ''
  );

  const projectedPath = projectedCoords.reduce(
    (acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
    ''
  );

  return (
    <div className="relative w-full overflow-hidden">
      <div className="flex items-center justify-end gap-6 mb-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-5 h-0.5 bg-emerald-500" />
          <span className="text-slate-600 dark:text-neutral-400">Histórico Realizado</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-5 h-0.5 border-t-2 border-dashed border-cyan-500 dark:border-cyan-400" />
          <span className="text-slate-600 dark:text-neutral-400">Projeção Futura (Estimativa)</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 overflow-visible">
        {/* Solid Line for Actual */}
        {actualPath && (
          <path
            d={actualPath}
            fill="none"
            stroke="#10B981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Dotted/Dashed Line for Forecast */}
        {projectedPath && (
          <path
            d={projectedPath}
            fill="none"
            stroke="#06B6D4"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Dots for Actual */}
        {actualCoords.map((pt) => (
          <circle
            key={`act-${pt.index}`}
            cx={pt.x}
            cy={pt.y}
            r="4"
            className="fill-emerald-500 stroke-white dark:stroke-neutral-900 cursor-pointer"
            strokeWidth="2"
            onMouseEnter={() => setHoveredIdx(pt.index)}
            onMouseLeave={() => setHoveredIdx(null)}
          />
        ))}

        {/* Dots for Projected */}
        {projectedCoords.map((pt) => (
          <circle
            key={`proj-${pt.index}`}
            cx={pt.x}
            cy={pt.y}
            r="4"
            className="fill-cyan-500 dark:fill-cyan-400 stroke-white dark:stroke-neutral-900 cursor-pointer"
            strokeWidth="2"
            onMouseEnter={() => setHoveredIdx(pt.index)}
            onMouseLeave={() => setHoveredIdx(null)}
          />
        ))}
      </svg>

      {/* Tooltip */}
      {hoveredIdx !== null && (
        <div
          className="absolute z-20 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 rounded-lg p-2.5 shadow-xl text-xs pointer-events-none -translate-x-1/2 -top-2"
          style={{
            left: `${((padX + (hoveredIdx / (points.length - 1 || 1)) * (width - 2 * padX)) / width) * 100}%`,
          }}
        >
          <div className="font-semibold text-slate-800 dark:text-neutral-300">{points[hoveredIdx].label}</div>
          {points[hoveredIdx].actual !== undefined && (
            <div className="text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              Real: {formatBRL(points[hoveredIdx].actual!, settings.privacyMode)}
            </div>
          )}
          {points[hoveredIdx].projected !== undefined && (
            <div className="text-cyan-600 dark:text-cyan-400 font-mono tabular-nums">
              Previsão: {formatBRL(points[hoveredIdx].projected!, settings.privacyMode)}
            </div>
          )}
        </div>
      )}

      {/* X Labels */}
      <div className="flex justify-between px-6 pt-2 text-[11px] text-slate-500 dark:text-neutral-400">
        {points.map((pt) => (
          <span key={pt.label}>{pt.label}</span>
        ))}
      </div>
    </div>
  );
};

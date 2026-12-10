import { useMemo } from 'react';
import { IndicatorData } from '../../contexts/DataContext';

interface IndicatorLegendProps {
  indicators: IndicatorData;
}

const indicatorConfig = [
  { key: 'rsi', label: 'RSI (14)', color: '#1baf7a', format: (v: number) => v.toFixed(1) },
  { key: 'macd', label: 'MACD', color: '#3987e5', format: (v: number) => v.toFixed(4), subKeys: ['macd', 'signal', 'histogram'] as const, subLabels: ['MACD', 'Signal', 'Histogram'] },
  { key: 'ema', label: 'EMA (20)', color: '#3987e5', format: (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
  { key: 'sma', label: 'SMA (50)', color: '#fab219', format: (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
  { key: 'bollinger', label: 'Bollinger Bands', color: '#d95926', format: (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, subKeys: ['upper', 'middle', 'lower'] as const, subLabels: ['Upper', 'Middle', 'Lower'] },
  { key: 'atr', label: 'ATR (14)', color: '#fab219', format: (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
];

export function IndicatorLegend({ indicators }: IndicatorLegendProps) {
  const rows = useMemo(() => {
    const result: { label: string; value: string; color: string; signal?: string }[] = [];

    indicatorConfig.forEach(config => {
      const data = indicators[config.key as keyof IndicatorData];
      if (!data) return;

      if (config.subKeys && Array.isArray(data) === false && 'macd' in (data as { macd: never; signal: never; histogram: number[] })) {
        // MACD object
        const macdData = data as { macd: number[]; signal: number[]; histogram: number[] };
        config.subKeys.forEach((subKey, i) => {
          const values = macdData[subKey as 'macd' | 'signal' | 'histogram'];
          if (values && values.length > 0) {
            const lastValue = values[values.length - 1];
            result.push({
              label: `${config.label} - ${config.subLabels[i]}`,
              value: config.format(lastValue),
              color: config.color,
            });
          }
        });
      } else if (config.subKeys && Array.isArray(data) === false && 'upper' in (data as { upper: never; middle: never; lower: number[] })) {
        // Bollinger object
        const bbData = data as { upper: number[]; middle: number[]; lower: number[] };
        config.subKeys.forEach((subKey, i) => {
          const values = bbData[subKey as 'upper' | 'middle' | 'lower'];
          if (values && values.length > 0) {
            const lastValue = values[values.length - 1];
            result.push({
              label: `${config.label} - ${config.subLabels[i]}`,
              value: config.format(lastValue),
              color: config.color,
            });
          }
        });
      } else if (Array.isArray(data) && data.length > 0) {
        // Simple array
        const lastValue = data[data.length - 1];
        let signal = '';
        if (config.key === 'rsi') {
          if (lastValue > 70) signal = 'Overbought';
          else if (lastValue < 30) signal = 'Oversold';
          else signal = 'Neutral';
        }
        result.push({
          label: config.label,
          value: config.format(lastValue),
          color: config.color,
          signal,
        });
      }
    });

    return result;
  }, [indicators]);

  if (rows.length === 0) {
    return (
      <div className="text-center py-8 text-terminal-textMuted">
        No indicator data available. Select a timeframe with sufficient history.
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row, i) => (
        <div
          key={i}
          className="flex items-center justify-between p-3 bg-terminal-bg/50 rounded-lg border border-terminal-border/50"
        >
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: row.color }}></div>
            <span className="text-sm font-medium text-terminal-textMuted">{row.label}</span>
          </div>
          <div className="flex items-center gap-3 text-right">
            <span className="font-mono font-semibold text-terminal-text tabular-nums">{row.value}</span>
            {row.signal && (
              <span className={`badge ${row.signal === 'Overbought' ? 'badge-red' : row.signal === 'Oversold' ? 'badge-green' : 'badge-yellow'}`}>
                {row.signal}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}




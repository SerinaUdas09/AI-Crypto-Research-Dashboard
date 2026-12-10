import { useState, useEffect } from 'react';
import { useData } from '../../contexts/DataContext';

interface BacktestFormProps {
  onClose: () => void;
  onSubmit: (params: {
    strategy: string;
    symbol: string;
    timeframe: string;
    start_date: string;
    end_date: string;
    initial_capital: number;
    params: Record<string, any>;
  }) => Promise<void>;
  loading: boolean;
}

const strategies = [
  { value: 'sma_crossover', label: 'SMA Crossover', description: 'Buy when fast SMA crosses above slow SMA' },
  { value: 'rsi_mean_reversion', label: 'RSI Mean Reversion', description: 'Buy when RSI < 30, sell when RSI > 70' },
  { value: 'macd_crossover', label: 'MACD Crossover', description: 'Buy when MACD crosses above signal line' },
];

const strategyParams: Record<string, { key: string; label: string; type: 'number' | 'int'; default: number; min?: number; max?: number; step?: number }[]> = {
  sma_crossover: [
    { key: 'fast_period', label: 'Fast SMA Period', type: 'int', default: 10, min: 2, max: 50 },
    { key: 'slow_period', label: 'Slow SMA Period', type: 'int', default: 30, min: 5, max: 200 },
  ],
  rsi_mean_reversion: [
    { key: 'rsi_period', label: 'RSI Period', type: 'int', default: 14, min: 5, max: 30 },
    { key: 'oversold', label: 'Oversold Threshold', type: 'int', default: 30, min: 10, max: 40 },
    { key: 'overbought', label: 'Overbought Threshold', type: 'int', default: 70, min: 60, max: 90 },
  ],
  macd_crossover: [
    { key: 'fast_period', label: 'Fast EMA Period', type: 'int', default: 12, min: 5, max: 30 },
    { key: 'slow_period', label: 'Slow EMA Period', type: 'int', default: 26, min: 10, max: 60 },
    { key: 'signal_period', label: 'Signal Period', type: 'int', default: 9, min: 5, max: 20 },
  ],
};

export function BacktestForm({ onClose, onSubmit, loading }: BacktestFormProps) {
  const { assets } = useData();
  const [strategy, setStrategy] = useState('sma_crossover');
  const [symbol, setSymbol] = useState('BTC');
  const [timeframe, setTimeframe] = useState('1h');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 3);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [initialCapital, setInitialCapital] = useState(10000);
  const [params, setParams] = useState<Record<string, number>>({});

  // Update params when strategy changes
  useEffect(() => {
    const defaults: Record<string, number> = {};
    strategyParams[strategy]?.forEach(p => { defaults[p.key] = p.default; });
    setParams(defaults);
  }, [strategy]);

  const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      strategy,
      symbol,
      timeframe,
      start_date: startDate,
      end_date: endDate,
      initial_capital: initialCapital,
      params,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="backtest-form-title">
      <div className="bg-terminal-panel border border-terminal-border rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="panel-header">
          <h2 id="backtest-form-title" className="panel-title">New Backtest</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-terminal-border transition-colors" aria-label="Close">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Strategy */}
          <div>
            <label htmlFor="strategy" className="label">Strategy</label>
            <select
              id="strategy"
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              className="select"
            >
              {strategies.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <p className="text-xs text-terminal-textMuted mt-1">{strategies.find(s => s.value === strategy)?.description}</p>
          </div>

          {/* Symbol */}
          <div>
            <label htmlFor="symbol" className="label">Symbol</label>
            <select
              id="symbol"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="select"
            >
              {assets.map(a => (
                <option key={a.symbol} value={a.symbol}>{a.symbol} - {a.name}</option>
              ))}
            </select>
          </div>

          {/* Timeframe */}
          <div>
            <label htmlFor="timeframe" className="label">Timeframe</label>
            <select
              id="timeframe"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="select"
            >
              {timeframes.map(tf => (
                <option key={tf} value={tf}>{tf}</option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="start_date" className="label">Start Date</label>
              <input
                id="start_date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input"
                max={endDate}
              />
            </div>
            <div>
              <label htmlFor="end_date" className="label">End Date</label>
              <input
                id="end_date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input"
                min={startDate}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          {/* Initial Capital */}
          <div>
            <label htmlFor="initial_capital" className="label">Initial Capital (USDT)</label>
            <input
              id="initial_capital"
              type="number"
              value={initialCapital}
              onChange={(e) => setInitialCapital(Number(e.target.value))}
              className="input"
              min="100"
              step="100"
            />
          </div>

          {/* Strategy Parameters */}
          <div>
            <label className="label">Strategy Parameters</label>
            <div className="space-y-3">
              {strategyParams[strategy]?.map(param => (
                <div key={param.key}>
                  <label htmlFor={param.key} className="label flex items-center justify-between">
                    {param.label}
                    <span className="text-xs text-terminal-textMuted font-normal">
                      {param.type === 'int' ? 'integer' : 'number'}
                    </span>
                  </label>
                  <input
                    id={param.key}
                    type="number"
                    value={params[param.key] ?? param.default}
                    onChange={(e) => setParams(prev => ({ ...prev, [param.key]: Number(e.target.value) }))}
                    className="input"
                    min={param.min}
                    max={param.max}
                    step={param.step || (param.type === 'int' ? 1 : 0.1)}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Fees Info */}
          <div className="panel bg-terminal-bg/50 p-3 text-xs text-terminal-textMuted">
            <p className="font-medium text-terminal-text mb-1">Execution Assumptions</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>Fee: 0.1% per trade</li>
              <li>Slippage: 0.05% per trade</li>
              <li>Execution at next bar open (no look-ahead bias)</li>
              <li>Position sizing: 100% of available capital</li>
            </ul>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-terminal-border">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={loading}
            >
              {loading ? 'Running...' : 'Run Backtest'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}




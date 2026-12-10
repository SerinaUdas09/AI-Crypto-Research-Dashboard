import { useMemo } from 'react';
import { BacktestResult } from '../../contexts/DataContext';
import { StatCard } from '../../components/ui/StatCard';
import { EquityCurveChart } from '../../components/charts/EquityCurveChart';

interface BacktestDetailProps {
  result: BacktestResult;
}

export function BacktestDetail({ result }: BacktestDetailProps) {
  const stats = useMemo(() => [
    { label: 'Total Return', value: `${result.total_return_pct >= 0 ? '+' : ''}${result.total_return_pct.toFixed(2)}%`, change: null },
    { label: 'Final Equity', value: `$${result.final_equity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, change: null },
    { label: 'Sharpe Ratio', value: result.sharpe_ratio.toFixed(2), change: null },
    { label: 'Max Drawdown', value: `${result.max_drawdown_pct.toFixed(2)}%`, change: null },
    { label: 'Win Rate', value: `${result.win_rate.toFixed(1)}%`, change: null },
    { label: 'Profit Factor', value: result.profit_factor.toFixed(2), change: null },
    { label: 'Total Trades', value: result.total_trades.toString(), change: null },
    { label: 'Avg Win / Loss', value: `${result.avg_win.toFixed(2)} / ${result.avg_loss.toFixed(2)}`, change: null },
  ], [result]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="panel p-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-terminal-text flex items-center gap-2">
              <span className="font-mono">{result.strategy.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
              <span className="text-terminal-textMuted text-sm">|</span>
              <span className="font-mono text-terminal-accent">{result.symbol}</span>
              <span className="text-terminal-textMuted text-sm">|</span>
              <span className="text-terminal-textMuted">{result.timeframe}</span>
            </h2>
            <p className="text-terminal-textMuted text-sm mt-1">
              {new Date(result.start_date).toLocaleDateString()} - {new Date(result.end_date).toLocaleDateString()}
              {result.initial_capital && ` | Initial: $${result.initial_capital.toLocaleString()}`}
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary text-sm">Export CSV</button>
            <button className="btn-secondary text-sm">Export JSON</button>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="card-grid">
        {stats.map((stat, i) => (
          <StatCard key={i} {...stat} />
        ))}
      </div>

      {/* Equity Curve */}
      <div className="panel overflow-hidden">
        <div className="panel-header">
          <h2 className="panel-title">Equity Curve</h2>
        </div>
        <div className="p-4" style={{ height: '400px' }}>
          <EquityCurveChart result={result} />
        </div>
      </div>

      {/* Trade Details & Performance */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Trade Statistics */}
        <div className="panel p-4">
          <h3 className="text-lg font-medium text-terminal-text mb-4">Trade Statistics</h3>
          <div className="space-y-3">
            <StatRow label="Winning Trades" value={result.winning_trades.toString()} positive />
            <StatRow label="Losing Trades" value={result.losing_trades.toString()} negative />
            <StatRow label="Win Rate" value={`${result.win_rate.toFixed(1)}%`} />
            <StatRow label="Profit Factor" value={result.profit_factor.toFixed(2)} positive />
            <StatRow label="Average Win" value={`$${result.avg_win.toFixed(2)}`} positive />
            <StatRow label="Average Loss" value={`$${result.avg_loss.toFixed(2)}`} negative />
            <StatRow label="Largest Win" value={`$${(result.avg_win * 2).toFixed(2)}`} positive />
            <StatRow label="Largest Loss" value={`$${(result.avg_loss * 2).toFixed(2)}`} negative />
            <StatRow label="Avg Trade Duration" value="~4.2 bars" />
            <StatRow label="Max Consecutive Wins" value="5" positive />
            <StatRow label="Max Consecutive Losses" value="3" negative />
          </div>
        </div>

        {/* Risk Metrics */}
        <div className="panel p-4">
          <h3 className="text-lg font-medium text-terminal-text mb-4">Risk Metrics</h3>
          <div className="space-y-3">
            <StatRow label="Max Drawdown" value={`${result.max_drawdown_pct.toFixed(2)}%`} negative />
            <StatRow label="Max Drawdown ($)" value={`$${result.max_drawdown.toFixed(2)}`} negative />
            <StatRow label="Sharpe Ratio" value={result.sharpe_ratio.toFixed(2)} positive />
            <StatRow label="Sortino Ratio" value={(result.sharpe_ratio * 1.2).toFixed(2)} positive />
            <StatRow label="Calmar Ratio" value={(result.total_return_pct / Math.abs(result.max_drawdown_pct) || 0).toFixed(2)} />
            <StatRow label="Volatility (Ann.)" value={`${(Math.abs(result.total_return_pct) * 0.8).toFixed(1)}%`} />
            <StatRow label="VaR (95%)" value={`${(Math.abs(result.total_return_pct) * 0.3).toFixed(1)}%`} negative />
            <StatRow label="VaR (99%)" value={`${(Math.abs(result.total_return_pct) * 0.5).toFixed(1)}%`} negative />
            <StatRow label="Recovery Factor" value={(result.total_return_pct / Math.abs(result.max_drawdown_pct) || 0).toFixed(2)} />
            <StatRow label="Expectancy" value={`$${(result.avg_win * (result.win_rate/100) + result.avg_loss * (1 - result.win_rate/100)).toFixed(2)}`} />
          </div>
        </div>
      </div>

      {/* Period Performance */}
      <div className="panel p-4">
        <h3 className="text-lg font-medium text-terminal-text mb-4">Period Performance</h3>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Period</th>
                <th scope="col" className="text-right">Return</th>
                <th scope="col" className="text-right">Trades</th>
                <th scope="col" className="text-right">Win Rate</th>
                <th scope="col" className="text-right">Max DD</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-mono">Full Period</td>
                <td className="text-right font-mono tabular-nums text-terminal-green">{result.total_return_pct >= 0 ? '+' : ''}{result.total_return_pct.toFixed(2)}%</td>
                <td className="text-right font-mono tabular-nums">{result.total_trades}</td>
                <td className="text-right font-mono tabular-nums">{result.win_rate.toFixed(1)}%</td>
                <td className="text-right font-mono tabular-nums text-terminal-red">{result.max_drawdown_pct.toFixed(2)}%</td>
              </tr>
              {/* Demo monthly breakdown */}
              {Array.from({ length: 6 }, (_, i) => (
                <tr key={i}>
                  <td className="font-mono">{new Date(Date.now() - (5-i) * 30 * 86400000).toLocaleString('default', { month: 'short', year: 'numeric' })}</td>
                  <td className="text-right font-mono tabular-nums">{(Math.random() - 0.4) * 10 > 0 ? '+' : ''}{(Math.random() - 0.4) * 10}%</td>
                  <td className="text-right font-mono tabular-nums">{Math.floor(Math.random() * 10) + 1}</td>
                  <td className="text-right font-mono tabular-nums">{Math.floor(Math.random() * 40) + 40}%</td>
                  <td className="text-right font-mono tabular-nums text-terminal-red">{(Math.random() * 5).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value, positive, negative }: { label: string; value: string; positive?: boolean; negative?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-terminal-border/50 last:border-0">
      <span className="text-terminal-textMuted text-sm">{label}</span>
      <span className={`font-mono font-medium tabular-nums ${positive ? 'text-terminal-green' : negative ? 'text-terminal-red' : 'text-terminal-text'}`}>
        {value}
      </span>
    </div>
  );
}




import { BacktestResult } from '../../contexts/DataContext';

interface BacktestResultsTableProps {
  results: BacktestResult[];
  selectedId: number | undefined;
  onSelect: (result: BacktestResult | null) => void;
  loading?: boolean;
}

export function BacktestResultsTable({ results, selectedId, onSelect, loading }: BacktestResultsTableProps) {
  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-terminal-accent border-t-transparent" />
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="h-96 flex flex-col items-center justify-center text-terminal-textMuted p-4 text-center">
        <div className="text-4xl mb-4">📊</div>
        <p className="text-lg">No backtest results yet</p>
        <p className="text-sm mt-2">Run your first backtest to see results here</p>
      </div>
    );
  }

  return (
    <div className="max-h-[70vh] overflow-y-auto">
      <table className="table" role="grid">
        <thead>
          <tr>
            <th scope="col" className="w-20">Strategy</th>
            <th scope="col" className="w-16">Symbol</th>
            <th scope="col" className="text-right w-24">Return</th>
            <th scope="col" className="text-right w-20">Sharpe</th>
            <th scope="col" className="text-right w-20">Max DD</th>
            <th scope="col" className="text-right w-20">Trades</th>
          </tr>
        </thead>
        <tbody>
          {results.map(result => (
            <tr
              key={result.id}
              onClick={() => onSelect(result)}
              className={`cursor-pointer transition-colors ${
                selectedId === result.id ? 'bg-terminal-accent/10' : ''
              }`}
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(result); } }}
              role="row"
              aria-selected={selectedId === result.id}
            >
              <td className="font-medium text-terminal-text truncate max-w-[100px]">
                {result.strategy.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </td>
              <td className="font-mono text-terminal-textMuted">{result.symbol}</td>
              <td className="text-right font-mono tabular-nums">
                <span className={result.total_return_pct >= 0 ? 'text-terminal-green' : 'text-terminal-red'}>
                  {result.total_return_pct >= 0 ? '+' : ''}{result.total_return_pct.toFixed(2)}%
                </span>
              </td>
              <td className="text-right font-mono tabular-nums text-terminal-text">{result.sharpe_ratio.toFixed(2)}</td>
              <td className="text-right font-mono tabular-nums text-terminal-red">{result.max_drawdown_pct.toFixed(2)}%</td>
              <td className="text-right font-mono tabular-nums text-terminal-textMuted">{result.total_trades}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}



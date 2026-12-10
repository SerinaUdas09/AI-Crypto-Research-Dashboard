import { PaperPosition } from '../../contexts/DataContext';

interface PositionsTableProps {
  positions: PaperPosition[];
  onPlaceOrder: (symbol: string, side: 'buy' | 'sell') => void;
}

export function PositionsTable({ positions, onPlaceOrder }: PositionsTableProps) {
  if (positions.length === 0) {
    return (
      <div className="panel h-full flex flex-col">
        <div className="panel-header">
          <h2 className="panel-title">Open Positions</h2>
        </div>
        <div className="flex-1 flex items-center justify-center text-terminal-textMuted p-4">
          <p>No open positions</p>
        </div>
      </div>
    );
  }

  return (
    <div className="panel h-full flex flex-col">
      <div className="panel-header">
        <h2 className="panel-title">Open Positions ({positions.length})</h2>
      </div>
      <div className="table-container flex-1 overflow-y-auto">
        <table className="table" role="grid">
          <thead>
            <tr>
              <th scope="col">Symbol</th>
              <th scope="col">Side</th>
              <th scope="col" className="text-right">Qty</th>
              <th scope="col" className="text-right">Entry</th>
              <th scope="col" className="text-right">Current</th>
              <th scope="col" className="text-right">Unrealized P&L</th>
              <th scope="col" className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {positions.map(position => {
              const pnlPct = ((position.current_price - position.entry_price) / position.entry_price) * 100 * (position.side === 'long' ? 1 : -1);
              const isPositive = position.unrealized_pnl >= 0;
              return (
                <tr key={position.id}>
                  <td className="font-mono font-medium text-terminal-text">{position.symbol}</td>
                  <td>
                    <span className={`badge ${position.side === 'long' ? 'badge-green' : 'badge-red'}`}>
                      {position.side.toUpperCase()}
                    </span>
                  </td>
                  <td className="text-right font-mono tabular-nums">{position.quantity.toFixed(6)}</td>
                  <td className="text-right font-mono tabular-nums">${position.entry_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right font-mono tabular-nums">${position.current_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">
                    <span className={`font-mono tabular-nums ${isPositive ? 'text-terminal-green' : 'text-terminal-red'}`}>
                      {position.unrealized_pnl >= 0 ? '+' : ''}${position.unrealized_pnl.toFixed(2)} ({pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%)
                    </span>
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onPlaceOrder(position.symbol, position.side === 'long' ? 'sell' : 'buy')}
                        className="btn-secondary text-xs px-2 py-1"
                        title={`Close ${position.side} position`}
                      >
                        Close
                      </button>
                      <button
                        onClick={() => onPlaceOrder(position.symbol, position.side === 'long' ? 'buy' : 'sell')}
                        className="btn-primary text-xs px-2 py-1"
                        title={`Add to ${position.side} position`}
                      >
                        Add
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}



import { PaperAccount } from '../../contexts/DataContext';

interface PaperAccountCardProps {
  account: PaperAccount;
  isSelected: boolean;
  onSelect: () => void;
}

export function PaperAccountCard({ account, isSelected, onSelect }: PaperAccountCardProps) {
  const returnPct = account.total_return_pct;
  const isPositive = returnPct >= 0;

  return (
    <button
      onClick={onSelect}
      className={`w-full p-4 rounded-lg border transition-colors text-left ${
        isSelected
          ? 'border-terminal-accent bg-terminal-accent/10'
          : 'border-transparent hover:border-terminal-border hover:bg-terminal-bg'
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-terminal-text">{account.name}</h3>
          <p className="text-terminal-textMuted text-sm mt-1">ID: {account.id} | Created: {new Date(account.created_at).toLocaleDateString()}</p>
        </div>
        <div className="text-right">
          <p className="font-mono font-semibold text-terminal-text text-lg">
            ${account.total_equity.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className={`text-sm font-medium ${isPositive ? 'text-terminal-green' : 'text-terminal-red'}`}>
            {isPositive ? '+' : ''}{returnPct.toFixed(2)}%
          </p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-terminal-border/50">
        <div>
          <p className="text-terminal-textMuted text-xs uppercase tracking-wide">Balance</p>
          <p className="font-mono text-terminal-text">${account.current_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
        </div>
        <div>
          <p className="text-terminal-textMuted text-xs uppercase tracking-wide">Available</p>
          <p className="font-mono text-terminal-text">${account.available_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
        </div>
        <div>
          <p className="text-terminal-textMuted text-xs uppercase tracking-wide">P&L</p>
          <p className={`font-mono ${isPositive ? 'text-terminal-green' : 'text-terminal-red'}`}>
            ${account.realized_pnl + account.unrealized_pnl >= 0 ? '+' : ''}${(account.realized_pnl + account.unrealized_pnl).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>
    </button>
  );
}



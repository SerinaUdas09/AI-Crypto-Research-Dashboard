import { PaperAccount } from '../../contexts/DataContext';

interface AccountSummaryProps {
  account: PaperAccount;
}

export function AccountSummary({ account }: AccountSummaryProps) {
  const totalPnl = account.realized_pnl + account.unrealized_pnl;
  const isPositive = totalPnl >= 0;
  const returnPct = account.total_return_pct;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatBox
        label="Total Equity"
        value={`$${account.total_equity.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
      />
      <StatBox
        label="Available Balance"
        value={`$${account.available_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
      />
      <StatBox
        label="Total P&L"
        value={`${totalPnl >= 0 ? '+' : ''}$${totalPnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
        positive={isPositive}
      />
      <StatBox
        label="Return"
        value={`${returnPct >= 0 ? '+' : ''}${returnPct.toFixed(2)}%`}
        positive={returnPct >= 0}
      />
      <StatBox
        label="Realized P&L"
        value={`${account.realized_pnl >= 0 ? '+' : ''}$${account.realized_pnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
        positive={account.realized_pnl >= 0}
      />
      <StatBox
        label="Unrealized P&L"
        value={`${account.unrealized_pnl >= 0 ? '+' : ''}$${account.unrealized_pnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
        positive={account.unrealized_pnl >= 0}
      />
      <StatBox
        label="Initial Balance"
        value={`$${account.initial_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
      />
      <StatBox
        label="Current Balance"
        value={`$${account.current_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
      />
    </div>
  );
}

function StatBox({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return (
    <div className="panel bg-terminal-bg/50 p-4">
      <p className="text-terminal-textMuted text-xs uppercase tracking-wide">{label}</p>
      <p className={`font-mono font-semibold text-terminal-text mt-1 ${positive !== undefined ? (positive ? 'text-terminal-green' : 'text-terminal-red') : ''}`}>
        {value}
      </p>
    </div>
  );
}



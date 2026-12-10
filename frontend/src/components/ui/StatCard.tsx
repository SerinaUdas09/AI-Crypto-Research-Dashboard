interface StatCardProps {
  label: string;
  value: string;
  change?: number | null;
  changeLabel?: string;
}

export function StatCard({ label, value, change, changeLabel }: StatCardProps) {
  const isPositive = change !== null && change !== undefined && change >= 0;

  return (
    <div className="stat-card">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      {change !== null && change !== undefined && changeLabel && (
        <p className={`stat-change-${isPositive ? 'positive' : 'negative'} text-sm mt-2`}>
          {isPositive ? '+' : ''}{change.toFixed(2)}% {changeLabel}
        </p>
      )}
    </div>
  );
}



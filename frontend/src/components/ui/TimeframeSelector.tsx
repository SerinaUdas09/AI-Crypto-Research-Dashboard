interface TimeframeSelectorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

const timeframes = [
  { value: '1m', label: '1m' },
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '1h', label: '1h' },
  { value: '4h', label: '4h' },
  { value: '1d', label: '1d' },
  { value: '1w', label: '1w' },
];

export function TimeframeSelector({ value, onChange, className = '' }: TimeframeSelectorProps) {
  return (
    <div className={`flex items-center gap-1 bg-terminal-bg border border-terminal-border rounded-lg p-1 ${className}`} role="group" aria-label="Select timeframe">
      {timeframes.map(tf => (
        <button
          key={tf.value}
          onClick={() => onChange(tf.value)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            value === tf.value
              ? 'bg-terminal-accent text-white'
              : 'text-terminal-textMuted hover:text-terminal-text hover:bg-terminal-border'
          }`}
          aria-pressed={value === tf.value}
        >
          {tf.label}
        </button>
      ))}
    </div>
  );
}



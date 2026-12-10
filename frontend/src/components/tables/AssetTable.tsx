import { Asset } from '../../contexts/DataContext';

interface AssetTableProps {
  assets: Asset[];
  selectedAsset: string;
  onSelectAsset: (symbol: string) => void;
  loading?: boolean;
}

export function AssetTable({ assets, selectedAsset, onSelectAsset, loading }: AssetTableProps) {
  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-terminal-accent border-t-transparent" aria-label="Loading assets" />
      </div>
    );
  }

  return (
    <div className="table-container max-h-96">
      <table className="table" role="grid">
        <thead>
          <tr>
            <th scope="col" className="w-24">Symbol</th>
            <th scope="col" className="hidden sm:table-cell">Name</th>
            <th scope="col" className="text-right w-32">Price</th>
            <th scope="col" className="text-right w-28">24h %</th>
            <th scope="col" className="text-right hidden md:table-cell w-28">Volume</th>
          </tr>
        </thead>
        <tbody>
          {assets.map(asset => (
            <tr
              key={asset.symbol}
              onClick={() => onSelectAsset(asset.symbol)}
              className={`cursor-pointer transition-colors ${
                selectedAsset === asset.symbol ? 'bg-terminal-accent/10' : ''
              }`}
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectAsset(asset.symbol); } }}
              role="row"
              aria-selected={selectedAsset === asset.symbol}
            >
              <td className="font-mono font-medium text-terminal-text">{asset.symbol}</td>
              <td className="hidden sm:table-cell text-terminal-textMuted text-sm max-w-[100px] truncate">{asset.name}</td>
              <td className="text-right font-mono tabular-nums text-terminal-text">
                ${asset.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: asset.price < 1 ? 6 : 2 })}
              </td>
              <td className="text-right">
                <span className={`font-medium tabular-nums ${asset.change_24h_pct >= 0 ? 'text-terminal-green' : 'text-terminal-red'}`}>
                  {asset.change_24h_pct >= 0 ? '+' : ''}{asset.change_24h_pct.toFixed(2)}%
                </span>
              </td>
              <td className="text-right hidden md:table-cell text-terminal-textMuted text-sm font-mono tabular-nums">
                ${(asset.volume_24h / 1e6).toFixed(1)}M
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}



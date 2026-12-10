import { useEffect, useRef, useMemo } from 'react';
import { useData } from '../contexts/DataContext';
import { CandlestickChart } from '../components/charts/CandlestickChart';
import { StatCard } from '../components/ui/StatCard';
import { AssetTable } from '../components/tables/AssetTable';
import { TimeframeSelector } from '../components/ui/TimeframeSelector';

export function MarketOverview() {
  const {
    assets,
    selectedAsset,
    timeframe,
    ohlcvData,
    loading,
    error,
    setSelectedAsset,
    setTimeframe,
    fetchOHLCV,
  } = useData();

  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedAsset) {
      fetchOHLCV(selectedAsset, timeframe);
    }
  }, [selectedAsset, timeframe, fetchOHLCV]);

  const selectedAssetData = useMemo(() => assets.find(a => a.symbol === selectedAsset), [assets, selectedAsset]);

  const stats = useMemo(() => {
    if (!selectedAssetData) return [];
    return [
      {
        label: 'Price',
        value: `$${selectedAssetData.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: selectedAssetData.price < 1 ? 6 : 2 })}`,
        change: selectedAssetData.change_24h_pct,
        changeLabel: '24h Change',
      },
      {
        label: '24h Volume',
        value: `$${(selectedAssetData.volume_24h / 1e9).toFixed(2)}B`,
        change: null,
      },
      {
        label: 'Market Cap',
        value: `$${(selectedAssetData.market_cap / 1e9).toFixed(2)}B`,
        change: null,
      },
      {
        label: '24h High / Low',
        value: `$${selectedAssetData.high_24h.toLocaleString()} / $${selectedAssetData.low_24h.toLocaleString()}`,
        change: null,
      },
    ];
  }, [selectedAssetData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-terminal-text">Market Overview</h1>
          <p className="text-terminal-textMuted text-sm mt-1">Real-time cryptocurrency market data and price charts</p>
        </div>
        <div className="flex items-center gap-3">
          <TimeframeSelector value={timeframe} onChange={setTimeframe} />
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="panel border-terminal-red/50 bg-terminal-red/10 p-4 text-terminal-red text-sm">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="card-grid">
        {stats.map((stat, i) => (
          <StatCard key={i} {...stat} />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Chart Panel */}
        <div className="lg:col-span-2 panel overflow-hidden">
          <div className="panel-header">
            <h2 className="panel-title flex items-center gap-2">
              <span className="font-mono font-semibold">{selectedAsset}</span>
              <span className="text-terminal-textMuted text-sm">/ USDT</span>
            </h2>
            <div className="flex items-center gap-2">
              <span className={`badge ${selectedAssetData?.change_24h_pct && selectedAssetData.change_24h_pct >= 0 ? 'badge-green' : 'badge-red'}`}>
                {selectedAssetData?.change_24h_pct ? `${selectedAssetData.change_24h_pct >= 0 ? '+' : ''}${selectedAssetData.change_24h_pct.toFixed(2)}%` : '—'}
              </span>
            </div>
          </div>
          <div className="p-4" ref={chartRef} style={{ width: '100%', height: 500 }}>
            <CandlestickChart
              data={ohlcvData}
              height={500}
              indicators={undefined}
            />
          </div>
        </div>

        {/* Watchlist / Asset Table */}
        <div className="panel overflow-hidden">
          <div className="panel-header">
            <h2 className="panel-title">Watchlist</h2>
          </div>
          <div className="p-0">
            <AssetTable
              assets={assets}
              selectedAsset={selectedAsset}
              onSelectAsset={setSelectedAsset}
              loading={loading}
            />
          </div>
        </div>
      </div>

      {/* Market Summary */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Market Summary</h2>
        </div>
        <div className="p-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MarketSummaryCard label="Total Market Cap" value={`${(assets.reduce((sum, a) => sum + a.market_cap, 0) / 1e12).toFixed(2)}T`} />
          <MarketSummaryCard label="24h Volume" value={`${(assets.reduce((sum, a) => sum + a.volume_24h, 0) / 1e9).toFixed(2)}B`} />
          <MarketSummaryCard label="Assets Tracked" value={`${assets.length}`} />
          <MarketSummaryCard label="Gainers / Losers" value={`${assets.filter(a => a.change_24h_pct > 0).length} / ${assets.filter(a => a.change_24h_pct < 0).length}`} />
        </div>
      </div>
    </div>
  );
}

function MarketSummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel bg-terminal-bg/50 p-4">
      <p className="text-terminal-textMuted text-xs uppercase tracking-wide">{label}</p>
      <p className="text-xl font-mono font-semibold text-terminal-text mt-1">{value}</p>
    </div>
  );
}




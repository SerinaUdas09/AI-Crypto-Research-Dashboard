import { useState, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { CandlestickChart } from '../components/charts/CandlestickChart';
import { IndicatorPanel } from '../components/charts/IndicatorPanel';
import { TimeframeSelector } from '../components/ui/TimeframeSelector';
import { IndicatorLegend } from '../components/ui/IndicatorLegend';

export function TechnicalAnalysis() {
  const {
    selectedAsset,
    timeframe,
    ohlcvData,
    indicators,
    setTimeframe,
    fetchIndicators,
  } = useData();

  const [showIndicators, setShowIndicators] = useState<Record<string, boolean>>({
    ema: true,
    sma: true,
    bollinger: true,
    rsi: true,
    macd: true,
    atr: true,
  });

  useEffect(() => {
    if (selectedAsset) {
      fetchIndicators(selectedAsset, timeframe);
    }
  }, [selectedAsset, timeframe, fetchIndicators]);

  const hasData = ohlcvData.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-terminal-text">Technical Analysis</h1>
          <p className="text-terminal-textMuted text-sm mt-1">Advanced charting with technical indicators</p>
        </div>
        <div className="flex items-center gap-3">
          <TimeframeSelector value={timeframe} onChange={setTimeframe} />
        </div>
      </div>

      {/* Indicator Toggles */}
      <div className="panel p-4">
        <h3 className="text-sm font-medium text-terminal-textMuted uppercase tracking-wide mb-3">Indicators</h3>
        <div className="flex flex-wrap gap-3">
          {[
            { key: 'ema', label: 'EMA (20)', color: '#3987e5' },
            { key: 'sma', label: 'SMA (50)', color: '#fab219' },
            { key: 'bollinger', label: 'Bollinger Bands', color: '#d95926' },
            { key: 'rsi', label: 'RSI (14)', color: '#1baf7a' },
            { key: 'macd', label: 'MACD', color: '#3987e5' },
            { key: 'atr', label: 'ATR (14)', color: '#fab219' },
          ].map(ind => (
            <label key={ind.key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showIndicators[ind.key]}
                onChange={(e) => setShowIndicators(prev => ({ ...prev, [ind.key]: e.target.checked }))}
                className="w-4 h-4 rounded border-terminal-border bg-terminal-bg text-terminal-accent focus:ring-terminal-accent"
              />
              <span className="text-sm text-terminal-text flex items-center gap-1">
                <span className="w-3 h-3 rounded" style={{ backgroundColor: ind.color }}></span>
                {ind.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Price Chart */}
        <div className="lg:col-span-2 panel overflow-hidden">
          <div className="panel-header">
            <h2 className="panel-title flex items-center gap-2">
              <span className="font-mono font-semibold">{selectedAsset}</span>
              <span className="text-terminal-textMuted text-sm">/ USDT</span>
            </h2>
          </div>
          <div className="p-4" style={{ height: '600px', width: '100%' }}>
            {hasData ? (
              <CandlestickChart
                data={ohlcvData}
                height={600}
                indicators={indicators}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-terminal-textMuted">
                Select an asset from the sidebar to view chart
              </div>
            )}
          </div>
        </div>

        {/* Indicator Panels */}
        <div className="space-y-4">
          {showIndicators.rsi && indicators.rsi && (
            <IndicatorPanel
              title="RSI (14)"
              data={ohlcvData.map((d, i) => ({ time: d.timestamp, value: indicators.rsi![i] })).filter(d => d.value !== undefined)}
              height={150}
              color="#1baf7a"
              yMin={0}
              yMax={100}
              levels={[30, 70]}
            />
          )}
          {showIndicators.macd && indicators.macd && (
            <IndicatorPanel
              title="MACD"
              data={ohlcvData.map((d, i) => ({ time: d.timestamp, value: indicators.macd!.macd[i] })).filter(d => d.value !== undefined)}
              height={150}
              color="#3987e5"
              secondaryData={ohlcvData.map((d, i) => ({ time: d.timestamp, value: indicators.macd!.signal[i] })).filter(d => d.value !== undefined)}
              secondaryColor="#fab219"
              histogramData={ohlcvData.map((d, i) => ({ time: d.timestamp, value: indicators.macd!.histogram[i] })).filter(d => d.value !== undefined)}
            />
          )}
          {showIndicators.atr && indicators.atr && (
            <IndicatorPanel
              title="ATR (14)"
              data={ohlcvData.map((d, i) => ({ time: d.timestamp, value: indicators.atr![i] })).filter(d => d.value !== undefined)}
              height={150}
              color="#fab219"
            />
          )}
        </div>
      </div>

      {/* Indicator Values Table */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Current Indicator Values</h2>
        </div>
        <div className="p-4">
          <IndicatorLegend indicators={indicators} />
        </div>
      </div>
    </div>
  );
}




import { useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { StatCard } from '../components/ui/StatCard';
import { TimeframeSelector } from '../components/ui/TimeframeSelector';
import { RiskChart } from '../components/charts/RiskChart';

export function RiskAnalysis() {
  const {
    selectedAsset,
    timeframe,
    riskMetrics,
    riskLoading,
    setTimeframe,
    fetchRiskMetrics,
  } = useData();

  useEffect(() => {
    if (selectedAsset) {
      fetchRiskMetrics(selectedAsset);
    }
  }, [selectedAsset, fetchRiskMetrics]);

  const stats = riskMetrics ? [
    { label: '24h Volatility', value: `${riskMetrics.volatility_24h.toFixed(2)}%` },
    { label: '7d Volatility', value: `${riskMetrics.volatility_7d.toFixed(2)}%` },
    { label: '30d Volatility', value: `${riskMetrics.volatility_30d.toFixed(2)}%` },
    { label: 'VaR 95%', value: `${riskMetrics.var_95.toFixed(2)}%` },
    { label: 'VaR 99%', value: `${riskMetrics.var_99.toFixed(2)}%` },
    { label: 'Max Drawdown', value: `${riskMetrics.max_drawdown.toFixed(2)}%` },
    { label: 'Current Drawdown', value: `${riskMetrics.current_drawdown.toFixed(2)}%` },
    { label: 'Sharpe Ratio', value: riskMetrics.sharpe_ratio.toFixed(2) },
    { label: 'Sortino Ratio', value: riskMetrics.sortino_ratio.toFixed(2) },
    { label: 'Beta', value: riskMetrics.beta.toFixed(2) },
    { label: 'Correlation BTC', value: riskMetrics.correlation_btc.toFixed(2) },
    { label: 'Concentration Risk', value: `${riskMetrics.concentration_risk.toFixed(2)}%` },
    { label: 'Liquidity Score', value: `${riskMetrics.liquidity_score.toFixed(2)}` },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-terminal-text">Risk Analysis</h1>
          <p className="text-terminal-textMuted text-sm mt-1">Comprehensive risk metrics for the selected asset</p>
        </div>
        <div className="flex items-center gap-3">
          <TimeframeSelector value={timeframe} onChange={setTimeframe} />
        </div>
      </div>

      {/* Loading / No Data */}
      {riskLoading && (
        <div className="panel h-[400px] flex items-center justify-center text-terminal-textMuted">
          Loading risk metrics...
        </div>
      )}

      {riskMetrics && (
        <>
          {/* Metrics Grid */}
          <div className="card-grid">
            {stats.map((stat, i) => (
              <StatCard key={i} {...stat} />
            ))}
          </div>

          {/* Risk Chart */}
          <div className="panel overflow-hidden">
            <div className="panel-header">
              <h2 className="panel-title">Risk Overview Chart</h2>
            </div>
            <div className="p-4" style={{ height: '400px' }}>
              <RiskChart metrics={riskMetrics} />
            </div>
          </div>
        </>
      )}

      {!riskLoading && !riskMetrics && (
        <div className="panel h-[400px] flex items-center justify-center text-terminal-textMuted">
          Select an asset to view its risk metrics.
        </div>
      )}
    </div>
  );
}





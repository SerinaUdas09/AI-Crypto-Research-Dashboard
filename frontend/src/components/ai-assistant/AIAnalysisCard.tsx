import { AIAnalysis } from '../../contexts/DataContext';

interface AIAnalysisCardProps {
  analysis: AIAnalysis;
}

export function AIAnalysisCard({ analysis }: AIAnalysisCardProps) {
  const isBullish = analysis.signal === 'bullish';
  const isBearish = analysis.signal === 'bearish';

  return (
    <div className="space-y-6">
      {/* Main Signal Card */}
      <div className={`panel p-6 border-l-4 ${isBullish ? 'border-l-terminal-green' : isBearish ? 'border-l-terminal-red' : 'border-l-terminal-yellow'}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-mono font-semibold text-terminal-text">{analysis.symbol}</h2>
              <span className={`badge text-sm px-3 py-1 ${isBullish ? 'badge-green' : isBearish ? 'badge-red' : 'badge-yellow'}`}>
                {analysis.signal.toUpperCase()}
              </span>
            </div>
            <p className="text-terminal-textMuted text-sm mt-2">{analysis.summary}</p>
          </div>
          <div className="text-right">
            <p className="text-terminal-textMuted text-xs uppercase tracking-wide">Confidence Score</p>
            <p className="text-3xl font-mono font-semibold text-terminal-text mt-1">{analysis.confidence}%</p>
          </div>
        </div>
      </div>

      {/* Indicator Breakdown & Risk Assessment */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Indicators */}
        <div className="panel p-6">
          <h3 className="text-lg font-medium text-terminal-text mb-4">Indicator Breakdown</h3>
          <div className="space-y-4">
            {Object.entries(analysis.indicators).map(([key, ind]) => (
              <div key={key} className="flex items-center justify-between p-3 bg-terminal-bg/50 rounded-lg">
                <div>
                  <span className="font-medium text-terminal-text uppercase text-sm">{key}</span>
                  <p className="text-xs text-terminal-textMuted mt-0.5">{ind.signal}</p>
                </div>
                <span className="font-mono font-semibold text-terminal-text">
                  {typeof ind.value === 'number' ? ind.value.toFixed(2) : ind.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Risk Assessment & Support/Resistance */}
        <div className="space-y-6">
          {/* Risk Assessment */}
          <div className="panel p-6">
            <h3 className="text-lg font-medium text-terminal-text mb-4">Risk Assessment</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-terminal-textMuted text-sm">Risk Level</span>
                <span className={`badge ${analysis.risk_assessment.risk_level === 'high' ? 'badge-red' : analysis.risk_assessment.risk_level === 'medium' ? 'badge-yellow' : 'badge-green'}`}>
                  {analysis.risk_assessment.risk_level.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-terminal-textMuted text-sm">Trend Strength</span>
                <span className="font-mono text-terminal-text">{(analysis.risk_assessment.trend_strength * 100).toFixed(1)}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-terminal-textMuted text-sm">Volatility (24h)</span>
                <span className="font-mono text-terminal-text">{(analysis.risk_assessment.volatility * 100).toFixed(2)}%</span>
              </div>
            </div>
          </div>

          {/* Support & Resistance */}
          <div className="panel p-6">
            <h3 className="text-lg font-medium text-terminal-text mb-4">Key Levels</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-terminal-green/5 border border-terminal-green/20 rounded-lg">
                <p className="text-xs text-terminal-green font-medium uppercase tracking-wide mb-2">Support Levels</p>
                <div className="space-y-1 font-mono text-sm">
                  {analysis.support_resistance.support.map((lvl, i) => (
                    <div key={i}>${lvl.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  ))}
                </div>
              </div>
              <div className="p-3 bg-terminal-red/5 border border-terminal-red/20 rounded-lg">
                <p className="text-xs text-terminal-red font-medium uppercase tracking-wide mb-2">Resistance Levels</p>
                <div className="space-y-1 font-mono text-sm">
                  {analysis.support_resistance.resistance.map((lvl, i) => (
                    <div key={i}>${lvl.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



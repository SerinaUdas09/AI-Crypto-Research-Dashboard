import { useState, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { AIAnalysisCard } from '../components/ai-assistant/AIAnalysisCard';
import { TimeframeSelector } from '../components/ui/TimeframeSelector';

export function AIAssistant() {
  const {
    selectedAsset,
    timeframe,
    aiAnalysis,
    aiLoading,
    setTimeframe,
    fetchAIAnalysis,
  } = useData();

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (selectedAsset) {
      fetchAIAnalysis(selectedAsset, timeframe);
    }
  }, [selectedAsset, timeframe, fetchAIAnalysis, refreshKey]);

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-terminal-text">AI Research Assistant</h1>
          <p className="text-terminal-textMuted text-sm mt-1">Deterministic rules-based market analysis using technical indicators</p>
        </div>
        <div className="flex items-center gap-3">
          <TimeframeSelector value={timeframe} onChange={setTimeframe} />
          <button
            onClick={handleRefresh}
            disabled={aiLoading}
            className="btn-secondary"
          >
            {aiLoading ? 'Analyzing...' : 'Refresh Analysis'}
          </button>
        </div>
      </div>

      {/* Analysis Content */}
      {aiLoading ? (
        <div className="panel h-[500px] flex items-center justify-center">
          <div className="text-center text-terminal-textMuted">
            <div className="animate-spin rounded-full h-10 w-10 border-3 border-terminal-accent border-t-transparent mx-auto mb-4" />
            <p>Analyzing {selectedAsset} on {timeframe} timeframe...</p>
            <p className="text-sm mt-2">Evaluating RSI, MACD, EMA, Bollinger Bands, and market structure</p>
          </div>
        </div>
      ) : aiAnalysis ? (
        <AIAnalysisCard analysis={aiAnalysis} />
      ) : (
        <div className="panel h-[500px] flex items-center justify-center">
          <div className="text-center text-terminal-textMuted">
            <div className="text-4xl mb-4">🤖</div>
            <p className="text-lg">No analysis available</p>
            <p className="text-sm mt-2">Select an asset from the sidebar to generate AI analysis</p>
          </div>
        </div>
      )}
    </div>
  );
}




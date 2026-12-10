import { useState, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { BacktestForm } from '../components/backtesting/BacktestForm';
import { BacktestResultsTable } from '../components/backtesting/BacktestResultsTable';
import { BacktestDetail } from '../components/backtesting/BacktestDetail';
import { BacktestResult } from '../contexts/DataContext';

export function Backtesting() {
  const {
    backtestResults,
    backtestLoading,
    runBacktest,
    fetchBacktestResults,
  } = useData();

  const [selectedResult, setSelectedResult] = useState<BacktestResult | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchBacktestResults();
  }, [fetchBacktestResults]);

  const handleRunBacktest = async (params: {
    strategy: string;
    symbol: string;
    timeframe: string;
    start_date: string;
    end_date: string;
    initial_capital: number;
    params: Record<string, any>;
  }) => {
    await runBacktest(params);
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-terminal-text">Backtesting Engine</h1>
          <p className="text-terminal-textMuted text-sm mt-1">Test strategies with realistic fees, slippage, and no look-ahead bias</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          + New Backtest
        </button>
      </div>

      {/* Backtest Form Modal */}
      {showForm && (
        <BacktestForm
          onClose={() => setShowForm(false)}
          onSubmit={handleRunBacktest}
          loading={backtestLoading}
        />
      )}

      {/* Results Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Results List */}
        <div className="lg:col-span-1 panel overflow-hidden">
          <div className="panel-header">
            <h2 className="panel-title">Backtest Results</h2>
          </div>
          <div className="p-0">
            <BacktestResultsTable
              results={backtestResults}
              selectedId={selectedResult?.id}
              onSelect={setSelectedResult}
              loading={backtestLoading}
            />
          </div>
        </div>

        {/* Detail View */}
        <div className="lg:col-span-2">
          {selectedResult ? (
            <BacktestDetail result={selectedResult} />
          ) : (
            <div className="panel h-[600px] flex items-center justify-center">
              <div className="text-center text-terminal-textMuted">
                <div className="text-4xl mb-4">📊</div>
                <p className="text-lg">Select a backtest result to view details</p>
                <p className="text-sm mt-2">Or create a new backtest using the button above</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}




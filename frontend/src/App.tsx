import { Routes, Route } from 'react-router-dom';
import { DashboardLayout } from './components/Layout/DashboardLayout';
import { MarketOverview } from './pages/MarketOverview';
import { TechnicalAnalysis } from './pages/TechnicalAnalysis';
import { Backtesting } from './pages/Backtesting';
import { PaperTrading } from './pages/PaperTrading';
import { AIAssistant } from './pages/AIAssistant';
import { RiskAnalysis } from './pages/RiskAnalysis';
import { Settings } from './pages/Settings';
import { ErrorBoundary } from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary fallback={<div className="min-h-screen bg-terminal-bg text-terminal-text p-8 flex flex-col items-center justify-center">
      <div className="text-terminal-textMuted text-2xl mb-4">Dashboard Error Recovery</div>
      <p className="text-terminal-textMuted mb-6">An unexpected error occurred. The dashboard will attempt to recover.</p>
      <button onClick={() => window.location.reload()} className="btn-primary">Refresh Dashboard</button>
    </div>}>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<MarketOverview />} />
          <Route path="technical" element={<TechnicalAnalysis />} />
          <Route path="backtesting" element={<Backtesting />} />
          <Route path="paper-trading" element={<PaperTrading />} />
          <Route path="ai-assistant" element={<AIAssistant />} />
          <Route path="risk" element={<RiskAnalysis />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}

export default App;
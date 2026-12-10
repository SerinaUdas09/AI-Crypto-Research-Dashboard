import { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';

export function Settings() {
  const { theme, toggleTheme } = useTheme();
  const [dataProvider, setDataProvider] = useState('auto');
  const [cacheTtl, setCacheTtl] = useState('60');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-terminal-text">Settings</h1>
        <p className="text-terminal-textMuted text-sm mt-1">Configure dashboard application preferences</p>
      </div>

      <div className="panel p-6 space-y-6">
        <h2 className="text-lg font-medium text-terminal-text border-b border-terminal-border pb-2">Appearance</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-terminal-text">Theme Mode</p>
            <p className="text-terminal-textMuted text-sm">Switch between dark terminal and light display interface</p>
          </div>
          <button
            onClick={toggleTheme}
            className="btn-secondary px-4 py-2"
          >
            {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
        </div>
      </div>

      <div className="panel p-6 space-y-6">
        <h2 className="text-lg font-medium text-terminal-text border-b border-terminal-border pb-2">Market Data Source</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Primary API Provider</label>
            <select
              value={dataProvider}
              onChange={(e) => setDataProvider(e.target.value)}
              className="select max-w-md"
            >
              <option value="auto">Auto (CoinGecko -&gt; Binance -&gt; Demo Fallback)</option>
              <option value="coingecko">CoinGecko Public API</option>
              <option value="binance">Binance Public API</option>
              <option value="demo">Demo Data Mode (Offline/Mock)</option>
            </select>
          </div>
          <div>
            <label className="label">Cache TTL (Seconds)</label>
            <input
              type="number"
              value={cacheTtl}
              onChange={(e) => setCacheTtl(e.target.value)}
              className="input max-w-md"
            />
          </div>
        </div>
      </div>

      <div className="panel p-6 space-y-6">
        <h2 className="text-lg font-medium text-terminal-text border-b border-terminal-border pb-2">Security Constraints</h2>
        <div className="space-y-2 text-sm text-terminal-textMuted">
          <p>• Localhost-only binding (127.0.0.1)</p>
          <p>• Simulated execution only; no live trading credentials required or stored.</p>
          <p>• Zero reliance on paid third-party API services.</p>
        </div>
      </div>
    </div>
  );
}





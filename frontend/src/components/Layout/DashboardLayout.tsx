import { useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useData } from '../../contexts/DataContext';

const navItems = [
  { path: '/', label: 'Market Overview', icon: '📊' },
  { path: '/technical', label: 'Technical Analysis', icon: '📈' },
  { path: '/backtesting', label: 'Backtesting', icon: '🔬' },
  { path: '/paper-trading', label: 'Paper Trading', icon: '📝' },
  { path: '/ai-assistant', label: 'AI Assistant', icon: '🤖' },
  { path: '/risk', label: 'Risk Analysis', icon: '⚠️' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
];

export function DashboardLayout() {
  const { theme, toggleTheme } = useTheme();
  const { assets, selectedAsset, setSelectedAsset, loading: assetsLoading } = useData();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [assetSearch, setAssetSearch] = useState('');

  const filteredAssets = assets.filter(a =>
    a.symbol.toLowerCase().includes(assetSearch.toLowerCase()) ||
    a.name.toLowerCase().includes(assetSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-terminal-bg text-terminal-text flex">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-terminal-panel border-r border-terminal-border transform transition-transform duration-300 flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        aria-label="Main navigation"
      >
        {/* Logo/Brand */}
        <div className="p-4 border-b border-terminal-border flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-terminal-accent to-terminal-green flex items-center justify-center">
            <span className="text-white font-bold text-sm">₿</span>
          </div>
          <span className="font-semibold text-lg text-terminal-text">Crypto Research</span>
        </div>

        {/* Asset Selector */}
        <div className="p-4 border-b border-terminal-border">
          <label htmlFor="asset-select" className="label">Trading Pair</label>
          <div className="relative">
            <input
              id="asset-select"
              type="text"
              value={assetSearch}
              onChange={(e) => setAssetSearch(e.target.value)}
              placeholder="Search assets..."
              className="input pr-10"
              aria-label="Search trading pairs"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-terminal-textMuted">🔍</div>
          </div>
          {!assetsLoading && (
            <div className="mt-2 max-h-40 overflow-y-auto">
              {filteredAssets.map(asset => (
                <button
                  key={asset.symbol}
                  onClick={() => {
                    setSelectedAsset(asset.symbol);
                    setAssetSearch('');
                  }}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center justify-between gap-2 ${
                    selectedAsset === asset.symbol
                      ? 'bg-terminal-accent/20 text-terminal-accent'
                      : 'hover:bg-terminal-border text-terminal-text'
                  }`}
                >
                  <span className="font-mono font-medium">{asset.symbol}</span>
                  <span className="text-terminal-textMuted text-xs">{asset.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1" aria-label="Main menu">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${isActive
                  ? 'bg-terminal-accent/20 text-terminal-accent'
                  : 'text-terminal-textMuted hover:bg-terminal-border hover:text-terminal-text'
                }
              `}
              aria-current={location.pathname === item.path ? 'page' : undefined}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Theme Toggle & Status */}
        <div className="p-4 border-t border-terminal-border space-y-3">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-terminal-textMuted hover:bg-terminal-border hover:text-terminal-text transition-colors"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          <div className="text-xs text-terminal-textMuted space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-terminal-green" aria-hidden="true"></span>
              <span>API Connected</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-terminal-yellow" aria-hidden="true"></span>
              <span>Demo Data Mode</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-0 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-terminal-panel/95 backdrop-blur-sm border-b border-terminal-border lg:hidden">
          <div className="flex items-center justify-between h-16 px-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg hover:bg-terminal-border transition-colors"
              aria-label="Open menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="font-semibold text-terminal-text">Crypto Research Dashboard</h1>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-terminal-border transition-colors"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}




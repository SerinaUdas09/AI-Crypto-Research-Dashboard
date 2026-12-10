# Crypto Research Dashboard - Architecture

## Overview
Professional AI Cryptocurrency Research Dashboard with backend API and React frontend.

## Backend Structure
```
backend/
app/
├── core/
│   ├── config.py          # Pydantic Settings
│   └── database.py        # SQLAlchemy engine/session
├── models/
│   ├── market_data.py     # Asset, OHLCVData, PriceTick
│   ├── paper_trading.py   # PaperAccount, PaperPosition, PaperOrder
│   └── backtesting.py     # BacktestRun, BacktestTrade, BacktestResult
├── services/
│   ├── market_data.py     # Multi-API with caching & demo fallback
│   ├── technical_indicators.py  # RSI, MACD, EMA, SMA, Bollinger, ATR
│   ├── backtesting.py     # Three strategies, realistic execution
│   ├── paper_trading.py   # Order simulation, P&L tracking
│   ├── ai_assistant.py    # Rules-based market analysis
│   └── risk_analysis.py   # Volatility, VaR, drawdown metrics
├── api/
│   ├── market_data.py     # Market data endpoints
│   ├── technical_analysis.py  # Indicator endpoints
│   ├── backtesting.py     # Backtest endpoints
│   ├── paper_trading.py   # Paper trading endpoints
│   ├── ai_assistant.py    # AI analysis endpoints
│   └── risk.py            # Risk metrics endpoints
└── main.py                # FastAPI app entry point
```

## Frontend Structure
```
frontend/
src/
├── components/
│   ├── charts/            # Candlestick, EquityCurve, RiskChart, IndicatorPanel
│   ├── tables/            # AssetTable
│   ├── ui/                # StatCard, TimeframeSelector, IndicatorLegend
│   ├── layout/            # DashboardLayout
│   ├── backtesting/       # BacktestForm, ResultsTable, Detail
│   ├── paper-trading/     # AccountCard, PositionsTable, OrdersTable, OrderForm
│   ├── ai-assistant/      # AIAnalysisCard
│   └── risk/              # Risk metrics components
├── pages/
│   ├── MarketOverview.tsx
│   ├── TechnicalAnalysis.tsx
│   ├── Backtesting.tsx
│   ├── PaperTrading.tsx
│   ├── AIAssistant.tsx
│   ├── RiskAnalysis.tsx
│   └── Settings.tsx
├── contexts/
│   ├── ThemeContext.tsx   # Light/dark theme management
│   └── DataContext.tsx    # Global state, API calls, data fetching
└── App.tsx                # Main app with routing
```

## Data Flow
1. Frontend → DataContext → API calls to FastAPI backend
2. Backend services fetch from CoinGecko/Binance APIs with demo fallback
3. Technical indicators computed in Python with mathematical validation
4. Backtesting engine runs event-driven simulation with walk-forward analysis
5. Paper trading simulates orders with 0.1% fees and 0.05% slippage
6. AI assistant uses deterministic rules-based analysis (no LLM)

## Security Constraints Met
✓ Localhost-only binding
✓ No real exchange credentials
✓ No live trading execution
✓ No paid API dependencies
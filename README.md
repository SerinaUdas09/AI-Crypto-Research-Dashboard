# AI Crypto Research Dashboard

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Professional AI-powered cryptocurrency research platform with real-time market data, interactive trading charts, technical analysis, backtesting, paper trading, and AI market insights.

## Features

### Market Data & Charting
- **Real-time data** from CoinGecko and Binance public APIs with automatic demo fallback
- **Interactive candlestick charts** using lightweight-charts (TradingView's charting library)
- **Multiple timeframes**: 1m, 5m, 15m, 1h, 4h, 1d, 1w
- **10+ major cryptocurrencies** tracked (BTC, ETH, SOL, ADA, DOT, AVAX, MATIC, LINK, UNI, ATOM)

### Technical Analysis
- **6 built-in indicators**: SMA, EMA, RSI, MACD, Bollinger Bands, ATR
- **Indicator overlays** on main price chart with toggle controls
- **Individual indicator panels** (RSI, MACD, ATR) with level markers
- **Trend analysis** with composite scoring from multiple signals
- **Educational explanations** for each indicator with formulas and limitations

### AI Research Assistant
- **Deterministic rules-based analysis** (no LLM, no hallucination)
- **Signal generation** from technical indicators (bullish/bearish/neutral)
- **Risk factor identification** (volatility, overbought/oversold, BB squeeze)
- **Scenario modeling** (bullish/bearish/sideways) with probability estimates
- **Support/resistance levels** with pivot points and ATR-based stops
- **Clear methodology disclosure** and data source attribution

### Backtesting Engine
- **3 strategies**: SMA Crossover, RSI Mean Reversion, MACD Crossover
- **Realistic simulation**: 0.1% trading fees, 0.05% slippage, no look-ahead bias
- **Walk-forward analysis** with comprehensive metrics:
  - Total return, Sharpe ratio, max drawdown
  - Win rate, profit factor, avg win/loss
- **CSV/JSON export** for results

### Paper Trading
- **Virtual $10,000** starting balance
- **Market, limit, and stop orders** with realistic execution
- **Position tracking** with unrealized/realized P&L
- **Order history** with fill prices, fees, and slippage
- **Portfolio risk analysis** (concentration, drawdown, VaR)
- **Account state export** (CSV/JSON)

### Risk Analysis
- **Volatility metrics**: ATR, historical volatility (annualized), Bollinger Band width
- **Value at Risk** (95%, 99%) with historical simulation
- **Drawdown tracking** (max and current)
- **Risk-adjusted returns**: Sharpe and Sortino ratios
- **Correlation matrix** for portfolio diversification
- **Beta and BTC correlation** for systematic risk

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript, Vite 5, Tailwind CSS 3.4 |
| **Charts** | lightweight-charts 4.2 (TradingView) |
| **State** | Zustand (via React Context) |
| **Backend** | FastAPI 0.115, Python 3.11+ |
| **Database** | SQLAlchemy 2.0, SQLite (local) |
| **Market Data** | CoinGecko API, Binance Public API |
| **Technical Analysis** | Pure Python + TA-Lib (optional validation) |
| **Testing** | Playwright (E2E), pytest (unit) |

## Architecture

```
Crypto_Research_Dashboard/
├── backend/
│   ├── app/
│   │   ├── api/           # REST endpoints (6 routers)
│   │   ├── core/          # Config, database
│   │   ├── models/        # SQLAlchemy models
│   │   └── services/      # Business logic
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── contexts/      # React Context (Data, Theme)
│   │   ├── pages/         # 7 main pages
│   │   └── main.tsx       # Entry point
│   ├── package.json
│   └── vite.config.ts
├── ARCHITECTURE.md
└── README.md
```

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- Git

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # Optional: add API keys for higher rate limits
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Access
- **Frontend**: http://localhost:3000
- **API Docs**: http://localhost:8000/api/docs
- **API Root**: http://localhost:8000/

## API Endpoints

| Category | Endpoints |
|----------|-----------|
| **Market Data** | `GET /api/market-data/assets`, `GET /api/market-data/prices`, `GET /api/market-data/ohlcv/{symbol}` |
| **Technical Analysis** | `POST /api/technical/indicators/{indicator}`, `GET /api/technical/indicators/{symbol}`, `POST /api/technical/trend` |
| **Backtesting** | `POST /api/backtesting/run`, `GET /api/backtesting/results` |
| **Paper Trading** | `POST /api/paper-trading/accounts`, `POST /api/paper-trading/orders`, `GET /api/paper-trading/accounts/{id}/positions` |
| **AI Assistant** | `GET /api/ai-assistant/analysis/{symbol}`, `POST /api/ai-assistant/compare` |
| **Risk** | `GET /api/risk/metrics/{symbol}`, `GET /api/risk/volatility/{symbol}`, `GET /api/risk/correlation` |

## Security & Constraints

- ✅ **Localhost-only binding** (127.0.0.1)
- ✅ **No real exchange credentials** required
- ✅ **No live trading execution** - simulation only
- ✅ **No paid API dependencies** - uses free tiers
- ✅ **Demo data fallback** when APIs unavailable
- ✅ **Clear data source labeling** (live vs simulated)

## Screenshots

### Market Overview
*Real-time price data with interactive candlestick charts and watchlist*

### Technical Analysis
*Advanced charting with 6 technical indicators, toggle controls, and individual panels*

### AI Research Assistant
*Deterministic rules-based analysis with signals, risk factors, scenarios, and key levels*

### Paper Trading
*Virtual trading with order management, position tracking, and P&L*

### Risk Analysis
*Comprehensive risk metrics: volatility, VaR, drawdown, Sharpe, correlation matrix*

## Limitations

- **Not a trading bot** - no automated execution
- **No WebSocket streaming** - uses REST polling (configured 60s cache)
- **No fundamental data** - technical analysis only
- **No news/sentiment** - price/volume based only
- **SQLite local database** - not for production scale
- **Demo mode** activates when API rate limits exceeded

## License

MIT License - see [LICENSE](LICENSE) for details.

## Disclaimer

This software is for **educational and research purposes only**. It does not constitute financial advice. Past performance does not guarantee future results. Cryptocurrency trading involves substantial risk of loss. Always do your own research and consult qualified professionals before making investment decisions.

---

**Built for the Upwork Crypto Trading Platform Developer application**  
[GitHub Repository](https://github.com/SerinaUdas09/AI-Crypto-Research-Dashboard)
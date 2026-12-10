"""FastAPI application entry point for Crypto Research Dashboard."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.database import engine, Base

# Import all API routes to register them
from app.api import market_data
from app.api import technical_analysis
from app.api import backtesting
from app.api import paper_trading
from app.api import ai_assistant
from app.api import risk

# Create database tables on startup
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables
    Base.metadata.create_all(bind=engine)
    yield

# Create FastAPI app
app = FastAPI(
    title="Crypto Research Dashboard API",
    description="""
    Professional AI Cryptocurrency Research Dashboard with:
    - Market data integration (CoinGecko/Binance APIs with demo fallback)
    - Technical analysis indicators (RSI, MACD, EMA, SMA, Bollinger Bands, ATR)
    - Backtesting engine (SMA crossover, RSI mean-reversion, MACD crossover)
    - Paper trading (virtual $10K balance, simulated orders)
    - AI research assistant (deterministic rules-based analysis)
    - Risk analysis (volatility, drawdown, position sizing)
    - Reports export (CSV/JSON)
    """,
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

# Set up CORS - allow localhost for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:8000", "http://127.0.0.1:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all API routes
app.include_router(market_data.router, prefix="/api", tags=["Market Data"])
app.include_router(technical_analysis.router, prefix="/api", tags=["Technical Analysis"])
app.include_router(backtesting.router, prefix="/api", tags=["Backtesting"])
app.include_router(paper_trading.router, prefix="/api", tags=["Paper Trading"])
app.include_router(ai_assistant.router, prefix="/api", tags=["AI Assistant"])
app.include_router(risk.router, prefix="/api", tags=["Risk"])


@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "message": "Crypto Research Dashboard API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/api/docs",
        "endpoints": {
            "market_data": "/api/market_data",
            "technical_analysis": "/api/technical_analysis",
            "backtesting": "/api/backtesting",
            "paper_trading": "/api/paper_trading",
            "ai_assistant": "/api/ai_assistant",
            "risk": "/api/risk",
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Development endpoint to verify all routes are registered
@app.get("/api/routes")
async def list_routes():
    """List all registered API routes."""
    routes = []
    for route in app.routes:
        if hasattr(route, 'methods') and hasattr(route, 'path'):
            routes.append({
                "path": route.path,
                "methods": list(route.methods) if hasattr(route, 'methods') else ["GET"],
            })
    return {"routes": routes}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host=settings.api_host,
        port=settings.api_port,
        reload=settings.debug
    )
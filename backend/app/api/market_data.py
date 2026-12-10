"""Market data API routes."""
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.market_data import MarketDataService
from app.models.market_data import Asset, OHLCVData, PriceTick

router = APIRouter(prefix="/market-data", tags=["Market Data"])


class PriceResponse(BaseModel):
    symbol: str
    price: float
    volume_24h: Optional[float] = None
    change_24h: Optional[float] = None
    change_24h_pct: Optional[float] = None
    high_24h: Optional[float] = None
    low_24h: Optional[float] = None
    source: str
    timestamp: str
    is_demo: bool


class OHLCVResponse(BaseModel):
    timestamp: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float
    source: str
    is_demo: bool


class AssetResponse(BaseModel):
    id: int
    symbol: str
    name: str
    coingecko_id: Optional[str] = None
    binance_symbol: Optional[str] = None
    is_active: bool


@router.get("/assets", response_model=List[AssetResponse])
async def get_assets(db: Session = Depends(get_db)):
    """Get all supported assets."""
    service = MarketDataService(db)
    assets = service.get_all_assets()
    return [
        AssetResponse(
            id=a.id,
            symbol=a.symbol,
            name=a.name,
            coingecko_id=a.coingecko_id,
            binance_symbol=a.binance_symbol,
            is_active=a.is_active,
        )
        for a in assets
    ]


@router.get("/prices", response_model=dict)
async def get_prices(
    symbols: Optional[str] = Query(None, description="Comma-separated symbols (e.g., BTC,ETH,SOL)"),
    db: Session = Depends(get_db),
):
    """Get current prices for symbols."""
    service = MarketDataService(db)
    symbol_list = symbols.split(",") if symbols else None
    result = await service.fetch_current_prices(symbol_list)
    return result


@router.get("/prices/{symbol}", response_model=PriceResponse)
async def get_price(symbol: str, db: Session = Depends(get_db)):
    """Get current price for a single symbol."""
    service = MarketDataService(db)
    result = await service.fetch_current_prices([symbol.upper()])
    if "data" in result and symbol.upper() in result["data"]:
        data = result["data"][symbol.upper()]
        return PriceResponse(
            symbol=symbol.upper(),
            source=result.get("source", "unknown"),
            timestamp=result.get("timestamp", datetime.utcnow().isoformat()),
            is_demo=result.get("is_demo", False),
            **data,
        )
    raise HTTPException(status_code=404, detail=f"Price data not found for {symbol}")


@router.get("/ohlcv/{symbol}", response_model=List[OHLCVResponse])
async def get_ohlcv(
    symbol: str,
    timeframe: str = Query("1h", description="Timeframe: 1m,5m,15m,1h,4h,1d,1w"),
    limit: int = Query(500, ge=1, le=2000),
    start: Optional[datetime] = None,
    end: Optional[datetime] = None,
    db: Session = Depends(get_db),
):
    """Get OHLCV candlestick data."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(
        symbol.upper(), timeframe, limit, start, end
    )
    return [
        OHLCVResponse(
            timestamp=c["timestamp"],
            open=c["open"],
            high=c["high"],
            low=c["low"],
            close=c["close"],
            volume=c["volume"],
            source=c.get("source", "unknown"),
            is_demo=c.get("is_demo", False),
        )
        for c in candles
    ]


@router.post("/refresh")
async def refresh_data(db: Session = Depends(get_db)):
    """Refresh all market data from APIs."""
    service = MarketDataService(db)
    result = await service.refresh_all_data()
    return result


@router.get("/stored/ohlcv/{symbol}")
async def get_stored_ohlcv(
    symbol: str,
    timeframe: str = "1h",
    limit: int = 500,
    db: Session = Depends(get_db),
):
    """Get stored OHLCV data from database."""
    service = MarketDataService(db)
    candles = service.get_stored_ohlcv(symbol.upper(), timeframe, limit)
    return [
        OHLCVResponse(
            timestamp=c.timestamp,
            open=float(c.open),
            high=float(c.high),
            low=float(c.low),
            close=float(c.close),
            volume=float(c.volume),
            source=c.source,
            is_demo=c.is_demo,
        )
        for c in candles
    ]
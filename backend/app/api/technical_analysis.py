"""Technical analysis API routes."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
import numpy as np

from app.core.database import get_db
from app.services.technical_indicators import TechnicalIndicatorsService
from app.services.market_data import MarketDataService

router = APIRouter(prefix="/technical", tags=["Technical Analysis"])


class IndicatorRequest(BaseModel):
    symbol: str
    timeframe: str = "1h"
    limit: int = 200


class IndicatorResponse(BaseModel):
    name: str
    values: List[Optional[float]]
    parameters: dict
    description: str
    formula: str
    limitations: List[str]
    validation_passed: bool
    validation_details: str


class TrendAnalysisResponse(BaseModel):
    trend: str
    trend_score: float
    signals: List[str]
    current_price: float
    indicators: dict
    disclaimer: str


@router.post("/indicators/sma", response_model=IndicatorResponse)
async def get_sma(request: IndicatorRequest, db=Depends(get_db)):
    """Get SMA indicator values."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(request.symbol, request.timeframe, request.limit)
    if not candles:
        raise HTTPException(status_code=404, detail="No data available")

    close = np.array([c["close"] for c in candles])
    indicators = TechnicalIndicatorsService()
    result = indicators.sma(close, 20)

    return IndicatorResponse(
        name=result.name,
        values=[float(v) if not np.isnan(v) else None for v in result.values],
        parameters=result.parameters,
        description=result.description,
        formula=result.formula,
        limitations=result.limitations,
        validation_passed=result.validation_passed,
        validation_details=result.validation_details,
    )


@router.post("/indicators/ema", response_model=IndicatorResponse)
async def get_ema(request: IndicatorRequest, db=Depends(get_db)):
    """Get EMA indicator values."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(request.symbol, request.timeframe, request.limit)
    if not candles:
        raise HTTPException(status_code=404, detail="No data available")

    close = np.array([c["close"] for c in candles])
    indicators = TechnicalIndicatorsService()
    result = indicators.ema(close, 20)

    return IndicatorResponse(
        name=result.name,
        values=[float(v) if not np.isnan(v) else None for v in result.values],
        parameters=result.parameters,
        description=result.description,
        formula=result.formula,
        limitations=result.limitations,
        validation_passed=result.validation_passed,
        validation_details=result.validation_details,
    )


@router.post("/indicators/rsi", response_model=IndicatorResponse)
async def get_rsi(request: IndicatorRequest, db=Depends(get_db)):
    """Get RSI indicator values."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(request.symbol, request.timeframe, request.limit)
    if not candles:
        raise HTTPException(status_code=404, detail="No data available")

    close = np.array([c["close"] for c in candles])
    indicators = TechnicalIndicatorsService()
    result = indicators.rsi(close, 14)

    return IndicatorResponse(
        name=result.name,
        values=[float(v) if not np.isnan(v) else None for v in result.values],
        parameters=result.parameters,
        description=result.description,
        formula=result.formula,
        limitations=result.limitations,
        validation_passed=result.validation_passed,
        validation_details=result.validation_details,
    )


@router.post("/indicators/macd", response_model=IndicatorResponse)
async def get_macd(request: IndicatorRequest, db=Depends(get_db)):
    """Get MACD indicator values."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(request.symbol, request.timeframe, request.limit)
    if not candles:
        raise HTTPException(status_code=404, detail="No data available")

    close = np.array([c["close"] for c in candles])
    indicators = TechnicalIndicatorsService()
    result = indicators.macd(close)

    # For MACD, return the histogram as main values
    return IndicatorResponse(
        name=result.name,
        values=[float(v) if not np.isnan(v) else None for v in result.values["histogram"]],
        parameters=result.parameters,
        description=result.description,
        formula=result.formula,
        limitations=result.limitations,
        validation_passed=result.validation_passed,
        validation_details=result.validation_details,
    )


@router.post("/indicators/bollinger", response_model=IndicatorResponse)
async def get_bollinger(request: IndicatorRequest, db=Depends(get_db)):
    """Get Bollinger Bands indicator values."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(request.symbol, request.timeframe, request.limit)
    if not candles:
        raise HTTPException(status_code=404, detail="No data available")

    close = np.array([c["close"] for c in candles])
    indicators = TechnicalIndicatorsService()
    result = indicators.bollinger_bands(close)

    return IndicatorResponse(
        name=result.name,
        values=[float(v) if not np.isnan(v) else None for v in result.values["pct_b"]],
        parameters=result.parameters,
        description=result.description,
        formula=result.formula,
        limitations=result.limitations,
        validation_passed=result.validation_passed,
        validation_details=result.validation_details,
    )


@router.post("/indicators/atr", response_model=IndicatorResponse)
async def get_atr(request: IndicatorRequest, db=Depends(get_db)):
    """Get ATR indicator values."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(request.symbol, request.timeframe, request.limit)
    if not candles:
        raise HTTPException(status_code=404, detail="No data available")

    high = np.array([c["high"] for c in candles])
    low = np.array([c["low"] for c in candles])
    close = np.array([c["close"] for c in candles])
    indicators = TechnicalIndicatorsService()
    result = indicators.atr(high, low, close)

    return IndicatorResponse(
        name=result.name,
        values=[float(v) if not np.isnan(v) else None for v in result.values],
        parameters=result.parameters,
        description=result.description,
        formula=result.formula,
        limitations=result.limitations,
        validation_passed=result.validation_passed,
        validation_details=result.validation_details,
    )


@router.post("/trend", response_model=TrendAnalysisResponse)
async def get_trend_analysis(request: IndicatorRequest, db=Depends(get_db)):
    """Get comprehensive trend analysis."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(request.symbol, request.timeframe, request.limit)
    if not candles:
        raise HTTPException(status_code=404, detail="No data available")

    close = np.array([c["close"] for c in candles])
    high = np.array([c["high"] for c in candles])
    low = np.array([c["low"] for c in candles])

    indicators = TechnicalIndicatorsService()
    trend = indicators.analyze_trend(close, high, low)

    return TrendAnalysisResponse(**trend)


@router.get("/indicators/explanations")
async def get_indicator_explanations():
    """Get educational explanations for all indicators."""
    indicators = TechnicalIndicatorsService()
    return indicators.get_indicator_explanations()


@router.post("/validate")
async def validate_indicators():
    """Run validation tests for all indicators."""
    indicators = TechnicalIndicatorsService()
    return indicators.validate_all_indicators()


@router.get("/indicators/{symbol}")
async def get_all_indicators(
    symbol: str,
    timeframe: str = "1h",
    limit: int = 200,
    db=Depends(get_db),
):
    """Get all technical indicators for a symbol."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(symbol.upper(), timeframe, limit)
    if not candles:
        raise HTTPException(status_code=404, detail="No data available")

    close = np.array([c["close"] for c in candles])
    high = np.array([c["high"] for c in candles])
    low = np.array([c["low"] for c in candles])
    volume = np.array([c["volume"] for c in candles])

    indicators = TechnicalIndicatorsService()

    # Calculate all indicators
    sma_20 = indicators.sma(close, 20)
    sma_50 = indicators.sma(close, 50)
    ema_20 = indicators.ema(close, 20)
    rsi_14 = indicators.rsi(close, 14)
    macd = indicators.macd(close)
    bb = indicators.bollinger_bands(close)
    atr = indicators.atr(high, low, close)

    # Format response to match frontend expectations
    return {
        "ema": [float(v) if not np.isnan(v) else None for v in ema_20.values],
        "sma": [float(v) if not np.isnan(v) else None for v in sma_50.values],  # Using SMA 50 as main SMA
        "bollinger": {
            "upper": [float(v) if not np.isnan(v) else None for v in bb.values["upper"]],
            "middle": [float(v) if not np.isnan(v) else None for v in bb.values["middle"]],
            "lower": [float(v) if not np.isnan(v) else None for v in bb.values["lower"]],
        },
        "rsi": [float(v) if not np.isnan(v) else None for v in rsi_14.values],
        "macd": {
            "macd": [float(v) if not np.isnan(v) else None for v in macd.values["macd"]],
            "signal": [float(v) if not np.isnan(v) else None for v in macd.values["signal"]],
            "histogram": [float(v) if not np.isnan(v) else None for v in macd.values["histogram"]],
        },
        "atr": [float(v) if not np.isnan(v) else None for v in atr.values],
    }
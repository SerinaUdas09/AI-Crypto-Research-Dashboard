"""Risk analysis API routes."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
import numpy as np

from app.core.database import get_db
from app.services.market_data import MarketDataService
from app.services.technical_indicators import TechnicalIndicatorsService
from app.models.paper_trading import PaperAccount, PaperPosition
from app.models.market_data import Asset

router = APIRouter(prefix="/risk", tags=["Risk Analysis"])


class PositionSizeRequest(BaseModel):
    account_balance: float
    risk_per_trade_pct: float = 2.0  # Percentage of account to risk per trade
    entry_price: float
    stop_loss_price: float


class PositionSizeResponse(BaseModel):
    position_size: float
    risk_amount: float
    risk_reward_ratio: Optional[float] = None
    shares: float
    warnings: List[str]


class PortfolioRiskRequest(BaseModel):
    account_id: int


class PortfolioRiskResponse(BaseModel):
    total_equity: float
    cash_balance: float
    positions_value: float
    position_count: int
    concentration_risk: List[dict]
    drawdown_risk: dict
    var_95: Optional[float] = None  # Value at Risk 95%
    warnings: List[str]


class VolatilityMetricsResponse(BaseModel):
    symbol: str
    timeframe: str
    atr: float
    atr_pct: float
    historical_volatility: float  # Annualized
    bb_width: float
    warnings: List[str]


class RiskMetricsResponse(BaseModel):
    symbol: str
    volatility_24h: float
    volatility_7d: float
    volatility_30d: float
    var_95: float
    var_99: float
    max_drawdown: float
    current_drawdown: float
    sharpe_ratio: float
    sortino_ratio: float
    beta: float
    correlation_btc: float
    concentration_risk: float
    liquidity_score: float


@router.post("/position-size", response_model=PositionSizeResponse)
async def calculate_position_size(request: PositionSizeRequest):
    """Calculate position size based on risk parameters."""
    warnings_list = []

    if request.entry_price <= 0:
        raise HTTPException(status_code=400, detail="Entry price must be positive")

    if request.stop_loss_price <= 0:
        raise HTTPException(status_code=400, detail="Stop loss price must be positive")

    if request.entry_price == request.stop_loss_price:
        raise HTTPException(status_code=400, detail="Entry price cannot equal stop loss price")

    risk_per_share = abs(request.entry_price - request.stop_loss_price)
    risk_amount = request.account_balance * (request.risk_per_trade_pct / 100)

    if risk_per_share == 0:
        raise HTTPException(status_code=400, detail="Risk per share is zero")

    shares = risk_amount / risk_per_share
    position_size = shares * request.entry_price

    # Risk/reward if take profit provided (optional)
    risk_reward = None

    # Warnings
    if position_size > request.account_balance * 0.5:
        warnings_list.append("Position size exceeds 50% of account - high concentration risk")

    if request.risk_per_trade_pct > 5:
        warnings_list.append("Risk per trade exceeds 5% - consider reducing")

    if position_size > request.account_balance:
        warnings_list.append("Position size exceeds account balance - not executable")

    return PositionSizeResponse(
        position_size=round(position_size, 2),
        risk_amount=round(risk_amount, 2),
        risk_reward_ratio=risk_reward,
        shares=round(shares, 8),
        warnings=warnings_list,
    )


@router.post("/portfolio", response_model=PortfolioRiskResponse)
async def analyze_portfolio_risk(request: PortfolioRiskRequest, db: Session = Depends(get_db)):
    """Analyze portfolio risk for a paper trading account."""
    account = db.query(PaperAccount).filter(PaperAccount.id == request.account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    positions = db.query(PaperPosition).filter(
        PaperPosition.account_id == request.account_id,
        PaperPosition.quantity > 0
    ).all()

    service = MarketDataService(db)
    warnings_list = []
    concentration = []
    total_positions_value = 0

    for pos in positions:
        asset = db.query(Asset).filter(Asset.id == pos.asset_id).first()
        if not asset:
            continue

        latest_tick = db.query(__import__('app.models.market_data', fromlist=['PriceTick']).PriceTick).filter(
            __import__('app.models.market_data', fromlist=['PriceTick']).PriceTick.asset_id == asset.id
        ).order_by(
            __import__('app.models.market_data', fromlist=['PriceTick']).PriceTick.timestamp.desc()
        ).first()

        current_price = float(latest_tick.price) if latest_tick else float(pos.current_price)
        market_value = float(pos.quantity) * current_price
        total_positions_value += market_value

        pct_of_portfolio = (market_value / float(account.equity)) * 100 if account.equity > 0 else 0

        concentration.append({
            "symbol": asset.symbol,
            "market_value": round(market_value, 2),
            "pct_of_portfolio": round(pct_of_portfolio, 2),
            "quantity": float(pos.quantity),
            "avg_entry": float(pos.average_entry_price),
            "current_price": current_price,
            "unrealized_pnl": float(pos.unrealized_pnl),
        })

        if pct_of_portfolio > 25:
            warnings_list.append(f"High concentration: {asset.symbol} is {pct_of_portfolio:.1f}% of portfolio")

    # Drawdown risk
    total_return_pct = float((account.equity - account.initial_balance) / account.initial_balance * 100)
    drawdown_risk = {
        "current_drawdown_pct": round(-total_return_pct, 2) if total_return_pct < 0 else 0,
        "max_acceptable_drawdown_pct": 20,
        "warning": total_return_pct < -15,
    }

    if drawdown_risk["current_drawdown_pct"] > 15:
        warnings_list.append(f"Portfolio drawdown exceeds 15%: {drawdown_risk['current_drawdown_pct']:.1f}%")

    # Simple VaR estimate (assuming normal distribution, 95% confidence)
    # This is a simplified calculation
    var_95 = None
    if positions:
        # Estimate portfolio volatility from position volatilities
        portfolio_vol = 0.03  # Simplified 3% daily vol assumption
        var_95 = float(account.equity) * portfolio_vol * 1.645  # 95% VaR

    return PortfolioRiskResponse(
        total_equity=float(account.equity),
        cash_balance=float(account.cash_balance),
        positions_value=round(total_positions_value, 2),
        position_count=len(positions),
        concentration_risk=concentration,
        drawdown_risk=drawdown_risk,
        var_95=round(var_95, 2) if var_95 else None,
        warnings=warnings_list,
    )


@router.get("/volatility/{symbol}", response_model=VolatilityMetricsResponse)
async def get_volatility_metrics(
    symbol: str,
    timeframe: str = "1d",
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """Get volatility metrics for a symbol."""
    service = MarketDataService(db)
    candles = await service.fetch_ohlcv(symbol.upper(), timeframe, limit)

    if not candles or len(candles) < 20:
        raise HTTPException(status_code=404, detail="Insufficient data for volatility calculation")

    close = np.array([c["close"] for c in candles])
    high = np.array([c["high"] for c in candles])
    low = np.array([c["low"] for c in candles])

    indicators = TechnicalIndicatorsService()

    # ATR
    atr_result = indicators.atr(high, low, close)
    atr = float(atr_result.values[-1]) if not np.isnan(atr_result.values[-1]) else 0
    current_price = close[-1]
    atr_pct = (atr / current_price) * 100 if current_price > 0 else 0

    # Historical volatility (annualized)
    returns = np.diff(np.log(close))
    daily_vol = np.std(returns) if len(returns) > 1 else 0
    # Annualize based on timeframe
    tf_multipliers = {"1m": 525600, "5m": 105120, "15m": 35040, "1h": 8760, "4h": 2190, "1d": 365, "1w": 52}
    periods_per_year = tf_multipliers.get(timeframe, 365)
    annualized_vol = daily_vol * np.sqrt(periods_per_year) * 100

    # Bollinger Band width
    bb_result = indicators.bollinger_bands(close)
    bb_width = float(bb_result.values["width"][-1]) if not np.isnan(bb_result.values["width"][-1]) else 0

    warnings_list = []
    if atr_pct > 5:
        warnings_list.append(f"High ATR: {atr_pct:.1f}% of price - elevated volatility")
    if annualized_vol > 80:
        warnings_list.append(f"High annualized volatility: {annualized_vol:.1f}%")
    if bb_width > 20:
        warnings_list.append(f"Wide Bollinger Bands: {bb_width:.1f}% - high volatility regime")

    return VolatilityMetricsResponse(
        symbol=symbol.upper(),
        timeframe=timeframe,
        atr=round(atr, 4),
        atr_pct=round(atr_pct, 2),
        historical_volatility=round(annualized_vol, 2),
        bb_width=round(bb_width, 2),
        warnings=warnings_list,
    )


@router.get("/correlation")
async def get_correlation_matrix(
    symbols: str = "BTC,ETH,SOL,ADA,DOT",
    timeframe: str = "1d",
    limit: int = 90,
    db: Session = Depends(get_db),
):
    """Get correlation matrix for multiple symbols."""
    symbol_list = [s.strip().upper() for s in symbols.split(",")]
    service = MarketDataService(db)

    price_data = {}
    for symbol in symbol_list:
        candles = await service.fetch_ohlcv(symbol, timeframe, limit)
        if candles and len(candles) >= 30:
            price_data[symbol] = [c["close"] for c in candles]

    if len(price_data) < 2:
        raise HTTPException(status_code=400, detail="Need at least 2 symbols with sufficient data")

    # Align data by length (use shortest)
    min_len = min(len(v) for v in price_data.values())
    aligned = {k: v[-min_len:] for k, v in price_data.items()}

    # Calculate returns
    returns = {}
    for symbol, prices in aligned.items():
        returns[symbol] = np.diff(np.log(prices))

    # Correlation matrix
    symbols_aligned = list(returns.keys())
    n = len(symbols_aligned)
    corr_matrix = np.ones((n, n))

    for i in range(n):
        for j in range(i + 1, n):
            corr = np.corrcoef(returns[symbols_aligned[i]], returns[symbols_aligned[j]])[0, 1]
            corr_matrix[i, j] = corr
            corr_matrix[j, i] = corr

    return {
        "symbols": symbols_aligned,
        "correlation_matrix": corr_matrix.tolist(),
        "timeframe": timeframe,
        "lookback_periods": min_len,
        "interpretation": {
            "high_correlation": "> 0.7 (moves together)",
            "moderate_correlation": "0.3 - 0.7",
            "low_correlation": "< 0.3 (diversification benefit)",
            "negative_correlation": "< 0 (hedge potential)",
        },
        "warnings": [
            "Correlation based on historical returns only",
            "Correlations change over time",
            "Not predictive of future relationships",
        ],
    }


@router.get("/metrics/{symbol}", response_model=RiskMetricsResponse)
async def get_risk_metrics(
    symbol: str,
    timeframe: str = "1d",
    db: Session = Depends(get_db),
):
    """Get comprehensive risk metrics for a symbol."""
    service = MarketDataService(db)

    # Fetch data for different timeframes
    candles_1d = await service.fetch_ohlcv(symbol.upper(), "1d", 200)
    candles_1h = await service.fetch_ohlcv(symbol.upper(), "1h", 720)  # 30 days
    candles_7d = await service.fetch_ohlcv(symbol.upper(), "1d", 30)

    if not candles_1d or len(candles_1d) < 30:
        raise HTTPException(status_code=404, detail="Insufficient data for risk metrics calculation")

    close_1d = np.array([c["close"] for c in candles_1d])
    close_7d = np.array([c["close"] for c in candles_7d]) if candles_7d else close_1d[-30:]
    close_30d = np.array([c["close"] for c in candles_1h]) if candles_1h else close_1d[-30:]

    indicators = TechnicalIndicatorsService()

    # 24h volatility
    returns_24h = np.diff(np.log(close_1d[-2:]))
    volatility_24h = float(np.std(returns_24h) * np.sqrt(365) * 100) if len(returns_24h) > 0 else 0

    # 7d volatility
    returns_7d = np.diff(np.log(close_7d))
    volatility_7d = float(np.std(returns_7d) * np.sqrt(365) * 100) if len(returns_7d) > 1 else 0

    # 30d volatility
    returns_30d = np.diff(np.log(close_30d))
    volatility_30d = float(np.std(returns_30d) * np.sqrt(365) * 100) if len(returns_30d) > 1 else 0

    # VaR calculations (95% and 99%)
    returns_all = np.diff(np.log(close_1d))
    if len(returns_all) > 10:
        var_95 = float(np.percentile(returns_all, 5) * 100)
        var_99 = float(np.percentile(returns_all, 1) * 100)
    else:
        var_95 = -5.0
        var_99 = -8.0

    # Max drawdown
    peak = np.maximum.accumulate(close_1d)
    drawdown = (close_1d - peak) / peak * 100
    max_drawdown = float(np.min(drawdown)) if len(drawdown) > 0 else 0
    current_drawdown = float(drawdown[-1]) if len(drawdown) > 0 else 0

    # Sharpe ratio (assuming risk-free rate of 0 for simplicity)
    if len(returns_all) > 1:
        sharpe_ratio = float(np.mean(returns_all) / np.std(returns_all) * np.sqrt(365)) if np.std(returns_all) > 0 else 0
    else:
        sharpe_ratio = 0

    # Sortino ratio (downside deviation)
    negative_returns = returns_all[returns_all < 0]
    if len(negative_returns) > 1:
        sortino_ratio = float(np.mean(returns_all) / np.std(negative_returns) * np.sqrt(365)) if np.std(negative_returns) > 0 else 0
    else:
        sortino_ratio = 0

    # Beta (correlation with BTC * volatility_ratio)
    btc_candles = await service.fetch_ohlcv("BTC", "1d", 200)
    beta = 1.0
    correlation_btc = 1.0
    if btc_candles and len(btc_candles) >= len(candles_1d):
        btc_close = np.array([c["close"] for c in btc_candles[-len(candles_1d):]])
        btc_returns = np.diff(np.log(btc_close))
        asset_returns = returns_all[-len(btc_returns):] if len(btc_returns) < len(returns_all) else returns_all
        if len(btc_returns) > 10 and len(asset_returns) > 10:
            corr = np.corrcoef(btc_returns, asset_returns)[0, 1]
            correlation_btc = float(corr) if not np.isnan(corr) else 0
            vol_ratio = np.std(asset_returns) / np.std(btc_returns) if np.std(btc_returns) > 0 else 1
            beta = correlation_btc * vol_ratio

    # Concentration risk (simplified - based on volatility)
    concentration_risk = min(volatility_30d / 100, 100)  # Cap at 100%

    # Liquidity score (simplified - based on volume)
    volume_24h = candles_1d[-1]["volume"] if candles_1d else 0
    liquidity_score = min(volume_24h / 1_000_000_000 * 10, 100) if volume_24h > 0 else 50

    return RiskMetricsResponse(
        symbol=symbol.upper(),
        volatility_24h=round(max(volatility_24h, 0), 2),
        volatility_7d=round(max(volatility_7d, 0), 2),
        volatility_30d=round(max(volatility_30d, 0), 2),
        var_95=round(var_95, 2),
        var_99=round(var_99, 2),
        max_drawdown=round(max_drawdown, 2),
        current_drawdown=round(current_drawdown, 2),
        sharpe_ratio=round(sharpe_ratio, 2),
        sortino_ratio=round(sortino_ratio, 2),
        beta=round(beta, 2),
        correlation_btc=round(correlation_btc, 2),
        concentration_risk=round(concentration_risk, 2),
        liquidity_score=round(liquidity_score, 2),
    )
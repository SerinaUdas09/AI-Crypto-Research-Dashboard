"""Backtesting API routes."""
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.backtesting import BacktestingService, BacktestConfig, StrategyType
from app.models.backtesting import BacktestRun, BacktestResult, BacktestTrade

router = APIRouter(prefix="/backtesting", tags=["Backtesting"])


class BacktestRequest(BaseModel):
    name: str
    asset_symbol: str
    timeframe: str = "1h"
    start_date: datetime
    end_date: datetime
    initial_capital: float = 10000.0
    trading_fee: float = 0.001
    slippage: float = 0.0005
    strategy_type: StrategyType = StrategyType.SMA_CROSSOVER
    strategy_params: Optional[dict] = None


class BacktestRunResponse(BaseModel):
    id: int
    name: str
    strategy_type: str
    asset_symbol: str
    timeframe: str
    start_date: datetime
    end_date: datetime
    initial_capital: float
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None


class BacktestResultResponse(BaseModel):
    total_return: float
    total_return_pct: float
    buy_and_hold_return: float
    excess_return: float
    max_drawdown: float
    max_drawdown_pct: float
    sharpe_ratio: Optional[float] = None
    win_rate: float
    profit_factor: Optional[float] = None
    total_trades: int
    winning_trades: int
    losing_trades: int
    avg_win: Optional[float] = None
    avg_loss: Optional[float] = None
    avg_trade_duration: Optional[float] = None


class WalkForwardRequest(BaseModel):
    asset_symbol: str
    timeframe: str = "1h"
    start_date: datetime
    end_date: datetime
    initial_capital: float = 10000.0
    trading_fee: float = 0.001
    slippage: float = 0.0005
    strategy_type: StrategyType = StrategyType.SMA_CROSSOVER
    strategy_params: Optional[dict] = None
    n_splits: int = 5
    train_ratio: float = 0.7


@router.post("/run", response_model=BacktestRunResponse)
async def run_backtest(
    request: BacktestRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Create and run a new backtest."""
    service = BacktestingService(db)

    config = BacktestConfig(
        asset_symbol=request.asset_symbol.upper(),
        timeframe=request.timeframe,
        start_date=request.start_date,
        end_date=request.end_date,
        initial_capital=request.initial_capital,
        trading_fee=request.trading_fee,
        slippage=request.slippage,
        strategy_type=request.strategy_type,
        strategy_params=request.strategy_params,
    )

    # Create run record
    run = service.create_backtest_run(request.name, config)

    # Run in background
    background_tasks.add_task(service.run_backtest, config, run.id)

    return BacktestRunResponse(
        id=run.id,
        name=run.name,
        strategy_type=run.strategy_type.value,
        asset_symbol=request.asset_symbol.upper(),
        timeframe=run.timeframe,
        start_date=run.start_date,
        end_date=run.end_date,
        initial_capital=float(run.initial_capital),
        status=run.status,
        created_at=run.created_at,
    )


@router.post("/run-sync", response_model=dict)
async def run_backtest_sync(request: BacktestRequest, db: Session = Depends(get_db)):
    """Run backtest synchronously (for smaller tests)."""
    service = BacktestingService(db)

    config = BacktestConfig(
        asset_symbol=request.asset_symbol.upper(),
        timeframe=request.timeframe,
        start_date=request.start_date,
        end_date=request.end_date,
        initial_capital=request.initial_capital,
        trading_fee=request.trading_fee,
        slippage=request.slippage,
        strategy_type=request.strategy_type,
        strategy_params=request.strategy_params,
    )

    result = service.run_backtest(config)

    return {
        "metrics": result["metrics"],
        "trades_count": len(result["trades"]),
        "signals_count": result["signals_count"],
        "data_points": result["data_points"],
    }


@router.get("/runs", response_model=List[BacktestRunResponse])
async def get_backtest_runs(
    asset_symbol: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Get all backtest runs."""
    service = BacktestingService(db)
    runs = service.get_backtest_runs(asset_symbol)

    return [
        BacktestRunResponse(
            id=r.id,
            name=r.name,
            strategy_type=r.strategy_type.value,
            asset_symbol=r.asset.symbol if r.asset else "UNKNOWN",
            timeframe=r.timeframe,
            start_date=r.start_date,
            end_date=r.end_date,
            initial_capital=float(r.initial_capital),
            status=r.status,
            created_at=r.created_at,
            completed_at=r.completed_at,
        )
        for r in runs
    ]


@router.get("/runs/{run_id}", response_model=dict)
async def get_backtest_run(run_id: int, db: Session = Depends(get_db)):
    """Get backtest run with results and trades."""
    service = BacktestingService(db)
    result = service.get_backtest_result(run_id)

    if not result:
        raise HTTPException(status_code=404, detail="Backtest run not found")

    run = result["run"]
    backtest_result = result["result"]
    trades = result["trades"]

    return {
        "run": BacktestRunResponse(
            id=run.id,
            name=run.name,
            strategy_type=run.strategy_type.value,
            asset_symbol=run.asset.symbol if run.asset else "UNKNOWN",
            timeframe=run.timeframe,
            start_date=run.start_date,
            end_date=run.end_date,
            initial_capital=float(run.initial_capital),
            status=run.status,
            created_at=run.created_at,
            completed_at=run.completed_at,
        ),
        "result": BacktestResultResponse(
            total_return=float(backtest_result.total_return) if backtest_result else 0,
            total_return_pct=float(backtest_result.total_return_pct) if backtest_result else 0,
            buy_and_hold_return=float(backtest_result.buy_and_hold_return) if backtest_result else 0,
            excess_return=float(backtest_result.excess_return) if backtest_result else 0,
            max_drawdown=float(backtest_result.max_drawdown) if backtest_result else 0,
            max_drawdown_pct=float(backtest_result.max_drawdown_pct) if backtest_result else 0,
            sharpe_ratio=float(backtest_result.sharpe_ratio) if backtest_result and backtest_result.sharpe_ratio else None,
            win_rate=float(backtest_result.win_rate) if backtest_result else 0,
            profit_factor=float(backtest_result.profit_factor) if backtest_result and backtest_result.profit_factor else None,
            total_trades=backtest_result.total_trades if backtest_result else 0,
            winning_trades=backtest_result.winning_trades if backtest_result else 0,
            losing_trades=backtest_result.losing_trades if backtest_result else 0,
            avg_win=float(backtest_result.avg_win) if backtest_result and backtest_result.avg_win else None,
            avg_loss=float(backtest_result.avg_loss) if backtest_result and backtest_result.avg_loss else None,
            avg_trade_duration=float(backtest_result.avg_trade_duration) if backtest_result and backtest_result.avg_trade_duration else None,
        ) if backtest_result else None,
        "trades": [
            {
                "id": t.id,
                "entry_time": t.entry_time,
                "exit_time": t.exit_time,
                "side": t.side,
                "entry_price": float(t.entry_price),
                "exit_price": float(t.exit_price) if t.exit_price else None,
                "quantity": float(t.quantity),
                "entry_fee": float(t.entry_fee),
                "exit_fee": float(t.exit_fee),
                "slippage_cost": float(t.slippage_cost),
                "pnl": float(t.pnl) if t.pnl else None,
                "pnl_pct": float(t.pnl_pct) if t.pnl_pct else None,
                "exit_reason": t.exit_reason,
            }
            for t in trades
        ],
    }


@router.post("/walk-forward", response_model=dict)
async def walk_forward_analysis(request: WalkForwardRequest, db: Session = Depends(get_db)):
    """Run walk-forward analysis."""
    service = BacktestingService(db)

    config = BacktestConfig(
        asset_symbol=request.asset_symbol.upper(),
        timeframe=request.timeframe,
        start_date=request.start_date,
        end_date=request.end_date,
        initial_capital=request.initial_capital,
        trading_fee=request.trading_fee,
        slippage=request.slippage,
        strategy_type=request.strategy_type,
        strategy_params=request.strategy_params,
    )

    result = service.walk_forward_analysis(config, request.n_splits, request.train_ratio)
    return result


@router.get("/runs/{run_id}/export/csv")
async def export_trades_csv(run_id: int, db: Session = Depends(get_db)):
    """Export backtest trades as CSV."""
    service = BacktestingService(db)
    csv_data = service.export_trades_csv(run_id)

    from fastapi.responses import Response
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=backtest_{run_id}_trades.csv"},
    )


@router.get("/strategies")
async def get_strategies():
    """Get available strategy types and their parameters."""
    return {
        "strategies": [
            {
                "type": "sma_crossover",
                "name": "SMA Crossover",
                "description": "Buy when fast SMA crosses above slow SMA, sell when it crosses below",
                "parameters": {
                    "fast_period": {"type": "int", "default": 10, "min": 5, "max": 50},
                    "slow_period": {"type": "int", "default": 30, "min": 10, "max": 200},
                },
            },
            {
                "type": "rsi_mean_reversion",
                "name": "RSI Mean Reversion",
                "description": "Buy when RSI crosses above oversold level, sell when it crosses below overbought level",
                "parameters": {
                    "rsi_period": {"type": "int", "default": 14, "min": 7, "max": 30},
                    "oversold": {"type": "int", "default": 30, "min": 10, "max": 40},
                    "overbought": {"type": "int", "default": 70, "min": 60, "max": 90},
                },
            },
            {
                "type": "macd_crossover",
                "name": "MACD Crossover",
                "description": "Buy when MACD crosses above signal line, sell when it crosses below",
                "parameters": {
                    "fast_period": {"type": "int", "default": 12, "min": 5, "max": 20},
                    "slow_period": {"type": "int", "default": 26, "min": 20, "max": 50},
                    "signal_period": {"type": "int", "default": 9, "min": 5, "max": 20},
                },
            },
        ]
    }
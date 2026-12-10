"""Backtesting models."""
from datetime import datetime
from decimal import Decimal
from enum import Enum as PyEnum
from typing import Optional

from sqlalchemy import (
    DateTime,
    Enum as SQLEnum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class StrategyType(PyEnum):
    """Supported strategy types."""
    SMA_CROSSOVER = "sma_crossover"
    RSI_MEAN_REVERSION = "rsi_mean_reversion"
    MACD_CROSSOVER = "macd_crossover"


class BacktestRun(Base):
    """Backtest execution run."""

    __tablename__ = "backtest_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    strategy_type: Mapped[StrategyType] = mapped_column(SQLEnum(StrategyType), nullable=False)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    timeframe: Mapped[str] = mapped_column(String(10), nullable=False)
    start_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    end_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    initial_capital: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False)
    trading_fee: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=6), nullable=False, default=0.001)
    slippage: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=6), nullable=False, default=0.0005)
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="pending")  # pending, running, completed, failed
    parameters: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # JSON string of strategy parameters
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    asset: Mapped["Asset"] = relationship()
    trades: Mapped[list["BacktestTrade"]] = relationship(back_populates="backtest_run", lazy="dynamic")
    result: Mapped[Optional["BacktestResult"]] = relationship(back_populates="backtest_run", uselist=False)

    def __repr__(self) -> str:
        return f"<BacktestRun(name='{self.name}', strategy={self.strategy_type.value}, asset_id={self.asset_id})>"


class BacktestTrade(Base):
    """Individual trade within a backtest."""

    __tablename__ = "backtest_trades"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    backtest_run_id: Mapped[int] = mapped_column(ForeignKey("backtest_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    entry_time: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    exit_time: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    side: Mapped[str] = mapped_column(String(10), nullable=False)  # long, short
    entry_price: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False)
    exit_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=20, scale=8), nullable=True)
    quantity: Mapped[Decimal] = mapped_column(Numeric(precision=30, scale=8), nullable=False)
    entry_fee: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False, default=0)
    exit_fee: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False, default=0)
    slippage_cost: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False, default=0)
    pnl: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=20, scale=2), nullable=True)
    pnl_pct: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    is_open: Mapped[bool] = mapped_column(default=False, nullable=False)
    exit_reason: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)  # signal, stop_loss, take_profit, end_of_data

    # Relationships
    backtest_run: Mapped["BacktestRun"] = relationship(back_populates="trades")

    __table_args__ = (
        Index("ix_backtest_trades_run_entry", "backtest_run_id", "entry_time"),
    )

    def __repr__(self) -> str:
        return f"<BacktestTrade(run_id={self.backtest_run_id}, {self.side} @ {self.entry_price})>"


class BacktestResult(Base):
    """Aggregated backtest results and metrics."""

    __tablename__ = "backtest_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    backtest_run_id: Mapped[int] = mapped_column(ForeignKey("backtest_runs.id", ondelete="CASCADE"), unique=True, nullable=False)

    # Performance metrics
    total_return: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=4), nullable=False, default=0)
    total_return_pct: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=4), nullable=False, default=0)
    annualized_return: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    buy_and_hold_return: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=4), nullable=False, default=0)
    excess_return: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=4), nullable=False, default=0)

    # Risk metrics
    max_drawdown: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=4), nullable=False, default=0)
    max_drawdown_pct: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=4), nullable=False, default=0)
    volatility: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    sharpe_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    sortino_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    calmar_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)

    # Trade statistics
    total_trades: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    winning_trades: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    losing_trades: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    win_rate: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=4), nullable=False, default=0)
    profit_factor: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    avg_win: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=20, scale=2), nullable=True)
    avg_loss: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=20, scale=2), nullable=True)
    avg_trade_duration: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=2), nullable=True)  # in hours

    # Exposure
    avg_exposure: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    max_exposure: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)

    # Benchmark comparison
    benchmark_symbol: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    benchmark_return: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    alpha: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    beta: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)

    # Walk-forward / out-of-sample
    oos_return: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    oos_sharpe: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    backtest_run: Mapped["BacktestRun"] = relationship(back_populates="result")

    def __repr__(self) -> str:
        return f"<BacktestResult(run_id={self.backtest_run_id}, return={self.total_return_pct}%, sharpe={self.sharpe_ratio})>"
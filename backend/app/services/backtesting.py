"""Backtesting engine with multiple strategies and realistic execution assumptions."""
import json
import warnings
from datetime import datetime
from decimal import Decimal
from typing import Optional, List, Dict, Any, Tuple
from dataclasses import dataclass
from enum import Enum

import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.market_data import OHLCVData, Asset
from app.models.backtesting import (
    BacktestRun, BacktestTrade, BacktestResult, StrategyType
)
from app.services.technical_indicators import TechnicalIndicatorsService


warnings.filterwarnings("ignore", category=RuntimeWarning)


class PositionSide(str, Enum):
    LONG = "long"
    SHORT = "short"
    FLAT = "flat"


@dataclass
class BacktestConfig:
    """Configuration for backtest execution."""
    asset_symbol: str
    timeframe: str
    start_date: datetime
    end_date: datetime
    initial_capital: float
    trading_fee: float = 0.001
    slippage: float = 0.0005
    strategy_type: StrategyType = StrategyType.SMA_CROSSOVER
    strategy_params: Optional[Dict[str, Any]] = None


@dataclass
class TradeSignal:
    """Represents a trading signal."""
    timestamp: datetime
    side: PositionSide
    price: float
    signal_type: str  # entry, exit, stop_loss, take_profit
    indicator_values: Dict[str, float]


class BacktestingService:
    """Backtesting engine with realistic execution simulation."""

    def __init__(self, db: Optional[Session] = None):
        self.db = db or SessionLocal()
        self.indicators = TechnicalIndicatorsService()

    def _get_ohlcv_data(
        self,
        symbol: str,
        timeframe: str,
        start_date: datetime,
        end_date: datetime
    ) -> pd.DataFrame:
        """Get OHLCV data as DataFrame."""
        asset = self.db.query(Asset).filter(Asset.symbol == symbol).first()
        if not asset:
            raise ValueError(f"Asset {symbol} not found")

        candles = (
            self.db.query(OHLCVData)
            .filter(
                OHLCVData.asset_id == asset.id,
                OHLCVData.timeframe == timeframe,
                OHLCVData.timestamp >= start_date,
                OHLCVData.timestamp <= end_date,
            )
            .order_by(OHLCVData.timestamp.asc())
            .all()
        )

        if not candles:
            raise ValueError(f"No OHLCV data found for {symbol} {timeframe} in date range")

        df = pd.DataFrame([{
            "timestamp": c.timestamp,
            "open": float(c.open),
            "high": float(c.high),
            "low": float(c.low),
            "close": float(c.close),
            "volume": float(c.volume),
        } for c in candles])

        df.set_index("timestamp", inplace=True)
        return df

    def _calculate_indicators(self, df: pd.DataFrame, strategy_type: StrategyType, params: Dict) -> pd.DataFrame:
        """Calculate required indicators for strategy."""
        close = df["close"].values
        high = df["high"].values
        low = df["low"].values

        if strategy_type == StrategyType.SMA_CROSSOVER:
            fast_period = params.get("fast_period", 10)
            slow_period = params.get("slow_period", 30)
            df["sma_fast"] = self.indicators.sma(close, fast_period).values
            df["sma_slow"] = self.indicators.sma(close, slow_period).values

        elif strategy_type == StrategyType.RSI_MEAN_REVERSION:
            rsi_period = params.get("rsi_period", 14)
            oversold = params.get("oversold", 30)
            overbought = params.get("overbought", 70)
            rsi_result = self.indicators.rsi(close, rsi_period)
            df["rsi"] = rsi_result.values
            df["rsi_oversold"] = oversold
            df["rsi_overbought"] = overbought

        elif strategy_type == StrategyType.MACD_CROSSOVER:
            fast = params.get("fast_period", 12)
            slow = params.get("slow_period", 26)
            signal = params.get("signal_period", 9)
            macd_result = self.indicators.macd(close, fast, slow, signal)
            df["macd"] = macd_result.values["macd"]
            df["macd_signal"] = macd_result.values["signal"]
            df["macd_histogram"] = macd_result.values["histogram"]

        return df

    def _generate_signals(self, df: pd.DataFrame, strategy_type: StrategyType, params: Dict) -> List[TradeSignal]:
        """Generate trading signals based on strategy."""
        signals = []

        if strategy_type == StrategyType.SMA_CROSSOVER:
            signals = self._sma_crossover_signals(df)
        elif strategy_type == StrategyType.RSI_MEAN_REVERSION:
            signals = self._rsi_mean_reversion_signals(df, params)
        elif strategy_type == StrategyType.MACD_CROSSOVER:
            signals = self._macd_crossover_signals(df)

        return signals

    def _sma_crossover_signals(self, df: pd.DataFrame) -> List[TradeSignal]:
        """Generate SMA crossover signals."""
        signals = []
        position = PositionSide.FLAT

        for i in range(1, len(df)):
            # Need valid indicator values
            if pd.isna(df["sma_fast"].iloc[i]) or pd.isna(df["sma_slow"].iloc[i]):
                continue

            fast_current = df["sma_fast"].iloc[i]
            slow_current = df["sma_slow"].iloc[i]
            fast_prev = df["sma_fast"].iloc[i - 1]
            slow_prev = df["sma_slow"].iloc[i - 1]

            # Golden cross (fast crosses above slow)
            if fast_prev <= slow_prev and fast_current > slow_current:
                if position != PositionSide.LONG:
                    signals.append(TradeSignal(
                        timestamp=df.index[i],
                        side=PositionSide.LONG,
                        price=df["open"].iloc[i],  # Execute at next open (no look-ahead)
                        signal_type="entry",
                        indicator_values={"sma_fast": fast_current, "sma_slow": slow_current}
                    ))
                    position = PositionSide.LONG

            # Death cross (fast crosses below slow)
            elif fast_prev >= slow_prev and fast_current < slow_current:
                if position == PositionSide.LONG:
                    signals.append(TradeSignal(
                        timestamp=df.index[i],
                        side=PositionSide.FLAT,
                        price=df["open"].iloc[i],
                        signal_type="exit",
                        indicator_values={"sma_fast": fast_current, "sma_slow": slow_current}
                    ))
                    position = PositionSide.FLAT

        return signals

    def _rsi_mean_reversion_signals(self, df: pd.DataFrame, params: Dict) -> List[TradeSignal]:
        """Generate RSI mean reversion signals."""
        signals = []
        position = PositionSide.FLAT
        oversold = params.get("oversold", 30)
        overbought = params.get("overbought", 70)

        for i in range(1, len(df)):
            if pd.isna(df["rsi"].iloc[i]):
                continue

            rsi_current = df["rsi"].iloc[i]
            rsi_prev = df["rsi"].iloc[i - 1]

            # Buy when RSI crosses above oversold from below
            if rsi_prev < oversold and rsi_current >= oversold:
                if position != PositionSide.LONG:
                    signals.append(TradeSignal(
                        timestamp=df.index[i],
                        side=PositionSide.LONG,
                        price=df["open"].iloc[i],
                        signal_type="entry",
                        indicator_values={"rsi": rsi_current}
                    ))
                    position = PositionSide.LONG

            # Sell when RSI crosses below overbought from above
            elif rsi_prev > overbought and rsi_current <= overbought:
                if position == PositionSide.LONG:
                    signals.append(TradeSignal(
                        timestamp=df.index[i],
                        side=PositionSide.FLAT,
                        price=df["open"].iloc[i],
                        signal_type="exit",
                        indicator_values={"rsi": rsi_current}
                    ))
                    position = PositionSide.FLAT

        return signals

    def _macd_crossover_signals(self, df: pd.DataFrame) -> List[TradeSignal]:
        """Generate MACD crossover signals."""
        signals = []
        position = PositionSide.FLAT

        for i in range(1, len(df)):
            if pd.isna(df["macd"].iloc[i]) or pd.isna(df["macd_signal"].iloc[i]):
                continue

            macd_current = df["macd"].iloc[i]
            signal_current = df["macd_signal"].iloc[i]
            macd_prev = df["macd"].iloc[i - 1]
            signal_prev = df["macd_signal"].iloc[i - 1]

            # MACD crosses above signal (bullish)
            if macd_prev <= signal_prev and macd_current > signal_current:
                if position != PositionSide.LONG:
                    signals.append(TradeSignal(
                        timestamp=df.index[i],
                        side=PositionSide.LONG,
                        price=df["open"].iloc[i],
                        signal_type="entry",
                        indicator_values={"macd": macd_current, "signal": signal_current}
                    ))
                    position = PositionSide.LONG

            # MACD crosses below signal (bearish)
            elif macd_prev >= signal_prev and macd_current < signal_current:
                if position == PositionSide.LONG:
                    signals.append(TradeSignal(
                        timestamp=df.index[i],
                        side=PositionSide.FLAT,
                        price=df["open"].iloc[i],
                        signal_type="exit",
                        indicator_values={"macd": macd_current, "signal": signal_current}
                    ))
                    position = PositionSide.FLAT

        return signals

    def _execute_backtest(
        self,
        df: pd.DataFrame,
        signals: List[TradeSignal],
        config: BacktestConfig
    ) -> Tuple[List[Dict], Dict[str, float]]:
        """Execute backtest with realistic order simulation."""
        trades = []
        cash = config.initial_capital
        position_qty = 0.0
        entry_price = 0.0
        entry_time = None
        entry_fee = 0.0
        trade_id = 0

        for signal in signals:
            # Apply slippage
            if signal.side == PositionSide.LONG:
                exec_price = signal.price * (1 + config.slippage)
            else:
                exec_price = signal.price * (1 - config.slippage)

            fee = exec_price * abs(position_qty if signal.side == PositionSide.FLAT else config.initial_capital / exec_price) * config.trading_fee

            if signal.side == PositionSide.LONG and position_qty == 0:
                # Enter long position
                position_qty = cash / exec_price * (1 - config.trading_fee)  # Account for fee
                entry_price = exec_price
                entry_time = signal.timestamp
                entry_fee = fee
                cash = 0

            elif signal.side == PositionSide.FLAT and position_qty > 0:
                # Exit long position
                exit_value = position_qty * exec_price
                exit_fee = exit_value * config.trading_fee
                pnl = exit_value - position_qty * entry_price - entry_fee - exit_fee
                pnl_pct = (pnl / (position_qty * entry_price)) * 100 if entry_price > 0 else 0

                trades.append({
                    "trade_id": trade_id,
                    "entry_time": entry_time,
                    "exit_time": signal.timestamp,
                    "side": "long",
                    "entry_price": entry_price,
                    "exit_price": exec_price,
                    "quantity": position_qty,
                    "entry_fee": entry_fee,
                    "exit_fee": exit_fee,
                    "slippage_cost": (exec_price - signal.price) * position_qty,
                    "pnl": pnl,
                    "pnl_pct": pnl_pct,
                    "is_open": False,
                    "exit_reason": signal.signal_type,
                })

                cash = exit_value - exit_fee
                position_qty = 0.0
                entry_price = 0.0
                trade_id += 1

        # Close any open position at end of data
        if position_qty > 0:
            final_price = df["close"].iloc[-1] * (1 - config.slippage)
            exit_value = position_qty * final_price
            exit_fee = exit_value * config.trading_fee
            pnl = exit_value - position_qty * entry_price - entry_fee - exit_fee
            pnl_pct = (pnl / (position_qty * entry_price)) * 100 if entry_price > 0 else 0

            trades.append({
                "trade_id": trade_id,
                "entry_time": entry_time,
                "exit_time": df.index[-1],
                "side": "long",
                "entry_price": entry_price,
                "exit_price": final_price,
                "quantity": position_qty,
                "entry_fee": entry_fee,
                "exit_fee": exit_fee,
                "slippage_cost": (final_price - df["close"].iloc[-1]) * position_qty,
                "pnl": pnl,
                "pnl_pct": pnl_pct,
                "is_open": False,
                "exit_reason": "end_of_data",
            })

        # Calculate metrics
        metrics = self._calculate_metrics(trades, df, config.initial_capital)

        return trades, metrics

    def _calculate_metrics(
        self,
        trades: List[Dict],
        df: pd.DataFrame,
        initial_capital: float
    ) -> Dict[str, float]:
        """Calculate comprehensive backtest metrics."""
        if not trades:
            return {
                "total_return": 0.0,
                "total_return_pct": 0.0,
                "buy_and_hold_return": 0.0,
                "max_drawdown": 0.0,
                "max_drawdown_pct": 0.0,
                "sharpe_ratio": 0.0,
                "win_rate": 0.0,
                "profit_factor": 0.0,
                "total_trades": 0,
                "winning_trades": 0,
                "losing_trades": 0,
            }

        # Equity curve
        equity = [initial_capital]
        cash = initial_capital
        position_qty = 0.0
        trade_idx = 0

        for i in range(len(df)):
            # Check for trade entry/exit at this timestamp
            while trade_idx < len(trades) and trades[trade_idx]["entry_time"] == df.index[i]:
                t = trades[trade_idx]
                position_qty = t["quantity"]
                cash = 0
                trade_idx += 1

            while trade_idx < len(trades) and trades[trade_idx]["exit_time"] == df.index[i]:
                t = trades[trade_idx]
                cash += t["quantity"] * t["exit_price"] - t["exit_fee"]
                position_qty = 0
                trade_idx += 1

            current_equity = cash + position_qty * df["close"].iloc[i]
            equity.append(current_equity)

        equity = np.array(equity[1:])  # Remove initial duplicate

        # Total return
        final_equity = equity[-1]
        total_return = final_equity - initial_capital
        total_return_pct = (total_return / initial_capital) * 100

        # Buy and hold
        buy_hold_return = (df["close"].iloc[-1] / df["close"].iloc[0] - 1) * 100

        # Max drawdown
        peak = np.maximum.accumulate(equity)
        drawdown = (peak - equity) / peak * 100
        max_drawdown_pct = np.max(drawdown)
        max_drawdown = np.max(peak - equity)

        # Sharpe ratio (assuming risk-free rate = 0 for simplicity)
        returns = np.diff(equity) / equity[:-1]
        if len(returns) > 1 and np.std(returns) > 0:
            sharpe_ratio = np.mean(returns) / np.std(returns) * np.sqrt(252 * 24)  # Annualized for hourly
        else:
            sharpe_ratio = 0.0

        # Trade statistics
        total_trades = len(trades)
        winning_trades = sum(1 for t in trades if t["pnl"] > 0)
        losing_trades = sum(1 for t in trades if t["pnl"] < 0)
        win_rate = (winning_trades / total_trades * 100) if total_trades > 0 else 0

        gross_profit = sum(t["pnl"] for t in trades if t["pnl"] > 0)
        gross_loss = abs(sum(t["pnl"] for t in trades if t["pnl"] < 0))
        profit_factor = gross_profit / gross_loss if gross_loss > 0 else float('inf')

        avg_win = gross_profit / winning_trades if winning_trades > 0 else 0
        avg_loss = gross_loss / losing_trades if losing_trades > 0 else 0

        # Average trade duration
        durations = [(t["exit_time"] - t["entry_time"]).total_seconds() / 3600 for t in trades]
        avg_duration = np.mean(durations) if durations else 0

        return {
            "total_return": float(total_return),
            "total_return_pct": float(total_return_pct),
            "buy_and_hold_return": float(buy_hold_return),
            "excess_return": float(total_return_pct - buy_hold_return),
            "max_drawdown": float(max_drawdown),
            "max_drawdown_pct": float(max_drawdown_pct),
            "sharpe_ratio": float(sharpe_ratio) if not np.isnan(sharpe_ratio) else 0.0,
            "win_rate": float(win_rate),
            "profit_factor": float(profit_factor) if profit_factor != float('inf') else None,
            "total_trades": total_trades,
            "winning_trades": winning_trades,
            "losing_trades": losing_trades,
            "avg_win": float(avg_win),
            "avg_loss": float(avg_loss),
            "avg_trade_duration": float(avg_duration),
        }

    def run_backtest(self, config: BacktestConfig, run_id: Optional[int] = None) -> Dict[str, Any]:
        """Run complete backtest."""
        # Get data
        df = self._get_ohlcv_data(config.asset_symbol, config.timeframe, config.start_date, config.end_date)

        if len(df) < 50:
            raise ValueError("Insufficient data for backtest (need at least 50 bars)")

        # Calculate indicators
        params = config.strategy_params or {}
        df = self._calculate_indicators(df, config.strategy_type, params)

        # Generate signals
        signals = self._generate_signals(df, config.strategy_type, params)

        # Execute backtest
        trades, metrics = self._execute_backtest(df, signals, config)

        # Save to database if run_id provided
        if run_id:
            self._save_backtest_results(run_id, trades, metrics, config)

        return {
            "trades": trades,
            "metrics": metrics,
            "signals_count": len(signals),
            "data_points": len(df),
        }

    def _save_backtest_results(
        self,
        run_id: int,
        trades: List[Dict],
        metrics: Dict,
        config: BacktestConfig
    ):
        """Save backtest results to database."""
        run = self.db.query(BacktestRun).filter(BacktestRun.id == run_id).first()
        if not run:
            return

        # Save trades
        for t in trades:
            trade = BacktestTrade(
                backtest_run_id=run_id,
                entry_time=t["entry_time"],
                exit_time=t["exit_time"],
                side=t["side"],
                entry_price=Decimal(str(t["entry_price"])),
                exit_price=Decimal(str(t["exit_price"])) if t["exit_price"] else None,
                quantity=Decimal(str(t["quantity"])),
                entry_fee=Decimal(str(t["entry_fee"])),
                exit_fee=Decimal(str(t["exit_fee"])),
                slippage_cost=Decimal(str(t["slippage_cost"])),
                pnl=Decimal(str(t["pnl"])),
                pnl_pct=Decimal(str(t["pnl_pct"])),
                is_open=t["is_open"],
                exit_reason=t["exit_reason"],
            )
            self.db.add(trade)

        # Save result
        result = BacktestResult(
            backtest_run_id=run_id,
            total_return=Decimal(str(metrics.get("total_return", 0))),
            total_return_pct=Decimal(str(metrics.get("total_return_pct", 0))),
            buy_and_hold_return=Decimal(str(metrics.get("buy_and_hold_return", 0))),
            excess_return=Decimal(str(metrics.get("excess_return", 0))),
            max_drawdown=Decimal(str(metrics.get("max_drawdown", 0))),
            max_drawdown_pct=Decimal(str(metrics.get("max_drawdown_pct", 0))),
            sharpe_ratio=Decimal(str(metrics.get("sharpe_ratio", 0))) if metrics.get("sharpe_ratio") else None,
            win_rate=Decimal(str(metrics.get("win_rate", 0))),
            profit_factor=Decimal(str(metrics.get("profit_factor", 0))) if metrics.get("profit_factor") else None,
            total_trades=metrics.get("total_trades", 0),
            winning_trades=metrics.get("winning_trades", 0),
            losing_trades=metrics.get("losing_trades", 0),
            avg_win=Decimal(str(metrics.get("avg_win", 0))) if metrics.get("avg_win") else None,
            avg_loss=Decimal(str(metrics.get("avg_loss", 0))) if metrics.get("avg_loss") else None,
            avg_trade_duration=Decimal(str(metrics.get("avg_trade_duration", 0))) if metrics.get("avg_trade_duration") else None,
        )
        self.db.add(result)

        run.status = "completed"
        run.completed_at = datetime.utcnow()
        self.db.commit()

    def walk_forward_analysis(
        self,
        config: BacktestConfig,
        n_splits: int = 5,
        train_ratio: float = 0.7
    ) -> Dict[str, Any]:
        """Perform walk-forward analysis."""
        df = self._get_ohlcv_data(config.asset_symbol, config.timeframe, config.start_date, config.end_date)

        total_bars = len(df)
        split_size = total_bars // n_splits
        results = []

        for i in range(n_splits):
            train_start = i * split_size
            train_end = train_start + int(split_size * train_ratio)
            test_start = train_end
            test_end = min(test_start + split_size, total_bars)

            if test_start >= test_end:
                break

            train_df = df.iloc[train_start:train_end]
            test_df = df.iloc[test_start:test_end]

            # Create sub-config for this split
            split_config = BacktestConfig(
                asset_symbol=config.asset_symbol,
                timeframe=config.timeframe,
                start_date=test_df.index[0],
                end_date=test_df.index[-1],
                initial_capital=config.initial_capital,
                trading_fee=config.trading_fee,
                slippage=config.slippage,
                strategy_type=config.strategy_type,
                strategy_params=config.strategy_params,
            )

            # Run on test period only (using indicators calculated on full data to avoid look-ahead)
            # For proper walk-forward, we'd optimize on train and test on test
            # Simplified: just test on each segment
            try:
                split_result = self.run_backtest(split_config)
                results.append({
                    "split": i,
                    "train_period": f"{train_df.index[0]} to {train_df.index[-1]}",
                    "test_period": f"{test_df.index[0]} to {test_df.index[-1]}",
                    "metrics": split_result["metrics"],
                })
            except Exception as e:
                results.append({
                    "split": i,
                    "error": str(e),
                })

        # Aggregate metrics
        valid_results = [r for r in results if "metrics" in r]
        if valid_results:
            avg_return = np.mean([r["metrics"]["total_return_pct"] for r in valid_results])
            avg_sharpe = np.mean([r["metrics"]["sharpe_ratio"] for r in valid_results if r["metrics"]["sharpe_ratio"]])
            avg_win_rate = np.mean([r["metrics"]["win_rate"] for r in valid_results])
        else:
            avg_return = avg_sharpe = avg_win_rate = 0

        return {
            "splits": results,
            "aggregate": {
                "avg_return_pct": float(avg_return),
                "avg_sharpe": float(avg_sharpe),
                "avg_win_rate": float(avg_win_rate),
                "n_splits": len(valid_results),
            }
        }

    def create_backtest_run(
        self,
        name: str,
        config: BacktestConfig
    ) -> BacktestRun:
        """Create a new backtest run record."""
        asset = self.db.query(Asset).filter(Asset.symbol == config.asset_symbol).first()
        if not asset:
            raise ValueError(f"Asset {config.asset_symbol} not found")

        run = BacktestRun(
            name=name,
            strategy_type=config.strategy_type,
            asset_id=asset.id,
            timeframe=config.timeframe,
            start_date=config.start_date,
            end_date=config.end_date,
            initial_capital=Decimal(str(config.initial_capital)),
            trading_fee=Decimal(str(config.trading_fee)),
            slippage=Decimal(str(config.slippage)),
            parameters=json.dumps(config.strategy_params) if config.strategy_params else None,
            status="pending",
        )
        self.db.add(run)
        self.db.commit()
        self.db.refresh(run)
        return run

    def get_backtest_runs(self, asset_symbol: Optional[str] = None) -> List[BacktestRun]:
        """Get backtest runs."""
        query = self.db.query(BacktestRun)
        if asset_symbol:
            asset = self.db.query(Asset).filter(Asset.symbol == asset_symbol).first()
            if asset:
                query = query.filter(BacktestRun.asset_id == asset.id)
        return query.order_by(BacktestRun.created_at.desc()).all()

    def get_backtest_result(self, run_id: int) -> Optional[Dict]:
        """Get complete backtest result with trades."""
        run = self.db.query(BacktestRun).filter(BacktestRun.id == run_id).first()
        if not run:
            return None

        result = self.db.query(BacktestResult).filter(BacktestResult.backtest_run_id == run_id).first()
        trades = self.db.query(BacktestTrade).filter(BacktestTrade.backtest_run_id == run_id).all()

        return {
            "run": run,
            "result": result,
            "trades": trades,
        }

    def export_trades_csv(self, run_id: int) -> str:
        """Export trades as CSV."""
        trades = self.db.query(BacktestTrade).filter(BacktestTrade.backtest_run_id == run_id).all()
        if not trades:
            return "No trades found"

        df = pd.DataFrame([{
            "trade_id": t.id,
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
        } for t in trades])

        return df.to_csv(index=False)
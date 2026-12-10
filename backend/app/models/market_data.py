"""Market data models."""
from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    DateTime,
    Enum as SQLEnum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Asset(Base):
    """Cryptocurrency asset metadata."""

    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    symbol: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    coingecko_id: Mapped[Optional[str]] = mapped_column(String(100), unique=True, nullable=True)
    binance_symbol: Mapped[Optional[str]] = mapped_column(String(20), unique=True, nullable=True)
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    # Relationships
    ohlcv_data: Mapped[list["OHLCVData"]] = relationship(back_populates="asset", lazy="dynamic")
    price_ticks: Mapped[list["PriceTick"]] = relationship(back_populates="asset", lazy="dynamic")

    def __repr__(self) -> str:
        return f"<Asset(symbol='{self.symbol}', name='{self.name}')>"


class OHLCVData(Base):
    """OHLCV candlestick data for assets."""

    __tablename__ = "ohlcv_data"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    timeframe: Mapped[str] = mapped_column(String(10), nullable=False, index=True)  # 1m, 5m, 15m, 1h, 4h, 1d, 1w
    timestamp: Mapped[datetime] = mapped_column(DateTime, nullable=False, index=True)
    open: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False)
    high: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False)
    low: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False)
    close: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False)
    volume: Mapped[Decimal] = mapped_column(Numeric(precision=30, scale=8), nullable=False)
    source: Mapped[str] = mapped_column(String(50), nullable=False, default="coingecko")  # coingecko, binance, demo
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    asset: Mapped["Asset"] = relationship(back_populates="ohlcv_data")

    # Constraints
    __table_args__ = (
        UniqueConstraint("asset_id", "timeframe", "timestamp", name="uq_ohlcv_asset_timeframe_timestamp"),
        Index("ix_ohlcv_asset_timeframe_ts", "asset_id", "timeframe", "timestamp"),
    )

    def __repr__(self) -> str:
        return f"<OHLCVData(asset_id={self.asset_id}, tf={self.timeframe}, ts={self.timestamp}, close={self.close})>"


class PriceTick(Base):
    """Real-time price tick data."""

    __tablename__ = "price_ticks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    price: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False)
    volume_24h: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=30, scale=8), nullable=True)
    change_24h: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    change_24h_pct: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=10, scale=4), nullable=True)
    high_24h: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=20, scale=8), nullable=True)
    low_24h: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=20, scale=8), nullable=True)
    source: Mapped[str] = mapped_column(String(50), nullable=False, default="coingecko")
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    # Relationships
    asset: Mapped["Asset"] = relationship(back_populates="price_ticks")

    def __repr__(self) -> str:
        return f"<PriceTick(asset_id={self.asset_id}, price={self.price}, source={self.source})>"
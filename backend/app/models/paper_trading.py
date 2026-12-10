"""Paper trading models."""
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
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class OrderSide(PyEnum):
    """Order side enumeration."""
    BUY = "buy"
    SELL = "sell"


class OrderType(PyEnum):
    """Order type enumeration."""
    MARKET = "market"
    LIMIT = "limit"


class OrderStatus(PyEnum):
    """Order status enumeration."""
    PENDING = "pending"
    FILLED = "filled"
    PARTIALLY_FILLED = "partially_filled"
    CANCELLED = "cancelled"
    REJECTED = "rejected"


class PaperAccount(Base):
    """Paper trading account."""

    __tablename__ = "paper_accounts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False, default="Main Account")
    initial_balance: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False)
    cash_balance: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False, default=0)
    equity: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False, default=0)
    realized_pnl: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False, default=0)
    unrealized_pnl: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False, default=0)
    total_fees_paid: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    # Relationships
    orders: Mapped[list["PaperOrder"]] = relationship(back_populates="account", lazy="dynamic")
    positions: Mapped[list["PaperPosition"]] = relationship(back_populates="account", lazy="dynamic")

    def __repr__(self) -> str:
        return f"<PaperAccount(name='{self.name}', equity={self.equity})>"


class PaperPosition(Base):
    """Paper trading position."""

    __tablename__ = "paper_positions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("paper_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    quantity: Mapped[Decimal] = mapped_column(Numeric(precision=30, scale=8), nullable=False, default=0)
    average_entry_price: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False, default=0)
    current_price: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False, default=0)
    unrealized_pnl: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False, default=0)
    realized_pnl: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=2), nullable=False, default=0)
    opened_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    # Relationships
    account: Mapped["PaperAccount"] = relationship(back_populates="positions")
    asset: Mapped["Asset"] = relationship()

    def __repr__(self) -> str:
        return f"<PaperPosition(account_id={self.account_id}, asset_id={self.asset_id}, qty={self.quantity})>"


class PaperOrder(Base):
    """Paper trading order."""

    __tablename__ = "paper_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("paper_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    side: Mapped[OrderSide] = mapped_column(SQLEnum(OrderSide), nullable=False)
    order_type: Mapped[OrderType] = mapped_column(SQLEnum(OrderType), nullable=False, default=OrderType.MARKET)
    status: Mapped[OrderStatus] = mapped_column(SQLEnum(OrderStatus), nullable=False, default=OrderStatus.PENDING)
    quantity: Mapped[Decimal] = mapped_column(Numeric(precision=30, scale=8), nullable=False)
    filled_quantity: Mapped[Decimal] = mapped_column(Numeric(precision=30, scale=8), nullable=False, default=0)
    price: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=20, scale=8), nullable=True)  # For limit orders
    filled_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(precision=20, scale=8), nullable=True)
    fee: Mapped[Decimal] = mapped_column(Numeric(precision=20, scale=8), nullable=False, default=0)
    slippage: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=6), nullable=False, default=0)
    is_simulated: Mapped[bool] = mapped_column(default=True, nullable=False)  # Always true for paper trading
    notes: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    filled_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    cancelled_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    account: Mapped["PaperAccount"] = relationship(back_populates="orders")
    asset: Mapped["Asset"] = relationship()

    __table_args__ = (
        Index("ix_paper_orders_account_status", "account_id", "status"),
        Index("ix_paper_orders_asset_created", "asset_id", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<PaperOrder(account_id={self.account_id}, {self.side.value} {self.quantity} {self.asset_id} @ {self.price})>"
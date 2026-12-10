"""Paper trading service for simulated trading."""
import json
from datetime import datetime
from decimal import Decimal
from typing import Optional, List, Dict, Any
from enum import Enum

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.config import settings
from app.models.market_data import Asset, PriceTick
from app.models.paper_trading import (
    PaperAccount, PaperOrder, PaperPosition,
    OrderSide, OrderType, OrderStatus
)
from app.services.market_data import MarketDataService


class PaperTradingService:
    """Paper trading service with realistic order simulation."""

    def __init__(self, db: Optional[Session] = None):
        self.db = db or SessionLocal()
        self.market_data = MarketDataService(db)

    def create_account(
        self,
        name: str = "Main Account",
        initial_balance: Optional[float] = None
    ) -> PaperAccount:
        """Create a new paper trading account."""
        balance = initial_balance or settings.default_virtual_balance

        account = PaperAccount(
            name=name,
            initial_balance=Decimal(str(balance)),
            cash_balance=Decimal(str(balance)),
            equity=Decimal(str(balance)),
        )
        self.db.add(account)
        self.db.commit()
        self.db.refresh(account)
        return account

    def get_account(self, account_id: int) -> Optional[PaperAccount]:
        """Get paper trading account by ID."""
        return self.db.query(PaperAccount).filter(PaperAccount.id == account_id).first()

    def get_active_account(self) -> Optional[PaperAccount]:
        """Get the first active account."""
        return self.db.query(PaperAccount).filter(PaperAccount.is_active == True).first()

    def reset_account(self, account_id: int) -> PaperAccount:
        """Reset account to initial state."""
        account = self.get_account(account_id)
        if not account:
            raise ValueError("Account not found")

        # Delete all orders and positions
        self.db.query(PaperOrder).filter(PaperOrder.account_id == account_id).delete()
        self.db.query(PaperPosition).filter(PaperPosition.account_id == account_id).delete()

        # Reset account
        account.cash_balance = account.initial_balance
        account.equity = account.initial_balance
        account.realized_pnl = Decimal("0")
        account.unrealized_pnl = Decimal("0")
        account.total_fees_paid = Decimal("0")
        account.updated_at = datetime.utcnow()

        self.db.commit()
        self.db.refresh(account)
        return account

    def get_account_summary(self, account_id: int) -> Dict[str, Any]:
        """Get comprehensive account summary."""
        account = self.get_account(account_id)
        if not account:
            raise ValueError("Account not found")

        positions = self.db.query(PaperPosition).filter(
            PaperPosition.account_id == account_id,
            PaperPosition.quantity > 0
        ).all()

        position_details = []
        total_unrealized = Decimal("0")

        for pos in positions:
            asset = self.db.query(Asset).filter(Asset.id == pos.asset_id).first()
            if asset:
                # Get current price
                latest_tick = self.db.query(PriceTick).filter(
                    PriceTick.asset_id == asset.id
                ).order_by(PriceTick.timestamp.desc()).first()

                current_price = float(latest_tick.price) if latest_tick else float(pos.current_price)
                market_value = float(pos.quantity) * current_price
                unrealized = market_value - float(pos.quantity) * float(pos.average_entry_price)
                total_unrealized += Decimal(str(unrealized))

                position_details.append({
                    "asset_symbol": asset.symbol,
                    "asset_name": asset.name,
                    "quantity": float(pos.quantity),
                    "avg_entry_price": float(pos.average_entry_price),
                    "current_price": current_price,
                    "market_value": market_value,
                    "unrealized_pnl": unrealized,
                    "unrealized_pnl_pct": (unrealized / (float(pos.quantity) * float(pos.average_entry_price))) * 100 if pos.average_entry_price > 0 else 0,
                })

        # Update account unrealized PnL
        account.unrealized_pnl = total_unrealized
        account.equity = account.cash_balance + total_unrealized
        self.db.commit()

        return {
            "id": account.id,
            "name": account.name,
            "initial_balance": float(account.initial_balance),
            "cash_balance": float(account.cash_balance),
            "equity": float(account.equity),
            "realized_pnl": float(account.realized_pnl),
            "unrealized_pnl": float(account.unrealized_pnl),
            "total_pnl": float(account.realized_pnl + account.unrealized_pnl),
            "total_return_pct": float((account.equity - account.initial_balance) / account.initial_balance * 100),
            "total_fees_paid": float(account.total_fees_paid),
            "positions": position_details,
            "position_count": len(position_details),
        }

    def place_order(
        self,
        account_id: int,
        symbol: str,
        side: OrderSide,
        quantity: float,
        order_type: OrderType = OrderType.MARKET,
        price: Optional[float] = None,
        trading_fee: Optional[float] = None,
        slippage: Optional[float] = None,
    ) -> PaperOrder:
        """Place a simulated market or limit order."""
        account = self.get_account(account_id)
        if not account:
            raise ValueError("Account not found")

        asset = self.db.query(Asset).filter(Asset.symbol == symbol).first()
        if not asset:
            raise ValueError(f"Asset {symbol} not found")

        # Get current market price
        latest_tick = self.db.query(PriceTick).filter(
            PriceTick.asset_id == asset.id
        ).order_by(PriceTick.timestamp.desc()).first()

        if not latest_tick:
            # Try to fetch fresh price
            prices = self.market_data.fetch_current_prices([symbol])
            if prices and "data" in prices and symbol in prices["data"]:
                market_price = prices["data"][symbol]["price"]
            else:
                raise ValueError(f"No price data available for {symbol}")
        else:
            market_price = float(latest_tick.price)

        fee_rate = trading_fee or settings.default_trading_fee
        slippage_rate = slippage or settings.default_slippage

        # Determine execution price
        if order_type == OrderType.MARKET:
            if side == OrderSide.BUY:
                exec_price = market_price * (1 + slippage_rate)
            else:
                exec_price = market_price * (1 - slippage_rate)
        else:
            # Limit order - check if price is favorable
            if side == OrderSide.BUY and price >= market_price:
                exec_price = market_price * (1 + slippage_rate)
            elif side == OrderSide.SELL and price <= market_price:
                exec_price = market_price * (1 - slippage_rate)
            else:
                # Limit price not reached - order stays pending
                exec_price = price

        order = PaperOrder(
            account_id=account_id,
            asset_id=asset.id,
            side=side,
            order_type=order_type,
            status=OrderStatus.PENDING,
            quantity=Decimal(str(quantity)),
            price=Decimal(str(price)) if price else None,
            is_simulated=True,
            notes=f"SIMULATED ORDER - {order_type.value} {side.value} {quantity} {symbol} @ {exec_price}",
        )

        # Validate and execute
        if order_type == OrderType.MARKET:
            if side == OrderSide.BUY:
                cost = Decimal(str(exec_price)) * order.quantity * (Decimal("1") + Decimal(str(fee_rate)))
                if account.cash_balance < cost:
                    order.status = OrderStatus.REJECTED
                    order.notes += " - REJECTED: Insufficient funds"
                    self.db.add(order)
                    self.db.commit()
                    return order

                # Execute buy
                order.filled_quantity = order.quantity
                order.filled_price = Decimal(str(exec_price))
                order.fee = cost - (Decimal(str(exec_price)) * order.quantity)
                order.slippage = Decimal(str(slippage_rate))
                order.status = OrderStatus.FILLED
                order.filled_at = datetime.utcnow()

                # Update account
                account.cash_balance -= cost
                account.total_fees_paid += order.fee

                # Update or create position
                position = self.db.query(PaperPosition).filter(
                    PaperPosition.account_id == account_id,
                    PaperPosition.asset_id == asset.id
                ).first()

                if position:
                    # Average up/down
                    total_qty = position.quantity + order.quantity
                    total_cost = (position.quantity * position.average_entry_price) + (order.quantity * order.filled_price)
                    position.average_entry_price = total_cost / total_qty
                    position.quantity = total_qty
                else:
                    position = PaperPosition(
                        account_id=account_id,
                        asset_id=asset.id,
                        quantity=order.quantity,
                        average_entry_price=order.filled_price,
                        current_price=order.filled_price,
                    )
                    self.db.add(position)

            else:  # SELL
                position = self.db.query(PaperPosition).filter(
                    PaperPosition.account_id == account_id,
                    PaperPosition.asset_id == asset.id
                ).first()

                if not position or position.quantity < order.quantity:
                    order.status = OrderStatus.REJECTED
                    order.notes += " - REJECTED: Insufficient holdings"
                    self.db.add(order)
                    self.db.commit()
                    return order

                # Execute sell
                proceeds = Decimal(str(exec_price)) * order.quantity
                fee = proceeds * Decimal(str(fee_rate))
                net_proceeds = proceeds - fee

                order.filled_quantity = order.quantity
                order.filled_price = Decimal(str(exec_price))
                order.fee = fee
                order.slippage = Decimal(str(slippage_rate))
                order.status = OrderStatus.FILLED
                order.filled_at = datetime.utcnow()

                # Calculate realized PnL
                entry_cost = position.average_entry_price * order.quantity
                realized_pnl = net_proceeds - entry_cost

                # Update account
                account.cash_balance += net_proceeds
                account.realized_pnl += realized_pnl
                account.total_fees_paid += fee

                # Update position
                position.quantity -= order.quantity
                position.realized_pnl += realized_pnl

                if position.quantity == 0:
                    self.db.delete(position)

        else:  # LIMIT order - would need order book matching in real implementation
            order.status = OrderStatus.PENDING
            order.notes += " - LIMIT ORDER (not yet filled in simulation)"

        self.db.add(order)
        self.db.commit()
        self.db.refresh(order)

        # Update account equity
        self._update_account_equity(account_id)

        return order

    def cancel_order(self, order_id: int) -> bool:
        """Cancel a pending order."""
        order = self.db.query(PaperOrder).filter(PaperOrder.id == order_id).first()
        if not order:
            return False

        if order.status != OrderStatus.PENDING:
            return False

        order.status = OrderStatus.CANCELLED
        order.cancelled_at = datetime.utcnow()
        self.db.commit()
        return True

    def get_orders(self, account_id: int, status: Optional[OrderStatus] = None) -> List[PaperOrder]:
        """Get orders for an account."""
        query = self.db.query(PaperOrder).filter(PaperOrder.account_id == account_id)
        if status:
            query = query.filter(PaperOrder.status == status)
        return query.order_by(PaperOrder.created_at.desc()).all()

    def get_positions(self, account_id: int) -> List[PaperPosition]:
        """Get open positions for an account."""
        return self.db.query(PaperPosition).filter(
            PaperPosition.account_id == account_id,
            PaperPosition.quantity > 0
        ).all()

    def _update_account_equity(self, account_id: int):
        """Update account equity based on current prices."""
        account = self.get_account(account_id)
        if not account:
            return

        positions = self.get_positions(account_id)
        total_unrealized = Decimal("0")

        for pos in positions:
            latest_tick = self.db.query(PriceTick).filter(
                PriceTick.asset_id == pos.asset_id
            ).order_by(PriceTick.timestamp.desc()).first()

            if latest_tick:
                current_price = latest_tick.price
                pos.current_price = current_price
                unrealized = (current_price - pos.average_entry_price) * pos.quantity
                pos.unrealized_pnl = unrealized
                total_unrealized += unrealized

        account.unrealized_pnl = total_unrealized
        account.equity = account.cash_balance + total_unrealized
        account.updated_at = datetime.utcnow()
        self.db.commit()

    def export_trades_csv(self, account_id: int) -> str:
        """Export order history as CSV."""
        import pandas as pd

        orders = self.get_orders(account_id)
        filled_orders = [o for o in orders if o.status == OrderStatus.FILLED]

        if not filled_orders:
            return "No filled orders found"

        df = pd.DataFrame([{
            "order_id": o.id,
            "timestamp": o.filled_at or o.created_at,
            "symbol": self.db.query(Asset).filter(Asset.id == o.asset_id).first().symbol if self.db.query(Asset).filter(Asset.id == o.asset_id).first() else "UNKNOWN",
            "side": o.side.value,
            "type": o.order_type.value,
            "quantity": float(o.filled_quantity),
            "price": float(o.filled_price) if o.filled_price else None,
            "fee": float(o.fee),
            "slippage": float(o.slippage),
            "status": o.status.value,
            "notes": o.notes,
        } for o in filled_orders])

        return df.to_csv(index=False)

    def export_account_json(self, account_id: int) -> str:
        """Export complete account state as JSON."""
        summary = self.get_account_summary(account_id)
        orders = self.get_orders(account_id)

        summary["order_history"] = [{
            "order_id": o.id,
            "timestamp": o.created_at.isoformat(),
            "filled_at": o.filled_at.isoformat() if o.filled_at else None,
            "symbol": self.db.query(Asset).filter(Asset.id == o.asset_id).first().symbol if self.db.query(Asset).filter(Asset.id == o.asset_id).first() else "UNKNOWN",
            "side": o.side.value,
            "type": o.order_type.value,
            "quantity": float(o.quantity),
            "filled_quantity": float(o.filled_quantity),
            "price": float(o.price) if o.price else None,
            "filled_price": float(o.filled_price) if o.filled_price else None,
            "fee": float(o.fee),
            "slippage": float(o.slippage),
            "status": o.status.value,
            "notes": o.notes,
        } for o in orders]

        return json.dumps(summary, indent=2, default=str)
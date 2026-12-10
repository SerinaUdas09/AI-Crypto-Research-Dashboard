"""Paper trading API routes."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.paper_trading import PaperTradingService
from app.models.paper_trading import PaperAccount, PaperOrder, PaperPosition, OrderSide, OrderType, OrderStatus

router = APIRouter(prefix="/paper-trading", tags=["Paper Trading"])


class CreateAccountRequest(BaseModel):
    name: str = "Main Account"
    initial_balance: float = 10000.0


class PlaceOrderRequest(BaseModel):
    symbol: str
    side: OrderSide
    quantity: float
    order_type: OrderType = OrderType.MARKET
    price: Optional[float] = None
    trading_fee: Optional[float] = None
    slippage: Optional[float] = None


class AccountResponse(BaseModel):
    id: int
    name: str
    initial_balance: float
    cash_balance: float
    equity: float
    realized_pnl: float
    unrealized_pnl: float
    total_pnl: float
    total_return_pct: float
    total_fees_paid: float
    positions: List[dict]
    position_count: int


class OrderResponse(BaseModel):
    id: int
    account_id: int
    symbol: str
    side: str
    order_type: str
    status: str
    quantity: float
    filled_quantity: float
    price: Optional[float] = None
    filled_price: Optional[float] = None
    fee: float
    slippage: float
    is_simulated: bool
    notes: Optional[str] = None
    created_at: str
    filled_at: Optional[str] = None


class PositionResponse(BaseModel):
    id: int
    account_id: int
    symbol: str
    quantity: float
    average_entry_price: float
    current_price: float
    unrealized_pnl: float
    realized_pnl: float
    opened_at: str


@router.post("/accounts", response_model=AccountResponse)
async def create_account(request: CreateAccountRequest, db: Session = Depends(get_db)):
    """Create a new paper trading account."""
    service = PaperTradingService(db)
    account = service.create_account(request.name, request.initial_balance)
    return service.get_account_summary(account.id)


@router.get("/accounts", response_model=List[AccountResponse])
async def get_accounts(db: Session = Depends(get_db)):
    """Get all paper trading accounts."""
    service = PaperTradingService(db)
    accounts = db.query(PaperAccount).filter(PaperAccount.is_active == True).all()
    return [service.get_account_summary(a.id) for a in accounts]


@router.get("/accounts/{account_id}", response_model=AccountResponse)
async def get_account(account_id: int, db: Session = Depends(get_db)):
    """Get account summary."""
    service = PaperTradingService(db)
    return service.get_account_summary(account_id)


@router.post("/accounts/{account_id}/reset", response_model=AccountResponse)
async def reset_account(account_id: int, db: Session = Depends(get_db)):
    """Reset account to initial state."""
    service = PaperTradingService(db)
    service.reset_account(account_id)
    return service.get_account_summary(account_id)


@router.post("/accounts/{account_id}/orders", response_model=OrderResponse)
async def place_order(account_id: int, request: PlaceOrderRequest, db: Session = Depends(get_db)):
    """Place a simulated order."""
    service = PaperTradingService(db)
    order = service.place_order(
        account_id=account_id,
        symbol=request.symbol.upper(),
        side=request.side,
        quantity=request.quantity,
        order_type=request.order_type,
        price=request.price,
        trading_fee=request.trading_fee,
        slippage=request.slippage,
    )

    asset = db.query(PaperTradingService).query.__self__.db.query(
        __import__('app.models.market_data', fromlist=['Asset']).Asset
    ).filter(
        __import__('app.models.market_data', fromlist=['Asset']).Asset.id == order.asset_id
    ).first()

    return OrderResponse(
        id=order.id,
        account_id=order.account_id,
        symbol=asset.symbol if asset else "UNKNOWN",
        side=order.side.value,
        order_type=order.order_type.value,
        status=order.status.value,
        quantity=float(order.quantity),
        filled_quantity=float(order.filled_quantity),
        price=float(order.price) if order.price else None,
        filled_price=float(order.filled_price) if order.filled_price else None,
        fee=float(order.fee),
        slippage=float(order.slippage),
        is_simulated=order.is_simulated,
        notes=order.notes,
        created_at=order.created_at.isoformat(),
        filled_at=order.filled_at.isoformat() if order.filled_at else None,
    )


@router.get("/accounts/{account_id}/orders", response_model=List[OrderResponse])
async def get_orders(
    account_id: int,
    status: Optional[OrderStatus] = None,
    db: Session = Depends(get_db),
):
    """Get orders for an account."""
    service = PaperTradingService(db)
    orders = service.get_orders(account_id, status)

    results = []
    for order in orders:
        asset = db.query(__import__('app.models.market_data', fromlist=['Asset']).Asset).filter(
            __import__('app.models.market_data', fromlist=['Asset']).Asset.id == order.asset_id
        ).first()
        results.append(OrderResponse(
            id=order.id,
            account_id=order.account_id,
            symbol=asset.symbol if asset else "UNKNOWN",
            side=order.side.value,
            order_type=order.order_type.value,
            status=order.status.value,
            quantity=float(order.quantity),
            filled_quantity=float(order.filled_quantity),
            price=float(order.price) if order.price else None,
            filled_price=float(order.filled_price) if order.filled_price else None,
            fee=float(order.fee),
            slippage=float(order.slippage),
            is_simulated=order.is_simulated,
            notes=order.notes,
            created_at=order.created_at.isoformat(),
            filled_at=order.filled_at.isoformat() if order.filled_at else None,
        ))
    return results


@router.delete("/orders/{order_id}")
async def cancel_order(order_id: int, db: Session = Depends(get_db)):
    """Cancel a pending order."""
    service = PaperTradingService(db)
    success = service.cancel_order(order_id)
    if not success:
        raise HTTPException(status_code=400, detail="Order not found or cannot be cancelled")
    return {"success": True}


@router.get("/accounts/{account_id}/positions", response_model=List[PositionResponse])
async def get_positions(account_id: int, db: Session = Depends(get_db)):
    """Get open positions for an account."""
    service = PaperTradingService(db)
    positions = service.get_positions(account_id)

    results = []
    for pos in positions:
        asset = db.query(__import__('app.models.market_data', fromlist=['Asset']).Asset).filter(
            __import__('app.models.market_data', fromlist=['Asset']).Asset.id == pos.asset_id
        ).first()
        results.append(PositionResponse(
            id=pos.id,
            account_id=pos.account_id,
            symbol=asset.symbol if asset else "UNKNOWN",
            quantity=float(pos.quantity),
            average_entry_price=float(pos.average_entry_price),
            current_price=float(pos.current_price),
            unrealized_pnl=float(pos.unrealized_pnl),
            realized_pnl=float(pos.realized_pnl),
            opened_at=pos.opened_at.isoformat(),
        ))
    return results


@router.get("/accounts/{account_id}/export/csv")
async def export_trades_csv(account_id: int, db: Session = Depends(get_db)):
    """Export trade history as CSV."""
    service = PaperTradingService(db)
    csv_data = service.export_trades_csv(account_id)

    from fastapi.responses import Response
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=paper_trades_{account_id}.csv"},
    )


@router.get("/accounts/{account_id}/export/json")
async def export_account_json(account_id: int, db: Session = Depends(get_db)):
    """Export complete account state as JSON."""
    service = PaperTradingService(db)
    json_data = service.export_account_json(account_id)

    from fastapi.responses import Response
    return Response(
        content=json_data,
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename=paper_account_{account_id}.json"},
    )


@router.get("/fees")
async def get_fee_structure():
    """Get current fee and slippage defaults."""
    from app.core.config import settings
    return {
        "default_trading_fee": settings.default_trading_fee,
        "default_slippage": settings.default_slippage,
        "description": "Trading fee is applied as percentage of trade value. Slippage simulates market impact.",
    }
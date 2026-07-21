from datetime import date, datetime
from decimal import Decimal
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models.users import UserRole
from app.models.transactions import Transaction, TransactionItemType
from app.models.repairs import RepairTicket, RepairStatus
from app.models.inventory import InventoryItem
from app.models.cash_register import CashRegisterLog, RegisterStatus
from app.schemas.dashboard import DashboardMetrics

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/metrics", response_model=DashboardMetrics)
async def get_dashboard_metrics(
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    today = date.today()
    start_dt = datetime.combine(today, datetime.min.time())
    end_dt = datetime.combine(today, datetime.max.time())

    # 1. Gross Revenue & Total Transactions Today
    txn_result = await db.execute(
        select(
            func.coalesce(func.sum(Transaction.total_amount), 0).label("gross"),
            func.count(Transaction.id).label("count")
        ).where(Transaction.created_at.between(start_dt, end_dt))
    )
    txn_data = txn_result.one()
    gross_revenue_today = Decimal(str(txn_data.gross))
    total_transactions_today = txn_data.count

    # 2. Net Profit Today
    # Profit = Revenue - Cost of Goods Sold (COGS)
    # COGS = Sum of (cost_price * quantity) for all items in today's transactions
    items_result = await db.execute(
        select(
            func.coalesce(func.sum(Transaction.total_amount), 0).label("revenue")
        ).where(Transaction.created_at.between(start_dt, end_dt))
    )
    # For a precise net profit, we should look at transaction_items
    from app.models.transactions import TransactionItem
    cogs_result = await db.execute(
        select(func.coalesce(func.sum(TransactionItem.cost_price * TransactionItem.quantity), 0))
        .join(Transaction)
        .where(Transaction.created_at.between(start_dt, end_dt))
    )
    cogs_today = Decimal(str(cogs_result.scalar()))
    net_profit_today = gross_revenue_today - cogs_today

    # 3. Cash in Drawer (Sum of opening cash + cash transactions from all OPEN sessions)
    active_sessions_result = await db.execute(
        select(CashRegisterLog).where(CashRegisterLog.status == RegisterStatus.open)
    )
    active_sessions = active_sessions_result.scalars().all()
    cash_in_drawer = Decimal("0")
    for session in active_sessions:
        cash_in_drawer += session.opening_cash
        # add cash sales for this session
        session_sales_result = await db.execute(
            select(func.coalesce(func.sum(Transaction.total_amount), 0))
            .where(
                Transaction.register_session_id == session.id,
                Transaction.payment_method == "cash"
            )
        )
        cash_in_drawer += Decimal(str(session_sales_result.scalar()))

    # 4. Open Repairs by Status
    repairs_result = await db.execute(
        select(RepairTicket.current_status, func.count(RepairTicket.id))
        .where(RepairTicket.current_status.in_([
            RepairStatus.received, RepairStatus.diagnosed, RepairStatus.awaiting_parts,
            RepairStatus.in_progress, RepairStatus.testing, RepairStatus.ready
        ]))
        .group_by(RepairTicket.current_status)
    )
    open_repairs_by_status = {s.value: 0 for s in RepairStatus if s not in [RepairStatus.collected, RepairStatus.unrepairable]}
    for status_val, count in repairs_result.all():
        open_repairs_by_status[status_val.value] = count
    total_open_repairs = sum(open_repairs_by_status.values())

    # 5. Low Stock Alerts
    low_stock_result = await db.execute(
        select(InventoryItem)
        .where(
            InventoryItem.is_active == True,
            InventoryItem.stock_quantity <= InventoryItem.low_stock_threshold
        )
        .order_by(InventoryItem.stock_quantity)
        .limit(10)
    )
    low_stock_items = [
        {
            "id": i.id,
            "item_name": i.item_name,
            "item_type": i.item_type.value,
            "stock_quantity": i.stock_quantity,
            "allocated_quantity": i.allocated_quantity,
            "low_stock_threshold": i.low_stock_threshold,
        }
        for i in low_stock_result.scalars().all()
    ]

    # 6. Recent Transactions
    recent_txn_result = await db.execute(
        select(Transaction)
        .options(selectinload(Transaction.customer))
        .order_by(Transaction.created_at.desc())
        .limit(5)
    )
    recent_transactions = [
        {
            "id": t.id,
            "invoice_number": t.invoice_number,
            "transaction_type": t.transaction_type.value,
            "total_amount": t.total_amount,
            "customer_name": t.customer.full_name if t.customer else "Walk-in",
            "created_at": t.created_at.isoformat(),
        }
        for t in recent_txn_result.scalars().all()
    ]

    return {
        "gross_revenue_today": gross_revenue_today,
        "net_profit_today": net_profit_today,
        "cash_in_drawer": cash_in_drawer,
        "total_transactions_today": total_transactions_today,
        "open_repairs_by_status": open_repairs_by_status,
        "total_open_repairs": total_open_repairs,
        "low_stock_alerts": low_stock_items,
        "recent_transactions": recent_transactions,
    }

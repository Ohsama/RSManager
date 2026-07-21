from typing import Optional
from datetime import datetime, date
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from app.models.cash_register import CashRegisterLog, RegisterStatus
from app.models.transactions import Transaction, PaymentMethod
from app.core.config import settings


async def open_register(db: AsyncSession, user_id: int, opening_cash: Decimal) -> CashRegisterLog:
    # Check no open session exists
    existing = await db.execute(
        select(CashRegisterLog).where(
            CashRegisterLog.user_id == user_id,
            CashRegisterLog.status == RegisterStatus.open,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A register session is already open. Close it before opening a new one.",
        )
    session = CashRegisterLog(
        user_id=user_id,
        opening_cash=opening_cash,
        status=RegisterStatus.open,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


async def close_register(
    db: AsyncSession, session_id: int, user_id: int, actual_cash: Decimal, notes: str = None
) -> CashRegisterLog:
    result = await db.execute(
        select(CashRegisterLog).where(CashRegisterLog.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Register session not found")
    if session.user_id != user_id:
        raise HTTPException(status_code=403, detail="This session belongs to another user")
    if session.status == RegisterStatus.closed:
        raise HTTPException(status_code=400, detail="Session is already closed")

    # Calculate expected cash: opening + all cash sales during this session
    cash_sales_result = await db.execute(
        select(func.coalesce(func.sum(Transaction.total_amount), 0)).where(
            Transaction.register_session_id == session_id,
            Transaction.payment_method == PaymentMethod.cash,
        )
    )
    cash_sales = cash_sales_result.scalar() or Decimal("0")
    expected = session.opening_cash + Decimal(str(cash_sales))

    discrepancy = actual_cash - expected
    session.expected_closing_cash = expected
    session.actual_closing_cash = actual_cash
    session.discrepancy = discrepancy
    session.discrepancy_flag = abs(discrepancy) > Decimal(str(settings.LOW_STOCK_DISCREPANCY_THRESHOLD))
    session.closing_time = datetime.utcnow()
    session.status = RegisterStatus.closed
    session.notes = notes
    await db.commit()
    await db.refresh(session)
    return session


async def get_active_session(db: AsyncSession, user_id: int) -> Optional[CashRegisterLog]:
    result = await db.execute(
        select(CashRegisterLog).where(
            CashRegisterLog.user_id == user_id,
            CashRegisterLog.status == RegisterStatus.open,
        )
    )
    return result.scalar_one_or_none()


async def get_daily_summary(db: AsyncSession, target_date: date = None) -> dict:
    if not target_date:
        target_date = date.today()
    start = datetime.combine(target_date, datetime.min.time())
    end = datetime.combine(target_date, datetime.max.time())

    txn_result = await db.execute(
        select(
            func.coalesce(func.sum(Transaction.total_amount), 0).label("gross_revenue"),
            func.count(Transaction.id).label("count"),
        ).where(Transaction.created_at.between(start, end))
    )
    row = txn_result.one()
    gross_revenue = Decimal(str(row.gross_revenue))

    return {
        "date": target_date.isoformat(),
        "gross_revenue": gross_revenue,
        "total_transactions": row.count,
    }


async def get_sessions(db: AsyncSession, limit: int = 30) -> list:
    result = await db.execute(
        select(CashRegisterLog).order_by(CashRegisterLog.created_at.desc()).limit(limit)
    )
    return result.scalars().all()

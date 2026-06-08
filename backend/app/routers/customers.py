from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.customers import Customer
from app.models.repairs import RepairTicket
from app.models.transactions import Transaction
from app.schemas.customers import CustomerCreate, CustomerUpdate, CustomerResponse

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.get("", response_model=List[CustomerResponse])
async def list_customers(
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    query = select(Customer).order_by(Customer.full_name)
    if search:
        from sqlalchemy import or_
        query = query.where(
            or_(Customer.full_name.ilike(f"%{search}%"), Customer.phone.ilike(f"%{search}%"))
        )
    result = await db.execute(query)
    return result.scalars().all()


@router.post("", response_model=CustomerResponse, status_code=201)
async def create_customer(
    data: CustomerCreate, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)
):
    customer = Customer(**data.model_dump())
    db.add(customer)
    await db.commit()
    await db.refresh(customer)
    return customer


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer(
    customer_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)
):
    result = await db.execute(select(Customer).where(Customer.id == customer_id))
    customer = result.scalar_one_or_none()
    if not customer:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.put("/{customer_id}", response_model=CustomerResponse)
async def update_customer(
    customer_id: int,
    data: CustomerUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    result = await db.execute(select(Customer).where(Customer.id == customer_id))
    customer = result.scalar_one_or_none()
    if not customer:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Customer not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(customer, field, value)
    await db.commit()
    await db.refresh(customer)
    return customer


@router.get("/{customer_id}/history")
async def customer_history(
    customer_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)
):
    tickets_result = await db.execute(
        select(RepairTicket)
        .where(RepairTicket.customer_id == customer_id)
        .order_by(RepairTicket.created_at.desc())
        .limit(20)
    )
    tickets = tickets_result.scalars().all()

    txn_result = await db.execute(
        select(Transaction)
        .options(selectinload(Transaction.items))
        .where(Transaction.customer_id == customer_id)
        .order_by(Transaction.created_at.desc())
        .limit(20)
    )
    transactions = txn_result.scalars().all()

    return {
        "repairs": [
            {
                "id": t.id,
                "ticket_number": t.ticket_number,
                "device": f"{t.device_brand} {t.device_model}",
                "status": t.current_status.value,
                "reported_fault": t.reported_fault,
                "actual_service_fee": float(t.actual_service_fee) if t.actual_service_fee else None,
                "created_at": t.created_at.isoformat(),
            }
            for t in tickets
        ],
        "transactions": [
            {
                "id": t.id,
                "invoice_number": t.invoice_number,
                "type": t.transaction_type.value,
                "total_amount": float(t.total_amount),
                "created_at": t.created_at.isoformat(),
            }
            for t in transactions
        ],
    }

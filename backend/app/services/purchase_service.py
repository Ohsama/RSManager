import random
import string
from datetime import datetime
from typing import List, Optional
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.suppliers import Supplier, PurchaseOrder, PurchaseItem, PurchaseStatus
from app.models.inventory import InventoryItem
from app.schemas.suppliers import SupplierCreate, SupplierUpdate, PurchaseOrderCreate


def generate_purchase_number() -> str:
    date_str = datetime.now().strftime("%Y%m%d")
    suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=5))
    return f"PUR-{date_str}-{suffix}"


async def get_all_suppliers(db: AsyncSession, search: Optional[str] = None) -> List[Supplier]:
    query = select(Supplier).where(Supplier.is_active == True).order_by(Supplier.name.asc())
    if search:
        query = query.where(Supplier.name.ilike(f"%{search}%"))
    result = await db.execute(query)
    return result.scalars().all()


async def get_supplier_by_id(db: AsyncSession, supplier_id: int) -> Supplier:
    result = await db.execute(select(Supplier).where(Supplier.id == supplier_id))
    supplier = result.scalar_one_or_none()
    if not supplier:
        raise HTTPException(status_code=404, detail=f"Supplier {supplier_id} not found")
    return supplier


async def create_supplier(db: AsyncSession, data: SupplierCreate) -> Supplier:
    supplier = Supplier(
        name=data.name,
        contact_name=data.contact_name,
        phone=data.phone,
        email=data.email,
        address=data.address,
    )
    db.add(supplier)
    await db.commit()
    await db.refresh(supplier)
    return supplier


async def update_supplier(db: AsyncSession, supplier_id: int, data: SupplierUpdate) -> Supplier:
    supplier = await get_supplier_by_id(db, supplier_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(supplier, field, value)
    await db.commit()
    await db.refresh(supplier)
    return supplier


async def delete_supplier(db: AsyncSession, supplier_id: int) -> Supplier:
    supplier = await get_supplier_by_id(db, supplier_id)
    supplier.is_active = False
    await db.commit()
    await db.refresh(supplier)
    return supplier


async def create_purchase_order(db: AsyncSession, data: PurchaseOrderCreate) -> PurchaseOrder:
    # Verify supplier exists
    await get_supplier_by_id(db, data.supplier_id)

    if not data.items:
        raise HTTPException(status_code=400, detail="Purchase order must contain at least one item")

    # Generate total amount
    total_amount = Decimal(0.0)
    for item in data.items:
        total_amount += Decimal(item.quantity) * Decimal(item.cost_price)

    purchase_order = PurchaseOrder(
        purchase_number=generate_purchase_number(),
        supplier_id=data.supplier_id,
        total_amount=total_amount,
        status=PurchaseStatus.completed,  # Directly completed for local stock in
        notes=data.notes,
    )
    db.add(purchase_order)
    await db.flush()  # Get purchase_order.id

    # Add items and update inventory stock and cost price
    for item_data in data.items:
        # Load inventory item
        result = await db.execute(
            select(InventoryItem).where(InventoryItem.id == item_data.inventory_item_id)
        )
        inv_item = result.scalar_one_or_none()
        if not inv_item:
            raise HTTPException(
                status_code=404, 
                detail=f"Inventory item ID {item_data.inventory_item_id} not found"
            )

        # Update inventory
        inv_item.stock_quantity += item_data.quantity
        inv_item.cost_price = item_data.cost_price

        # Save PurchaseItem
        purchase_item = PurchaseItem(
            purchase_order_id=purchase_order.id,
            inventory_item_id=item_data.inventory_item_id,
            quantity=item_data.quantity,
            cost_price=item_data.cost_price,
        )
        db.add(purchase_item)

    await db.commit()
    
    # Re-fetch the full order with all relationships
    return await get_purchase_by_id(db, purchase_order.id)


async def get_all_purchases(db: AsyncSession, supplier_id: Optional[int] = None) -> List[PurchaseOrder]:
    query = (
        select(PurchaseOrder)
        .options(
            selectinload(PurchaseOrder.supplier),
            selectinload(PurchaseOrder.items).selectinload(PurchaseItem.inventory_item)
        )
        .order_by(PurchaseOrder.created_at.desc())
    )
    if supplier_id:
        query = query.where(PurchaseOrder.supplier_id == supplier_id)
    result = await db.execute(query)
    return result.scalars().all()


async def get_purchase_by_id(db: AsyncSession, purchase_id: int) -> PurchaseOrder:
    result = await db.execute(
        select(PurchaseOrder)
        .options(
            selectinload(PurchaseOrder.supplier),
            selectinload(PurchaseOrder.items).selectinload(PurchaseItem.inventory_item)
        )
        .where(PurchaseOrder.id == purchase_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail=f"Purchase order {purchase_id} not found")
    return order

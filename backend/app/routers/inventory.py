from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, get_current_user_or_token_param
from app.models.users import UserRole
from app.models.inventory import ItemType
from app.schemas.inventory import InventoryItemCreate, InventoryItemUpdate, InventoryItemResponse, StockAdjustment
from app.services import inventory_service

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("", response_model=List[InventoryItemResponse])
async def list_items(
    item_type: Optional[ItemType] = None,
    search: Optional[str] = Query(None),
    include_inactive: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    items = await inventory_service.get_all_items(db, item_type=item_type, search=search, include_inactive=include_inactive)
    return [InventoryItemResponse.from_orm_with_computed(i) for i in items]


@router.get("/search", response_model=List[InventoryItemResponse])
async def search_inventory(
    q: str = Query(..., min_length=1),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    items = await inventory_service.search_items(db, q)
    return [InventoryItemResponse.from_orm_with_computed(i) for i in items]


@router.get("/low-stock", response_model=List[InventoryItemResponse])
async def low_stock_items(db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    items = await inventory_service.get_low_stock_items(db)
    return [InventoryItemResponse.from_orm_with_computed(i) for i in items]


@router.post("", response_model=InventoryItemResponse, status_code=201)
async def create_item(
    data: InventoryItemCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    item = await inventory_service.create_item(db, data)
    return InventoryItemResponse.from_orm_with_computed(item)


@router.get("/{item_id}", response_model=InventoryItemResponse)
async def get_item(item_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    item = await inventory_service.get_item_by_id(db, item_id)
    return InventoryItemResponse.from_orm_with_computed(item)


@router.put("/{item_id}", response_model=InventoryItemResponse)
async def update_item(
    item_id: int,
    data: InventoryItemUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    item = await inventory_service.update_item(db, item_id, data)
    return InventoryItemResponse.from_orm_with_computed(item)


@router.delete("/{item_id}", status_code=204)
async def delete_item(item_id: int, db: AsyncSession = Depends(get_db), _=Depends(require_roles(UserRole.owner, UserRole.manager))):
    await inventory_service.delete_item(db, item_id)


@router.post("/{item_id}/adjust-stock", response_model=InventoryItemResponse)
async def adjust_stock(
    item_id: int,
    data: StockAdjustment,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    item = await inventory_service.adjust_stock(db, item_id, data.quantity_delta, data.reason or "")
    return InventoryItemResponse.from_orm_with_computed(item)


@router.get("/{item_id}/barcode/pdf")
async def get_barcode_pdf(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user_or_token_param)
):
    item = await inventory_service.get_item_by_id(db, item_id)
    from app.services import receipt_service
    pdf_bytes = await receipt_service.generate_barcode_pdf(item)
    from fastapi.responses import StreamingResponse
    import io
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename=barcode_{item.barcode}.pdf"
        }
    )


@router.get("/{item_id}/history")
async def get_item_history(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user)
):
    item = await inventory_service.get_item_by_id(db, item_id)
    
    from app.models.suppliers import PurchaseItem, PurchaseOrder, Supplier
    from sqlalchemy import select
    
    p_result = await db.execute(
        select(PurchaseItem, PurchaseOrder, Supplier)
        .join(PurchaseOrder, PurchaseItem.purchase_order_id == PurchaseOrder.id)
        .join(Supplier, PurchaseOrder.supplier_id == Supplier.id)
        .where(PurchaseItem.inventory_item_id == item_id)
        .order_by(PurchaseOrder.created_at.desc())
    )
    purchases_list = []
    for p_item, p_order, supplier in p_result:
        purchases_list.append({
            "type": "purchase",
            "date": p_order.created_at.isoformat(),
            "quantity": p_item.quantity,
            "price": float(p_item.cost_price),
            "purchase_number": p_order.purchase_number,
            "supplier_name": supplier.name
        })
        
    from app.models.transactions import TransactionItem, Transaction
    s_result = await db.execute(
        select(TransactionItem, Transaction)
        .join(Transaction, TransactionItem.transaction_id == Transaction.id)
        .where(TransactionItem.inventory_item_id == item_id)
        .order_by(Transaction.created_at.desc())
    )
    sales_list = []
    for s_item, transaction in s_result:
        sales_list.append({
            "type": "sale",
            "date": transaction.created_at.isoformat(),
            "quantity": s_item.quantity,
            "price": float(s_item.unit_price),
            "invoice_number": transaction.invoice_number
        })

    from app.models.repairs import RepairPartUsed, RepairTicket
    r_result = await db.execute(
        select(RepairPartUsed, RepairTicket)
        .join(RepairTicket, RepairPartUsed.ticket_id == RepairTicket.id)
        .where(RepairPartUsed.inventory_item_id == item_id)
        .order_by(RepairPartUsed.created_at.desc())
    )
    repairs_list = []
    for r_item, ticket in r_result:
        repairs_list.append({
            "type": "repair",
            "date": r_item.created_at.isoformat(),
            "quantity": r_item.quantity,
            "price": float(r_item.cost_price_at_time),
            "ticket_number": ticket.ticket_number
        })

    combined_history = purchases_list + sales_list + repairs_list
    combined_history.sort(key=lambda x: x["date"], reverse=True)

    return {
        "item_id": item.id,
        "item_name": item.item_name,
        "brand": item.brand,
        "barcode": item.barcode,
        "imei_serial": item.imei_serial,
        "stock_quantity": item.stock_quantity,
        "allocated_quantity": item.allocated_quantity,
        "history": combined_history
    }

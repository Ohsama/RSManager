from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles, get_current_user_or_token_param
from app.models.users import UserRole
from app.schemas.suppliers import PurchaseOrderCreate, PurchaseOrderResponse
from app.services import purchase_service

# NOTE: No router-level dependency — each endpoint declares its own auth
# so that the PDF endpoint can use ?token= query param auth instead.
router = APIRouter(prefix="/purchases", tags=["Purchases"])


@router.get("", response_model=List[PurchaseOrderResponse])
async def list_purchases(
    supplier_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    orders = await purchase_service.get_all_purchases(db, supplier_id)
    result = []
    for order in orders:
        schema = PurchaseOrderResponse.model_validate(order)
        if order.supplier:
            schema.supplier_name = order.supplier.name
        for p_item in schema.items:
            for db_item in order.items:
                if db_item.id == p_item.id and db_item.inventory_item:
                    p_item.item_name = db_item.inventory_item.item_name
        result.append(schema)
    return result


@router.post("", response_model=PurchaseOrderResponse, status_code=status.HTTP_201_CREATED)
async def create_purchase(
    data: PurchaseOrderCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    order = await purchase_service.create_purchase_order(db, data)
    schema = PurchaseOrderResponse.model_validate(order)
    if order.supplier:
        schema.supplier_name = order.supplier.name
    for p_item in schema.items:
        for db_item in order.items:
            if db_item.id == p_item.id and db_item.inventory_item:
                p_item.item_name = db_item.inventory_item.item_name
    return schema


@router.get("/{purchase_id}", response_model=PurchaseOrderResponse)
async def get_purchase(
    purchase_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    order = await purchase_service.get_purchase_by_id(db, purchase_id)
    schema = PurchaseOrderResponse.model_validate(order)
    if order.supplier:
        schema.supplier_name = order.supplier.name
    for p_item in schema.items:
        for db_item in order.items:
            if db_item.id == p_item.id and db_item.inventory_item:
                p_item.item_name = db_item.inventory_item.item_name
    return schema


@router.get("/{purchase_id}/pdf")
async def get_purchase_pdf(
    purchase_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user_or_token_param),  # Accepts Bearer header OR ?token= param
):
    order = await purchase_service.get_purchase_by_id(db, purchase_id)
    from app.services import receipt_service
    pdf_bytes = await receipt_service.generate_purchase_order_pdf(order)
    from fastapi.responses import StreamingResponse
    import io
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename=purchase_order_{order.purchase_number}.pdf"
        }
    )

from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models.users import UserRole
from app.schemas.suppliers import SupplierCreate, SupplierUpdate, SupplierResponse, PurchaseOrderResponse
from app.services import purchase_service

router = APIRouter(
    prefix="/suppliers",
    tags=["Suppliers"],
    dependencies=[Depends(require_roles(UserRole.owner, UserRole.manager))],
)


@router.get("", response_model=List[SupplierResponse])
async def list_suppliers(
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    return await purchase_service.get_all_suppliers(db, search)


@router.post("", response_model=SupplierResponse, status_code=status.HTTP_201_CREATED)
async def create_supplier(
    data: SupplierCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    return await purchase_service.create_supplier(db, data)


@router.get("/{supplier_id}", response_model=SupplierResponse)
async def get_supplier(
    supplier_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    return await purchase_service.get_supplier_by_id(db, supplier_id)


@router.put("/{supplier_id}", response_model=SupplierResponse)
async def update_supplier(
    supplier_id: int,
    data: SupplierUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    return await purchase_service.update_supplier(db, supplier_id, data)


@router.delete("/{supplier_id}", response_model=SupplierResponse)
async def delete_supplier(
    supplier_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    return await purchase_service.delete_supplier(db, supplier_id)


@router.get("/{supplier_id}/purchases", response_model=List[PurchaseOrderResponse])
async def list_supplier_purchases(
    supplier_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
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

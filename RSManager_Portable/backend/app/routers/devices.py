from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func
from sqlalchemy.orm import selectinload
from typing import List

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models.devices import DeviceBrand, DeviceModel
from app.models.inventory import InventoryItem
from app.models.users import UserRole
from app.schemas.devices import (
    DeviceBrandResponse, DeviceSearchResponse, DeviceModelResponse,
    DeviceBrandCreate, DeviceModelCreate
)
from app.schemas.inventory import InventoryItemResponse

router = APIRouter(prefix="/devices", tags=["Devices"])


@router.get("/brands", response_model=List[DeviceBrandResponse])
async def get_brands(db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    result = await db.execute(
        select(DeviceBrand)
        .options(selectinload(DeviceBrand.models))
        .order_by(DeviceBrand.name)
    )
    return result.scalars().all()


@router.post("/brands", response_model=DeviceBrandResponse, status_code=201)
async def create_brand(
    data: DeviceBrandCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager))
):
    """Create a new device brand"""
    existing = await db.execute(select(DeviceBrand).where(DeviceBrand.name == data.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=f"Brand '{data.name}' already exists")
    brand = DeviceBrand(name=data.name)
    db.add(brand)
    await db.commit()
    await db.refresh(brand)
    # reload with models relationship
    result = await db.execute(
        select(DeviceBrand).options(selectinload(DeviceBrand.models)).where(DeviceBrand.id == brand.id)
    )
    return result.scalar_one()


@router.post("/brands/{brand_id}/models", response_model=DeviceModelResponse, status_code=201)
async def create_model(
    brand_id: int,
    data: DeviceModelCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager))
):
    """Add a new model to a brand"""
    brand_res = await db.execute(select(DeviceBrand).where(DeviceBrand.id == brand_id))
    if not brand_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Brand not found")

    existing = await db.execute(
        select(DeviceModel).where(DeviceModel.brand_id == brand_id, DeviceModel.name == data.name)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=f"Model '{data.name}' already exists for this brand")

    model = DeviceModel(brand_id=brand_id, name=data.name, release_year=data.release_year, specs=data.specs)
    db.add(model)
    await db.commit()
    await db.refresh(model)
    return model


@router.get("/search", response_model=List[DeviceSearchResponse])
async def search_devices(q: str = Query(..., min_length=2), db: AsyncSession = Depends(get_db)):
    """Search for device models globally by name or brand name"""
    stmt = (
        select(DeviceModel, DeviceBrand.name.label('brand_name'))
        .join(DeviceBrand, DeviceModel.brand_id == DeviceBrand.id)
        .where(
            or_(
                DeviceModel.name.ilike(f"%{q}%"),
                DeviceBrand.name.ilike(f"%{q}%")
            )
        )
        .order_by(DeviceBrand.name, DeviceModel.release_year.desc(), DeviceModel.name)
        .limit(30)
    )
    result = await db.execute(stmt)

    responses = []
    for model, brand_name in result.all():
        responses.append({
            "id": model.id,
            "brand_id": model.brand_id,
            "name": model.name,
            "image_url": model.image_url,
            "specs": model.specs,
            "release_year": model.release_year,
            "created_at": model.created_at,
            "brand_name": brand_name
        })
    return responses


@router.get("/barcode/{barcode}", tags=["Repairs"])
async def get_ticket_by_barcode(barcode: str, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    """Lookup a repair ticket by its barcode via the devices router (redirects to repairs)"""
    # This is handled in repairs router — kept for compatibility
    raise HTTPException(status_code=404, detail="Use /repairs/barcode/{barcode} endpoint")


@router.get("/{device_id}/compatible-parts", response_model=List[InventoryItemResponse])
async def get_compatible_parts(device_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    """Get all inventory items compatible with a specific device model"""
    stmt = (
        select(InventoryItem)
        .join(InventoryItem.compatible_devices)
        .where(DeviceModel.id == device_id)
        .where(InventoryItem.is_active == True)
    )
    result = await db.execute(stmt)
    items = result.scalars().all()
    from app.schemas.inventory import InventoryItemResponse as IResp
    return [IResp.from_orm_with_computed(i) for i in items]


@router.put("/{device_id}", response_model=DeviceModelResponse)
async def update_model(
    device_id: int,
    data: DeviceModelCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager))
):
    result = await db.execute(select(DeviceModel).where(DeviceModel.id == device_id))
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    model.name = data.name
    if data.release_year is not None:
        model.release_year = data.release_year
    if data.specs is not None:
        model.specs = data.specs
    await db.commit()
    await db.refresh(model)
    return model


@router.delete("/{device_id}", status_code=204)
async def delete_model(
    device_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager))
):
    result = await db.execute(select(DeviceModel).where(DeviceModel.id == device_id))
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    await db.delete(model)
    await db.commit()

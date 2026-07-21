from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status
from app.models.inventory import InventoryItem, ItemType
from app.models.devices import DeviceModel
from app.schemas.inventory import InventoryItemCreate, InventoryItemUpdate


async def get_all_items(
    db: AsyncSession,
    item_type: Optional[ItemType] = None,
    search: Optional[str] = None,
    include_inactive: bool = False,
) -> List[InventoryItem]:
    query = select(InventoryItem).options(selectinload(InventoryItem.compatible_devices))
    if not include_inactive:
        query = query.where(InventoryItem.is_active == True)
    if item_type:
        query = query.where(InventoryItem.item_type == item_type)
    if search:
        query = query.where(
            or_(
                InventoryItem.item_name.ilike(f"%{search}%"),
                InventoryItem.barcode.ilike(f"%{search}%"),
                InventoryItem.imei_serial.ilike(f"%{search}%"),
                InventoryItem.brand.ilike(f"%{search}%"),
            )
        )
    query = query.order_by(InventoryItem.item_name)
    result = await db.execute(query)
    return result.scalars().all()


async def get_item_by_id(db: AsyncSession, item_id: int) -> InventoryItem:
    result = await db.execute(
        select(InventoryItem)
        .options(selectinload(InventoryItem.compatible_devices))
        .where(InventoryItem.id == item_id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail=f"Inventory item {item_id} not found")
    return item


async def search_items(db: AsyncSession, query: str) -> List[InventoryItem]:
    result = await db.execute(
        select(InventoryItem)
        .options(selectinload(InventoryItem.compatible_devices))
        .where(
            InventoryItem.is_active == True,
            or_(
                InventoryItem.item_name.ilike(f"%{query}%"),
                InventoryItem.barcode == query,
                InventoryItem.imei_serial == query,
                InventoryItem.brand.ilike(f"%{query}%"),
            ),
        ).limit(20)
    )
    return result.scalars().all()


async def create_item(db: AsyncSession, data: InventoryItemCreate) -> InventoryItem:
    import random
    # 1. Enforce case-insensitive duplicate check on item_name (for active items)
    existing_name = await db.execute(
        select(InventoryItem).where(
            func.lower(InventoryItem.item_name) == data.item_name.lower(),
            InventoryItem.is_active == True
        )
    )
    if existing_name.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An active inventory item with this name already exists."
        )

    # 2. Auto-generate a unique 12-digit barcode if not provided
    if not data.barcode or data.barcode.strip() == "":
        while True:
            random_barcode = "".join([str(random.randint(0, 9)) for _ in range(12)])
            existing_barcode = await db.execute(
                select(InventoryItem).where(InventoryItem.barcode == random_barcode)
            )
            if not existing_barcode.scalar_one_or_none():
                data.barcode = random_barcode
                break
    else:
        # Check if manual barcode already exists
        existing_barcode = await db.execute(
            select(InventoryItem).where(
                InventoryItem.barcode == data.barcode,
                InventoryItem.is_active == True
            )
        )
        if existing_barcode.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"An active inventory item with barcode '{data.barcode}' already exists."
            )

    # Remove compatibility_device_ids from model_dump to handle manually
    dump_data = data.model_dump()
    device_ids = dump_data.pop("compatibility_device_ids", None)
    
    item = InventoryItem(**dump_data)
    
    if device_ids:
        devices_res = await db.execute(select(DeviceModel).where(DeviceModel.id.in_(device_ids)))
        item.compatible_devices = list(devices_res.scalars().all())

    db.add(item)
    await db.commit()
    await db.refresh(item, attribute_names=['compatible_devices'])
    return item


async def update_item(db: AsyncSession, item_id: int, data: InventoryItemUpdate) -> InventoryItem:
    item = await get_item_by_id(db, item_id)
    update_data = data.model_dump(exclude_unset=True)

    # 1. Validate case-insensitive item_name uniqueness if name is changing
    if "item_name" in update_data and update_data["item_name"] is not None:
        existing_name = await db.execute(
            select(InventoryItem).where(
                func.lower(InventoryItem.item_name) == update_data["item_name"].lower(),
                InventoryItem.is_active == True,
                InventoryItem.id != item_id
            )
        )
        if existing_name.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An active inventory item with this name already exists."
            )

    # 2. Validate barcode uniqueness if barcode is changing
    if "barcode" in update_data and update_data["barcode"] is not None and update_data["barcode"].strip() != "":
        existing_barcode = await db.execute(
            select(InventoryItem).where(
                InventoryItem.barcode == update_data["barcode"],
                InventoryItem.is_active == True,
                InventoryItem.id != item_id
            )
        )
        if existing_barcode.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"An active inventory item with barcode '{update_data['barcode']}' already exists."
            )

    device_ids = update_data.pop("compatibility_device_ids", None)

    for field, value in update_data.items():
        setattr(item, field, value)
        
    if device_ids is not None:
        devices_res = await db.execute(select(DeviceModel).where(DeviceModel.id.in_(device_ids)))
        item.compatible_devices = list(devices_res.scalars().all())

    await db.commit()
    await db.refresh(item, attribute_names=['compatible_devices'])
    return item


async def delete_item(db: AsyncSession, item_id: int) -> None:
    item = await get_item_by_id(db, item_id)
    item.is_active = False
    await db.commit()


async def get_low_stock_items(db: AsyncSession) -> List[InventoryItem]:
    result = await db.execute(
        select(InventoryItem).where(
            InventoryItem.is_active == True,
            InventoryItem.stock_quantity <= InventoryItem.low_stock_threshold,
        ).order_by(InventoryItem.stock_quantity)
    )
    return result.scalars().all()


async def adjust_stock(db: AsyncSession, item_id: int, quantity_delta: int, reason: str = "") -> InventoryItem:
    item = await get_item_by_id(db, item_id)
    new_qty = item.stock_quantity + quantity_delta
    if new_qty < 0 and not item.allow_backorder:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Insufficient stock. Available: {item.stock_quantity - item.allocated_quantity}",
        )
    item.stock_quantity = max(new_qty, 0) if not item.allow_backorder else new_qty
    await db.commit()
    await db.refresh(item)
    return item

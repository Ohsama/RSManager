from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
from app.models.inventory import ItemType, ConditionGrade


class InventoryItemCreate(BaseModel):
    item_type: ItemType
    item_name: str
    brand: Optional[str] = None
    compatibility_device_ids: Optional[List[int]] = None
    barcode: Optional[str] = None
    imei_serial: Optional[str] = None
    cost_price: Decimal = Decimal("0")
    retail_price: Decimal = Decimal("0")
    stock_quantity: int = 0
    low_stock_threshold: int = 5
    allow_backorder: bool = False
    condition_grade: Optional[ConditionGrade] = None
    notes: Optional[str] = None


class InventoryItemUpdate(BaseModel):
    item_name: Optional[str] = None
    brand: Optional[str] = None
    compatibility_device_ids: Optional[List[int]] = None
    barcode: Optional[str] = None
    imei_serial: Optional[str] = None
    cost_price: Optional[Decimal] = None
    retail_price: Optional[Decimal] = None
    stock_quantity: Optional[int] = None
    low_stock_threshold: Optional[int] = None
    allow_backorder: Optional[bool] = None
    condition_grade: Optional[ConditionGrade] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class InventoryItemResponse(BaseModel):
    id: int
    item_type: ItemType
    item_name: str
    brand: Optional[str]
    compatibility_device_ids: Optional[List[int]] = None
    barcode: Optional[str]
    imei_serial: Optional[str]
    cost_price: Decimal
    retail_price: Decimal
    stock_quantity: int
    allocated_quantity: int
    available_quantity: int = 0
    low_stock_threshold: int
    allow_backorder: bool
    condition_grade: Optional[ConditionGrade]
    notes: Optional[str]
    is_active: bool
    is_low_stock: bool = False
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_with_computed(cls, item):
        data = cls.model_validate(item)
        data.available_quantity = item.stock_quantity - item.allocated_quantity
        data.is_low_stock = item.stock_quantity <= item.low_stock_threshold
        if hasattr(item, "compatible_devices") and item.compatible_devices:
            data.compatibility_device_ids = [d.id for d in item.compatible_devices]
        return data


class StockAdjustment(BaseModel):
    quantity_delta: int
    reason: Optional[str] = None

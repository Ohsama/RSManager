from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
from app.models.suppliers import PurchaseStatus


class SupplierCreate(BaseModel):
    name: str
    contact_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    contact_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    is_active: Optional[bool] = None


class SupplierResponse(BaseModel):
    id: int
    name: str
    contact_name: Optional[str]
    phone: Optional[str]
    email: Optional[str]
    address: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PurchaseItemCreate(BaseModel):
    inventory_item_id: int
    quantity: int
    cost_price: Decimal


class PurchaseItemResponse(BaseModel):
    id: int
    purchase_order_id: int
    inventory_item_id: int
    item_name: str = ""
    quantity: int
    cost_price: Decimal

    class Config:
        from_attributes = True


class PurchaseOrderCreate(BaseModel):
    supplier_id: int
    notes: Optional[str] = None
    items: List[PurchaseItemCreate]


class PurchaseOrderResponse(BaseModel):
    id: int
    purchase_number: str
    supplier_id: int
    supplier_name: str = ""
    total_amount: Decimal
    status: PurchaseStatus
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime
    items: List[PurchaseItemResponse] = []

    class Config:
        from_attributes = True

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
from app.models.repairs import RepairStatus, LockType


class RepairTicketCreate(BaseModel):
    customer_id: int
    device_brand: str
    device_model: str
    imei_serial: Optional[str] = None
    lock_type: LockType = LockType.refused
    security_lock: Optional[str] = None
    intake_condition_notes: Optional[str] = None
    intake_checklist: Optional[dict] = None
    reported_fault: str
    estimated_cost: Optional[Decimal] = None
    technician_id: Optional[int] = None


class RepairTicketUpdate(BaseModel):
    device_brand: Optional[str] = None
    device_model: Optional[str] = None
    imei_serial: Optional[str] = None
    lock_type: Optional[LockType] = None
    security_lock: Optional[str] = None
    intake_condition_notes: Optional[str] = None
    intake_checklist: Optional[dict] = None
    reported_fault: Optional[str] = None
    diagnosis_notes: Optional[str] = None
    estimated_cost: Optional[Decimal] = None
    actual_service_fee: Optional[Decimal] = None
    warranty_days: Optional[int] = None
    actual_service_fee: Optional[Decimal] = None
    technician_id: Optional[int] = None


class RepairStatusUpdate(BaseModel):
    new_status: RepairStatus
    notes: Optional[str] = None


class RepairCostUpdate(BaseModel):
    total_cost: Decimal


class PartAllocationRequest(BaseModel):
    inventory_item_id: int
    quantity: int = 1


class RepairPartUsedResponse(BaseModel):
    id: int
    inventory_item_id: int
    item_name: str = ""
    quantity: int
    cost_price_at_time: Decimal
    created_at: datetime

    class Config:
        from_attributes = True


class RepairTicketResponse(BaseModel):
    id: int
    ticket_number: str
    customer_id: int
    customer_name: str = ""
    customer_phone: str = ""
    device_brand: str
    device_model: str
    imei_serial: Optional[str]
    lock_type: LockType
    intake_condition_notes: Optional[str]
    intake_checklist: Optional[dict]
    reported_fault: str
    diagnosis_notes: Optional[str]
    estimated_cost: Optional[Decimal]
    actual_service_fee: Optional[Decimal]
    barcode: Optional[str]
    warranty_days: int
    warranty_expiry: Optional[datetime]
    current_status: RepairStatus
    technician_id: Optional[int]
    technician_name: str = ""
    parts_used: List[RepairPartUsedResponse] = []
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    collected_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

from typing import List, Optional
import enum
from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, Integer, Text, Enum as SAEnum, DateTime, func, ForeignKey, Numeric, Index, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class RepairStatus(str, enum.Enum):
    received = "received"
    diagnosed = "diagnosed"
    awaiting_parts = "awaiting_parts"
    in_progress = "in_progress"
    testing = "testing"
    ready = "ready"
    collected = "collected"
    unrepairable = "unrepairable"


class LockType(str, enum.Enum):
    pattern = "pattern"
    pin = "pin"
    password = "password"
    fingerprint = "fingerprint"
    none = "none"
    refused = "refused"


class RepairTicket(Base):
    __tablename__ = "repair_tickets"

    id: Mapped[int] = mapped_column(primary_key=True)
    ticket_number: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id"), nullable=False)
    device_brand: Mapped[str] = mapped_column(String(100), nullable=False)
    device_model: Mapped[str] = mapped_column(String(100), nullable=False)
    imei_serial: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, index=True)
    lock_type: Mapped[LockType] = mapped_column(SAEnum(LockType), nullable=False, default=LockType.refused)
    security_lock: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    intake_condition_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    intake_checklist: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    reported_fault: Mapped[str] = mapped_column(Text, nullable=False)
    diagnosis_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    estimated_cost: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    actual_service_fee: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    barcode: Mapped[Optional[str]] = mapped_column(String(50), unique=True, index=True, nullable=True)
    warranty_days: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    warranty_expiry: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    current_status: Mapped[RepairStatus] = mapped_column(
        SAEnum(RepairStatus), nullable=False, default=RepairStatus.received, index=True
    )
    technician_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_by_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    collected_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    customer: Mapped["Customer"] = relationship("Customer", foreign_keys=[customer_id])
    technician: Mapped["User"] = relationship("User", foreign_keys=[technician_id])
    created_by: Mapped["User"] = relationship("User", foreign_keys=[created_by_id])
    parts_used: Mapped[List["RepairPartUsed"]] = relationship(
        "RepairPartUsed", back_populates="ticket", cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("idx_ticket_status", "current_status"),
        Index("idx_ticket_imei", "imei_serial"),
        Index("idx_ticket_customer", "customer_id"),
    )


class RepairPartUsed(Base):
    __tablename__ = "repair_parts_used"

    id: Mapped[int] = mapped_column(primary_key=True)
    ticket_id: Mapped[int] = mapped_column(ForeignKey("repair_tickets.id"), nullable=False)
    inventory_item_id: Mapped[int] = mapped_column(ForeignKey("inventory_items.id"), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    cost_price_at_time: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    ticket: Mapped["RepairTicket"] = relationship("RepairTicket", back_populates="parts_used")
    inventory_item: Mapped["InventoryItem"] = relationship("InventoryItem")

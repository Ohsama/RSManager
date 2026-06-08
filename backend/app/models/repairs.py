import enum
from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, Integer, Text, Enum as SAEnum, DateTime, func, ForeignKey, Numeric, Index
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
    imei_serial: Mapped[str | None] = mapped_column(String(20), nullable=True, index=True)
    lock_type: Mapped[LockType] = mapped_column(SAEnum(LockType), nullable=False, default=LockType.refused)
    security_lock: Mapped[str | None] = mapped_column(String(100), nullable=True)
    intake_condition_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    reported_fault: Mapped[str] = mapped_column(Text, nullable=False)
    diagnosis_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    estimated_cost: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    actual_service_fee: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    current_status: Mapped[RepairStatus] = mapped_column(
        SAEnum(RepairStatus), nullable=False, default=RepairStatus.received, index=True
    )
    technician_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_by_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    collected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    customer: Mapped["Customer"] = relationship("Customer", foreign_keys=[customer_id])
    technician: Mapped["User"] = relationship("User", foreign_keys=[technician_id])
    created_by: Mapped["User"] = relationship("User", foreign_keys=[created_by_id])
    parts_used: Mapped[list["RepairPartUsed"]] = relationship(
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

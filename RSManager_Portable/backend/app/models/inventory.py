from typing import Optional
import enum
from datetime import datetime
from sqlalchemy import String, Boolean, Numeric, Integer, Text, Enum as SAEnum, DateTime, func, Index, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class ItemType(str, enum.Enum):
    retail = "retail"
    spare_part = "spare_part"
    phone = "phone"


class ConditionGrade(str, enum.Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"


class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    item_type: Mapped[ItemType] = mapped_column(SAEnum(ItemType), nullable=False, index=True)
    item_name: Mapped[str] = mapped_column(String(200), nullable=False)
    brand: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    barcode: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    imei_serial: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    cost_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    retail_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    stock_quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    allocated_quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    low_stock_threshold: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    allow_backorder: Mapped[bool] = mapped_column(Boolean, default=False)
    condition_grade: Mapped[Optional[ConditionGrade]] = mapped_column(SAEnum(ConditionGrade), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    __table_args__ = (
        Index("idx_inventory_barcode", "barcode"),
        Index("idx_inventory_imei", "imei_serial"),
        Index("idx_inventory_type_active", "item_type", "is_active"),
    )

    compatible_devices: Mapped[list["DeviceModel"]] = relationship(
        "DeviceModel",
        secondary="inventory_device_compatibility",
        backref="compatible_parts"
    )

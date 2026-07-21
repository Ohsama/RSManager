from typing import List, Optional
from datetime import datetime
from sqlalchemy import String, Text, DateTime, func, ForeignKey, JSON, Table, Column
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

inventory_device_compatibility = Table(
    "inventory_device_compatibility",
    Base.metadata,
    Column("inventory_item_id", ForeignKey("inventory_items.id"), primary_key=True),
    Column("device_model_id", ForeignKey("device_models.id"), primary_key=True),
)

class DeviceBrand(Base):
    __tablename__ = "device_brands"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    models: Mapped[List["DeviceModel"]] = relationship("DeviceModel", back_populates="brand", cascade="all, delete-orphan")


class DeviceModel(Base):
    __tablename__ = "device_models"

    id: Mapped[int] = mapped_column(primary_key=True)
    brand_id: Mapped[int] = mapped_column(ForeignKey("device_brands.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(150), index=True, nullable=False)
    image_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    specs: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # E.g. {"display": "6.1 OLED", "battery": "3000mAh"}
    release_year: Mapped[Optional[int]] = mapped_column(nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    brand: Mapped["DeviceBrand"] = relationship("DeviceBrand", back_populates="models")

from typing import Optional
import enum
from datetime import datetime
from decimal import Decimal
from sqlalchemy import Boolean, Text, Enum as SAEnum, DateTime, func, ForeignKey, Numeric
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class RegisterStatus(str, enum.Enum):
    open = "open"
    closed = "closed"


class CashRegisterLog(Base):
    __tablename__ = "cash_register_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    opening_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    closing_time: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    opening_cash: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    expected_closing_cash: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    actual_closing_cash: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    discrepancy: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    discrepancy_flag: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[RegisterStatus] = mapped_column(
        SAEnum(RegisterStatus), nullable=False, default=RegisterStatus.open
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship("User")

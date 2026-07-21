from typing import List, Optional
import enum
from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, Integer, Text, Enum as SAEnum, DateTime, func, ForeignKey, Numeric, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class TransactionType(str, enum.Enum):
    sale = "sale"
    repair_pickup = "repair_pickup"
    exchange = "exchange"
    software_service = "software_service"


class PaymentMethod(str, enum.Enum):
    cash = "cash"
    card = "card"
    mixed = "mixed"


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(primary_key=True)
    invoice_number: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    transaction_type: Mapped[TransactionType] = mapped_column(SAEnum(TransactionType), nullable=False)
    customer_id: Mapped[Optional[int]] = mapped_column(ForeignKey("customers.id"), nullable=True)
    cashier_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    register_session_id: Mapped[Optional[int]] = mapped_column(ForeignKey("cash_register_logs.id"), nullable=True)
    subtotal: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    trade_in_discount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    cash_tendered: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    change_given: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    payment_method: Mapped[PaymentMethod] = mapped_column(
        SAEnum(PaymentMethod), nullable=False, default=PaymentMethod.cash
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    customer: Mapped["Customer"] = relationship("Customer")
    cashier: Mapped["User"] = relationship("User")
    items: Mapped[List["TransactionItem"]] = relationship(
        "TransactionItem", back_populates="transaction", cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("idx_transaction_date", "created_at"),
        Index("idx_transaction_cashier", "cashier_id"),
    )


class TransactionItemType(str, enum.Enum):
    retail = "retail"
    repair_fee = "repair_fee"
    software_service = "software_service"
    trade_in_credit = "trade_in_credit"


class TransactionItem(Base):
    __tablename__ = "transaction_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    transaction_id: Mapped[int] = mapped_column(ForeignKey("transactions.id"), nullable=False)
    item_type: Mapped[TransactionItemType] = mapped_column(SAEnum(TransactionItemType), nullable=False)
    description: Mapped[str] = mapped_column(String(300), nullable=False)
    inventory_item_id: Mapped[Optional[int]] = mapped_column(ForeignKey("inventory_items.id"), nullable=True)
    repair_ticket_id: Mapped[Optional[int]] = mapped_column(ForeignKey("repair_tickets.id"), nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    unit_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    cost_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    line_total: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    transaction: Mapped["Transaction"] = relationship("Transaction", back_populates="items")
    inventory_item: Mapped["InventoryItem"] = relationship("InventoryItem")
    repair_ticket: Mapped["RepairTicket"] = relationship("RepairTicket")

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
from app.models.transactions import TransactionType, PaymentMethod, TransactionItemType
from app.models.inventory import ConditionGrade


class CartItemCreate(BaseModel):
    item_type: TransactionItemType
    description: str
    inventory_item_id: Optional[int] = None
    repair_ticket_id: Optional[int] = None
    quantity: int = 1
    unit_price: Decimal
    cost_price: Decimal = Decimal("0")


class TradeInData(BaseModel):
    imei: str
    device_model: str
    device_brand: str
    condition_grade: ConditionGrade
    deducted_value: Decimal
    notes: Optional[str] = None


class CheckoutRequest(BaseModel):
    customer_id: Optional[int] = None
    cart_items: List[CartItemCreate]
    trade_in: Optional[TradeInData] = None
    cash_tendered: Optional[Decimal] = None
    payment_method: PaymentMethod = PaymentMethod.cash
    notes: Optional[str] = None


class TransactionItemResponse(BaseModel):
    id: int
    item_type: TransactionItemType
    description: str
    inventory_item_id: Optional[int]
    repair_ticket_id: Optional[int]
    quantity: int
    unit_price: Decimal
    cost_price: Decimal
    line_total: Decimal

    class Config:
        from_attributes = True


class TransactionResponse(BaseModel):
    id: int
    invoice_number: str
    transaction_type: TransactionType
    customer_id: Optional[int]
    customer_name: str = ""
    cashier_id: int
    cashier_name: str = ""
    subtotal: Decimal
    trade_in_discount: Decimal
    total_amount: Decimal
    cash_tendered: Optional[Decimal]
    change_given: Optional[Decimal]
    payment_method: PaymentMethod
    notes: Optional[str]
    items: List[TransactionItemResponse] = []
    created_at: datetime

    class Config:
        from_attributes = True

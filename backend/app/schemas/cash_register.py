from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from decimal import Decimal
from app.models.cash_register import RegisterStatus


class OpenRegisterRequest(BaseModel):
    opening_cash: Decimal


class CloseRegisterRequest(BaseModel):
    actual_closing_cash: Decimal
    notes: Optional[str] = None


class RegisterSessionResponse(BaseModel):
    id: int
    user_id: int
    user_name: str = ""
    opening_time: datetime
    closing_time: Optional[datetime]
    opening_cash: Decimal
    expected_closing_cash: Optional[Decimal]
    actual_closing_cash: Optional[Decimal]
    discrepancy: Optional[Decimal]
    discrepancy_flag: bool
    status: RegisterStatus
    notes: Optional[str]

    class Config:
        from_attributes = True

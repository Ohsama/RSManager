from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from app.models.users import UserRole


class UserCreate(BaseModel):
    username: str
    full_name: str
    email: Optional[str] = None
    password: Optional[str] = None
    pin: Optional[str] = None
    role: UserRole = UserRole.cashier


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    id: int
    username: str
    full_name: str
    email: Optional[str]
    role: UserRole
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserLogin(BaseModel):
    username: str
    password: str


class PinLogin(BaseModel):
    username: str
    pin: str


class ResetPin(BaseModel):
    pin: str


class ChangePassword(BaseModel):
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class TokenData(BaseModel):
    user_id: Optional[int] = None

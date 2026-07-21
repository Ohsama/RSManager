from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.core.security import hash_password, hash_pin
from app.models.users import User, UserRole
from app.schemas.users import UserCreate, UserUpdate, UserResponse, ResetPin, ChangePassword

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=List[UserResponse])
async def list_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    result = await db.execute(select(User).order_by(User.full_name))
    return result.scalars().all()


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    data: UserCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    existing = await db.execute(select(User).where(User.username == data.username))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Username already exists")
        
    email_val = data.email if data.email and data.email.strip() != "" else None
    
    user = User(
        username=data.username,
        full_name=data.full_name,
        email=email_val,
        role=data.role,
        hashed_password=hash_password(data.password) if data.password else None,
        hashed_pin=hash_pin(data.pin) if data.pin else None,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    data: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and (not update_data["email"] or update_data["email"].strip() == ""):
        update_data["email"] = None
        
    for field, value in update_data.items():
        setattr(user, field, value)
    await db.commit()
    await db.refresh(user)
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner)),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate yourself")
    user.is_active = False
    await db.commit()


@router.put("/{user_id}/reset-pin", response_model=UserResponse)
async def reset_pin(
    user_id: int,
    data: ResetPin,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    if len(data.pin) != 4 or not data.pin.isdigit():
        raise HTTPException(status_code=400, detail="PIN must be exactly 4 digits")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.hashed_pin = hash_pin(data.pin)
    await db.commit()
    await db.refresh(user)
    return user


@router.put("/{user_id}/change-password", response_model=UserResponse)
async def change_password(
    user_id: int,
    data: ChangePassword,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.owner and current_user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to change this password."
        )
    if len(data.password) < 4:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 4 characters."
        )
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.hashed_password = hash_password(data.password)
    await db.commit()
    await db.refresh(user)
    return user

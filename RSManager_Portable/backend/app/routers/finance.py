from typing import List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models.users import User, UserRole
from app.schemas.cash_register import OpenRegisterRequest, CloseRegisterRequest, RegisterSessionResponse
from app.services import finance_service

router = APIRouter(prefix="/finance", tags=["Finance"])


@router.post("/register/open", response_model=RegisterSessionResponse)
async def open_register(
    data: OpenRegisterRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = await finance_service.open_register(db, current_user.id, data.opening_cash)
    schema = RegisterSessionResponse.model_validate(session)
    schema.user_name = current_user.full_name
    return schema


@router.post("/register/close", response_model=RegisterSessionResponse)
async def close_register(
    data: CloseRegisterRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    active_session = await finance_service.get_active_session(db, current_user.id)
    if not active_session:
        raise HTTPException(status_code=400, detail="No active session found")

    session = await finance_service.close_register(
        db, active_session.id, current_user.id, data.actual_closing_cash, data.notes
    )
    schema = RegisterSessionResponse.model_validate(session)
    schema.user_name = current_user.full_name
    return schema


@router.get("/register/active", response_model=Optional[RegisterSessionResponse])
async def get_active_session(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = await finance_service.get_active_session(db, current_user.id)
    if not session:
        return None
    schema = RegisterSessionResponse.model_validate(session)
    schema.user_name = current_user.full_name
    return schema


@router.get("/sessions", response_model=List[RegisterSessionResponse])
async def list_sessions(
    limit: int = 30,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    sessions = await finance_service.get_sessions(db, limit)
    result = []
    for s in sessions:
        schema = RegisterSessionResponse.model_validate(s)
        if s.user:
            schema.user_name = s.user.full_name
        result.append(schema)
    return result


@router.get("/daily-summary")
async def daily_summary(
    target_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    return await finance_service.get_daily_summary(db, target_date)

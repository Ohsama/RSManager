from datetime import date
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models.users import UserRole
from app.services import report_service
import io

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/financial")
async def download_financial_report(
    start_date: date = Query(...),
    end_date: date = Query(...),
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(UserRole.owner, UserRole.manager)),
):
    excel_bytes = await report_service.generate_financial_report(db, start_date, end_date)
    return StreamingResponse(
        io.BytesIO(excel_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": f"attachment; filename=rsmanager_report_{start_date}_to_{end_date}.xlsx"
        }
    )

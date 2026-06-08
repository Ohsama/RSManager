import io
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse, JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.config import settings
from app.core.dependencies import get_current_user, get_current_user_or_token_param
from app.models.users import User
from app.models.transactions import Transaction
from app.schemas.transactions import CheckoutRequest, TransactionResponse
from app.services import pos_service
from app.services import receipt_service

router = APIRouter(prefix="/pos", tags=["POS"])


@router.post("/checkout", response_model=TransactionResponse)
async def checkout(
    request: CheckoutRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    transaction = await pos_service.process_pos_checkout(db, request, current_user.id, session_id=None)

    schema = TransactionResponse.model_validate(transaction)
    if transaction.customer:
        schema.customer_name = transaction.customer.full_name
    if transaction.cashier:
        schema.cashier_name = transaction.cashier.full_name
    return schema


@router.get("/receipt/{transaction_id}/pdf")
async def download_receipt_pdf(
    transaction_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user_or_token_param),
):
    result = await db.execute(
        select(Transaction)
        .options(selectinload(Transaction.items), selectinload(Transaction.customer), selectinload(Transaction.cashier))
        .where(Transaction.id == transaction_id)
    )
    transaction = result.scalar_one_or_none()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    pdf_bytes = await receipt_service.generate_pdf_receipt(transaction)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename=receipt_{transaction.invoice_number}.pdf"
        }
    )


@router.post("/receipt/{transaction_id}/print")
async def print_thermal_receipt(
    transaction_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    result = await db.execute(
        select(Transaction)
        .options(selectinload(Transaction.items), selectinload(Transaction.customer), selectinload(Transaction.cashier))
        .where(Transaction.id == transaction_id)
    )
    transaction = result.scalar_one_or_none()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if not settings.PRINTER_HOST:
        return JSONResponse(status_code=400, content={"message": "No thermal printer configured. Using PDF fallback."})

    success = await receipt_service.print_thermal_receipt(
        transaction, settings.PRINTER_HOST, settings.PRINTER_PORT
    )
    if success:
        return {"message": "Receipt printed successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to communicate with printer")

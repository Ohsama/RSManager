from typing import List, Optional
import io
from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.dependencies import get_current_user, get_current_user_or_token_param
from app.models.users import User
from app.models.repairs import RepairStatus
from app.schemas.repairs import (
    RepairTicketCreate,
    RepairTicketUpdate,
    RepairTicketResponse,
    RepairStatusUpdate,
    RepairCostUpdate,
    PartAllocationRequest,
)
from app.services import repair_service

router = APIRouter(prefix="/repairs", tags=["Repairs"])


@router.get("", response_model=List[RepairTicketResponse])
async def list_tickets(
    status_filter: Optional[RepairStatus] = Query(None, alias="status"),
    technician_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    tickets = await repair_service.get_all_tickets(db, status_filter, technician_id)
    # Map relationships to schema
    result = []
    for t in tickets:
        schema = RepairTicketResponse.model_validate(t)
        if t.customer:
            schema.customer_name = t.customer.full_name
            schema.customer_phone = t.customer.phone
        if t.technician:
            schema.technician_name = t.technician.full_name
        result.append(schema)
    return result


@router.get("/kanban")
async def get_kanban(db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    board = await repair_service.get_kanban_board(db)
    # Serialize board
    serialized = {}
    for status_val, tickets in board.items():
        serialized[status_val] = []
        for t in tickets:
            schema = RepairTicketResponse.model_validate(t)
            if t.customer:
                schema.customer_name = t.customer.full_name
                schema.customer_phone = t.customer.phone
            if t.technician:
                schema.technician_name = t.technician.full_name
            serialized[status_val].append(schema)
    return serialized


@router.get("/history")
async def get_archived_tickets(db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    """Get all archived tickets (collected + unrepairable)."""
    tickets = await repair_service.get_archived_tickets(db)
    result = []
    for t in tickets:
        schema = RepairTicketResponse.model_validate(t)
        if t.customer:
            schema.customer_name = t.customer.full_name
            schema.customer_phone = t.customer.phone
        if t.technician:
            schema.technician_name = t.technician.full_name
        result.append(schema)
    return result


@router.get("/search")
async def search_tickets(
    q: str = Query(..., min_length=1),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    """Search tickets by ticket number, barcode, device brand/model or IMEI."""
    tickets = await repair_service.search_tickets(db, q)
    result = []
    for t in tickets:
        schema = RepairTicketResponse.model_validate(t)
        if t.customer:
            schema.customer_name = t.customer.full_name
            schema.customer_phone = t.customer.phone
        if t.technician:
            schema.technician_name = t.technician.full_name
        result.append(schema)
    return result


@router.post("", response_model=RepairTicketResponse, status_code=status.HTTP_201_CREATED)
async def create_ticket(
    data: RepairTicketCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = await repair_service.create_repair_ticket(db, data, current_user.id)
    # Re-fetch to get relationships
    ticket = await repair_service.get_ticket(db, ticket.id)
    schema = RepairTicketResponse.model_validate(ticket)
    if ticket.customer:
        schema.customer_name = ticket.customer.full_name
        schema.customer_phone = ticket.customer.phone
    if ticket.technician:
        schema.technician_name = ticket.technician.full_name
    return schema


@router.get("/{ticket_id}", response_model=RepairTicketResponse)
async def get_ticket(
    ticket_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)
):
    ticket = await repair_service.get_ticket(db, ticket_id)
    schema = RepairTicketResponse.model_validate(ticket)
    if ticket.customer:
        schema.customer_name = ticket.customer.full_name
        schema.customer_phone = ticket.customer.phone
    if ticket.technician:
        schema.technician_name = ticket.technician.full_name
    
    for p_used in schema.parts_used:
        for db_p in ticket.parts_used:
            if db_p.id == p_used.id and db_p.inventory_item:
                p_used.item_name = db_p.inventory_item.item_name
    return schema


@router.get("/barcode/{barcode}", response_model=RepairTicketResponse)
async def get_ticket_by_barcode(
    barcode: str, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)
):
    ticket = await repair_service.get_ticket_by_number(db, barcode)
    schema = RepairTicketResponse.model_validate(ticket)
    if ticket.customer:
        schema.customer_name = ticket.customer.full_name
        schema.customer_phone = ticket.customer.phone
    if ticket.technician:
        schema.technician_name = ticket.technician.full_name
    
    for p_used in schema.parts_used:
        for db_p in ticket.parts_used:
            if db_p.id == p_used.id and db_p.inventory_item:
                p_used.item_name = db_p.inventory_item.item_name
    return schema


@router.put("/{ticket_id}", response_model=RepairTicketResponse)
async def update_ticket(
    ticket_id: int,
    data: RepairTicketUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    await repair_service.update_ticket(db, ticket_id, data)
    ticket = await repair_service.get_ticket(db, ticket_id)
    schema = RepairTicketResponse.model_validate(ticket)
    if ticket.customer:
        schema.customer_name = ticket.customer.full_name
        schema.customer_phone = ticket.customer.phone
    if ticket.technician:
        schema.technician_name = ticket.technician.full_name
    return schema


@router.put("/{ticket_id}/status", response_model=RepairTicketResponse)
async def update_status(
    ticket_id: int,
    data: RepairStatusUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    await repair_service.update_ticket_status(db, ticket_id, data.new_status)
    ticket = await repair_service.get_ticket(db, ticket_id)
    schema = RepairTicketResponse.model_validate(ticket)
    if ticket.customer:
        schema.customer_name = ticket.customer.full_name
        schema.customer_phone = ticket.customer.phone
    if ticket.technician:
        schema.technician_name = ticket.technician.full_name
    return schema


@router.put("/{ticket_id}/cost", response_model=RepairTicketResponse)
async def update_repair_cost(
    ticket_id: int,
    data: RepairCostUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    ticket = await repair_service.get_ticket(db, ticket_id)
    ticket.estimated_cost = data.total_cost
    ticket.actual_service_fee = data.total_cost
    await db.commit()
    await db.refresh(ticket)
    
    schema = RepairTicketResponse.model_validate(ticket)
    if ticket.customer:
        schema.customer_name = ticket.customer.full_name
        schema.customer_phone = ticket.customer.phone
    if ticket.technician:
        schema.technician_name = ticket.technician.full_name
    return schema


@router.post("/{ticket_id}/parts")
async def allocate_part(
    ticket_id: int,
    req: PartAllocationRequest,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    return await repair_service.allocate_part_to_repair(db, ticket_id, req)


@router.delete("/{ticket_id}/parts/{part_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_part(
    ticket_id: int,
    part_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    await repair_service.remove_part_from_repair(db, ticket_id, part_id)


@router.get("/{ticket_id}/label/pdf")
async def get_repair_label_pdf(
    ticket_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user_or_token_param)
):
    ticket = await repair_service.get_ticket(db, ticket_id)
    from app.services import receipt_service
    pdf_bytes = await receipt_service.generate_repair_label_pdf(ticket)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename=repair_label_{ticket.ticket_number}.pdf"
        }
    )


@router.get("/{ticket_id}/receipt/pdf")
async def get_repair_receipt_pdf(
    ticket_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user_or_token_param)
):
    ticket = await repair_service.get_ticket(db, ticket_id)
    from app.services import receipt_service
    pdf_bytes = await receipt_service.generate_repair_deposit_pdf(ticket)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename=repair_receipt_{ticket.ticket_number}.pdf"
        }
    )

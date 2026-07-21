import random
import string
from datetime import datetime
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.repairs import RepairTicket, RepairPartUsed, RepairStatus
from app.models.inventory import InventoryItem
from app.schemas.repairs import RepairTicketCreate, RepairTicketUpdate, PartAllocationRequest

VALID_TRANSITIONS = {
    RepairStatus.received: [RepairStatus.diagnosed, RepairStatus.unrepairable],
    RepairStatus.diagnosed: [RepairStatus.awaiting_parts, RepairStatus.in_progress, RepairStatus.unrepairable],
    RepairStatus.awaiting_parts: [RepairStatus.in_progress, RepairStatus.unrepairable],
    RepairStatus.in_progress: [RepairStatus.testing, RepairStatus.unrepairable],
    RepairStatus.testing: [RepairStatus.ready, RepairStatus.in_progress],
    RepairStatus.ready: [RepairStatus.collected],
    RepairStatus.collected: [],
    RepairStatus.unrepairable: [],
}


def generate_ticket_number() -> str:
    date_str = datetime.now().strftime("%Y%m%d")
    suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=5))
    return f"TKT-{date_str}-{suffix}"


async def create_repair_ticket(
    db: AsyncSession, data: RepairTicketCreate, created_by_id: int
) -> RepairTicket:
    ticket_num = generate_ticket_number()
    ticket = RepairTicket(
        ticket_number=ticket_num,
        barcode=ticket_num,  # We use the ticket number as the barcode
        customer_id=data.customer_id,
        device_brand=data.device_brand,
        device_model=data.device_model,
        imei_serial=data.imei_serial,
        lock_type=data.lock_type,
        security_lock=data.security_lock,
        intake_condition_notes=data.intake_condition_notes,
        intake_checklist=data.intake_checklist,
        reported_fault=data.reported_fault,
        estimated_cost=data.estimated_cost,
        technician_id=data.technician_id,
        created_by_id=created_by_id,
        current_status=RepairStatus.received,
    )
    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)
    return ticket


async def get_ticket(db: AsyncSession, ticket_id: int) -> RepairTicket:
    result = await db.execute(
        select(RepairTicket)
        .options(
            selectinload(RepairTicket.customer),
            selectinload(RepairTicket.technician),
            selectinload(RepairTicket.parts_used).selectinload(RepairPartUsed.inventory_item),
        )
        .where(RepairTicket.id == ticket_id)
    )
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_id} not found")
    return ticket


async def get_ticket_by_number(db: AsyncSession, ticket_number: str) -> RepairTicket:
    result = await db.execute(
        select(RepairTicket)
        .options(selectinload(RepairTicket.customer), selectinload(RepairTicket.technician))
        .where(RepairTicket.ticket_number == ticket_number)
    )
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_number} not found")
    return ticket


async def update_ticket(db: AsyncSession, ticket_id: int, data: RepairTicketUpdate) -> RepairTicket:
    ticket = await get_ticket(db, ticket_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(ticket, field, value)
    await db.commit()
    await db.refresh(ticket)
    return ticket


async def update_ticket_status(
    db: AsyncSession, ticket_id: int, new_status: RepairStatus
) -> RepairTicket:
    ticket = await get_ticket(db, ticket_id)
    # Removing VALID_TRANSITIONS enforcement to allow technicians full flexibility 
    # (skipping steps, moving backwards, etc) via Kanban drag and drop.
    ticket.current_status = new_status
    now = datetime.utcnow()
    
    if new_status == RepairStatus.in_progress and not ticket.started_at:
        ticket.started_at = now
    elif new_status in [RepairStatus.ready, RepairStatus.unrepairable] and not ticket.completed_at:
        ticket.completed_at = now
    elif new_status == RepairStatus.collected:
        ticket.collected_at = now
    await db.commit()
    await db.refresh(ticket)
    return ticket


async def allocate_part_to_repair(
    db: AsyncSession, ticket_id: int, req: PartAllocationRequest
) -> dict:
    ticket = await get_ticket(db, ticket_id)
    if ticket.current_status in [RepairStatus.collected, RepairStatus.unrepairable]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot allocate parts to a ticket with status '{ticket.current_status}'",
        )

    result = await db.execute(
        select(InventoryItem).where(InventoryItem.id == req.inventory_item_id, InventoryItem.is_active == True)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")

    available = item.stock_quantity - item.allocated_quantity
    if available < req.quantity:
        if available == 0:
            # Auto-transition ticket to awaiting_parts
            if ticket.current_status not in [RepairStatus.awaiting_parts]:
                allowed = VALID_TRANSITIONS.get(ticket.current_status, [])
                if RepairStatus.awaiting_parts in allowed:
                    ticket.current_status = RepairStatus.awaiting_parts
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Part '{item.item_name}' is out of stock. Ticket moved to 'Awaiting Parts'.",
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Insufficient stock. Available: {available}, Requested: {req.quantity}",
        )

    # Check if already allocated for this ticket
    existing = await db.execute(
        select(RepairPartUsed).where(
            RepairPartUsed.ticket_id == ticket_id,
            RepairPartUsed.inventory_item_id == req.inventory_item_id,
        )
    )
    existing_record = existing.scalar_one_or_none()
    if existing_record:
        existing_record.quantity += req.quantity
        part_record = existing_record
    else:
        part_record = RepairPartUsed(
            ticket_id=ticket_id,
            inventory_item_id=req.inventory_item_id,
            quantity=req.quantity,
            cost_price_at_time=item.cost_price,
        )
        db.add(part_record)

    item.allocated_quantity += req.quantity

    low_stock_warning = (item.stock_quantity - item.allocated_quantity) <= item.low_stock_threshold

    await db.commit()
    await db.refresh(part_record)

    return {
        "part": part_record,
        "low_stock_warning": low_stock_warning,
        "available_after": item.stock_quantity - item.allocated_quantity,
        "item_name": item.item_name,
    }


async def remove_part_from_repair(db: AsyncSession, ticket_id: int, part_id: int) -> None:
    result = await db.execute(
        select(RepairPartUsed).where(
            RepairPartUsed.id == part_id, RepairPartUsed.ticket_id == ticket_id
        )
    )
    part = result.scalar_one_or_none()
    if not part:
        raise HTTPException(status_code=404, detail="Part allocation not found")

    item_result = await db.execute(select(InventoryItem).where(InventoryItem.id == part.inventory_item_id))
    item = item_result.scalar_one_or_none()
    if item:
        item.allocated_quantity = max(0, item.allocated_quantity - part.quantity)

    await db.delete(part)
    await db.commit()


async def release_all_parts(db: AsyncSession, ticket_id: int) -> None:
    """Called on ticket collection — decrements both stock and allocated quantities."""
    result = await db.execute(
        select(RepairPartUsed)
        .options(selectinload(RepairPartUsed.inventory_item))
        .where(RepairPartUsed.ticket_id == ticket_id)
    )
    parts = result.scalars().all()
    for part in parts:
        if part.inventory_item:
            part.inventory_item.stock_quantity = max(
                0, part.inventory_item.stock_quantity - part.quantity
            )
            part.inventory_item.allocated_quantity = max(
                0, part.inventory_item.allocated_quantity - part.quantity
            )
    await db.commit()


async def get_all_tickets(
    db: AsyncSession,
    status_filter: Optional[RepairStatus] = None,
    technician_id: Optional[int] = None,
) -> List[RepairTicket]:
    query = (
        select(RepairTicket)
        .options(
            selectinload(RepairTicket.customer),
            selectinload(RepairTicket.technician),
            selectinload(RepairTicket.parts_used).selectinload(RepairPartUsed.inventory_item),
        )
        .order_by(RepairTicket.created_at.desc())
    )
    if status_filter:
        query = query.where(RepairTicket.current_status == status_filter)
    if technician_id:
        query = query.where(RepairTicket.technician_id == technician_id)
    result = await db.execute(query)
    return result.scalars().all()


KANBAN_STATUSES = [
    RepairStatus.received,
    RepairStatus.diagnosed,
    RepairStatus.awaiting_parts,
    RepairStatus.in_progress,
    RepairStatus.testing,
    RepairStatus.ready,
]

ARCHIVED_STATUSES = [RepairStatus.collected, RepairStatus.unrepairable]


async def get_kanban_board(db: AsyncSession) -> dict:
    """Returns active (non-archived) tickets grouped by status for Kanban view."""
    query = (
        select(RepairTicket)
        .options(
            selectinload(RepairTicket.customer),
            selectinload(RepairTicket.technician),
            selectinload(RepairTicket.parts_used).selectinload(RepairPartUsed.inventory_item),
        )
        .where(RepairTicket.current_status.in_(KANBAN_STATUSES))
        .order_by(RepairTicket.created_at.asc())
    )
    result = await db.execute(query)
    tickets = result.scalars().all()

    board = {s.value: [] for s in KANBAN_STATUSES}
    for ticket in tickets:
        board[ticket.current_status.value].append(ticket)
    return board


async def get_archived_tickets(db: AsyncSession) -> List[RepairTicket]:
    """Returns archived tickets (collected + unrepairable) for the archive view."""
    query = (
        select(RepairTicket)
        .options(
            selectinload(RepairTicket.customer),
            selectinload(RepairTicket.technician),
            selectinload(RepairTicket.parts_used).selectinload(RepairPartUsed.inventory_item),
        )
        .where(RepairTicket.current_status.in_(ARCHIVED_STATUSES))
        .order_by(RepairTicket.created_at.desc())
    )
    result = await db.execute(query)
    return result.scalars().all()


async def search_tickets(db: AsyncSession, query_str: str) -> List[RepairTicket]:
    """Search tickets by ticket number, customer name, device brand/model."""
    from sqlalchemy import or_, func
    from app.models.customers import Customer
    search = f"%{query_str}%"
    q = (
        select(RepairTicket)
        .options(
            selectinload(RepairTicket.customer),
            selectinload(RepairTicket.technician),
            selectinload(RepairTicket.parts_used).selectinload(RepairPartUsed.inventory_item),
        )
        .where(
            or_(
                RepairTicket.ticket_number.ilike(search),
                RepairTicket.barcode.ilike(search),
                RepairTicket.device_brand.ilike(search),
                RepairTicket.device_model.ilike(search),
                RepairTicket.imei_serial.ilike(search),
            )
        )
        .order_by(RepairTicket.created_at.desc())
        .limit(20)
    )
    result = await db.execute(q)
    return result.scalars().all()

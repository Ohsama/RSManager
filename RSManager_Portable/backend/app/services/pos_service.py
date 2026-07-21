import random
import string
from datetime import datetime
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.transactions import Transaction, TransactionItem, TransactionType, TransactionItemType, PaymentMethod
from app.models.inventory import InventoryItem, ItemType, ConditionGrade
from app.models.repairs import RepairTicket, RepairStatus
from app.models.customers import Customer
from app.schemas.transactions import CheckoutRequest
from app.services.repair_service import release_all_parts


def generate_invoice_number() -> str:
    date_str = datetime.now().strftime("%Y%m%d")
    suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=5))
    return f"INV-{date_str}-{suffix}"


async def process_pos_checkout(
    db: AsyncSession, request: CheckoutRequest, cashier_id: int, session_id: int = None
) -> Transaction:
    """
    Process a complete POS transaction atomically.
    Handles: retail items, repair pickups, software services, trade-ins.
    All DB operations rolled back on any failure.
    """
    subtotal = Decimal("0")
    total_cost = Decimal("0")
    trade_in_discount = Decimal("0")
    db_items = []

    # Detect transaction type
    has_repair = any(i.item_type == TransactionItemType.repair_fee for i in request.cart_items)
    has_trade_in = request.trade_in is not None
    has_software = any(i.item_type == TransactionItemType.software_service for i in request.cart_items)
    has_retail = any(i.item_type == TransactionItemType.retail for i in request.cart_items)

    if has_repair and has_trade_in:
        txn_type = TransactionType.exchange
    elif has_repair:
        txn_type = TransactionType.repair_pickup
    elif has_software and not has_retail:
        txn_type = TransactionType.software_service
    else:
        txn_type = TransactionType.sale

    # Process each cart item
    for cart_item in request.cart_items:
        line_total = cart_item.unit_price * cart_item.quantity

        if cart_item.item_type == TransactionItemType.retail:
            if not cart_item.inventory_item_id:
                raise HTTPException(status_code=400, detail="Retail item requires inventory_item_id")
            inv_result = await db.execute(
                select(InventoryItem).where(
                    InventoryItem.id == cart_item.inventory_item_id, InventoryItem.is_active == True
                )
            )
            inv_item = inv_result.scalar_one_or_none()
            if not inv_item:
                raise HTTPException(status_code=404, detail=f"Inventory item {cart_item.inventory_item_id} not found")

            available = inv_item.stock_quantity - inv_item.allocated_quantity
            if available < cart_item.quantity and not inv_item.allow_backorder:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Insufficient stock for '{inv_item.item_name}'. Available: {available}",
                )
            inv_item.stock_quantity -= cart_item.quantity
            total_cost += inv_item.cost_price * cart_item.quantity

        elif cart_item.item_type == TransactionItemType.repair_fee:
            if not cart_item.repair_ticket_id:
                raise HTTPException(status_code=400, detail="Repair pickup requires repair_ticket_id")
            ticket_result = await db.execute(
                select(RepairTicket).where(RepairTicket.id == cart_item.repair_ticket_id)
            )
            ticket = ticket_result.scalar_one_or_none()
            if not ticket:
                raise HTTPException(status_code=404, detail=f"Repair ticket {cart_item.repair_ticket_id} not found")
            if ticket.current_status != RepairStatus.ready:
                raise HTTPException(
                    status_code=400,
                    detail=f"Ticket {ticket.ticket_number} is not 'Ready for Pickup' (current: {ticket.current_status})",
                )
            # Release allocated parts and mark collected
            await release_all_parts(db, ticket.id)
            ticket.current_status = RepairStatus.collected
            ticket.collected_at = datetime.utcnow()

            # Calculate parts cost for this repair
            parts_cost = sum(
                p.cost_price_at_time * p.quantity for p in ticket.parts_used
            ) if hasattr(ticket, "parts_used") and ticket.parts_used else Decimal("0")
            total_cost += parts_cost

        elif cart_item.item_type == TransactionItemType.software_service:
            # Pure service — no inventory impact, cost is zero
            total_cost += cart_item.cost_price * cart_item.quantity

        subtotal += line_total
        db_items.append(
            TransactionItem(
                item_type=cart_item.item_type,
                description=cart_item.description,
                inventory_item_id=cart_item.inventory_item_id,
                repair_ticket_id=cart_item.repair_ticket_id,
                quantity=cart_item.quantity,
                unit_price=cart_item.unit_price,
                cost_price=cart_item.cost_price,
                line_total=line_total,
            )
        )

    # Process trade-in
    if has_trade_in:
        td = request.trade_in
        trade_in_discount = td.deducted_value
        # Create used phone inventory entry
        used_phone = InventoryItem(
            item_type=ItemType.used_phone,
            item_name=f"{td.device_brand} {td.device_model} (Trade-In)",
            brand=td.device_brand,
            imei_serial=td.imei,
            cost_price=td.deducted_value,
            retail_price=td.deducted_value,
            stock_quantity=1,
            condition_grade=td.condition_grade,
            notes=td.notes,
            low_stock_threshold=0,
        )
        db.add(used_phone)
        db_items.append(
            TransactionItem(
                item_type=TransactionItemType.trade_in_credit,
                description=f"Trade-In: {td.device_brand} {td.device_model} (IMEI: {td.imei})",
                quantity=1,
                unit_price=-td.deducted_value,
                cost_price=Decimal("0"),
                line_total=-td.deducted_value,
            )
        )

    total_amount = subtotal - trade_in_discount
    if total_amount < 0:
        total_amount = Decimal("0")

    change_given = None
    if request.cash_tendered is not None:
        if request.cash_tendered < total_amount:
            raise HTTPException(status_code=400, detail="Cash tendered is less than total amount")
        change_given = request.cash_tendered - total_amount

    transaction = Transaction(
        invoice_number=generate_invoice_number(),
        transaction_type=txn_type,
        customer_id=request.customer_id,
        cashier_id=cashier_id,
        register_session_id=session_id,
        subtotal=subtotal,
        trade_in_discount=trade_in_discount,
        total_amount=total_amount,
        cash_tendered=request.cash_tendered,
        change_given=change_given,
        payment_method=request.payment_method,
        notes=request.notes,
    )
    db.add(transaction)
    await db.flush()  # Get transaction.id

    for item in db_items:
        item.transaction_id = transaction.id
        db.add(item)

    # Award loyalty points (1 point per 100 DA)
    if request.customer_id:
        cust_result = await db.execute(select(Customer).where(Customer.id == request.customer_id))
        customer = cust_result.scalar_one_or_none()
        if customer:
            points_earned = int(total_amount / 100)
            customer.total_loyalty_points += points_earned

    await db.commit()

    # Reload with relationships
    result = await db.execute(
        select(Transaction)
        .options(selectinload(Transaction.items), selectinload(Transaction.customer), selectinload(Transaction.cashier))
        .where(Transaction.id == transaction.id)
    )
    return result.scalar_one()

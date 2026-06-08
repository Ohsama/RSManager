import io
from datetime import date, datetime, timezone
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from app.models.transactions import Transaction, TransactionItem
from app.models.repairs import RepairTicket, RepairPartUsed
from app.models.inventory import InventoryItem

HEADER_FILL = PatternFill("solid", fgColor="1E3A5F")
HEADER_FONT = Font(bold=True, color="FFFFFF", size=11)
ALT_FILL = PatternFill("solid", fgColor="F0F4F8")
WARN_FILL = PatternFill("solid", fgColor="FFF3CD")
BORDER = Border(
    left=Side(style="thin", color="CCCCCC"),
    right=Side(style="thin", color="CCCCCC"),
    top=Side(style="thin", color="CCCCCC"),
    bottom=Side(style="thin", color="CCCCCC"),
)


def _style_header_row(ws, row_num: int, col_count: int):
    for col in range(1, col_count + 1):
        cell = ws.cell(row=row_num, column=col)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = BORDER


def _auto_width(ws):
    for col in ws.columns:
        max_len = max((len(str(c.value)) for c in col if c.value), default=10)
        ws.column_dimensions[get_column_letter(col[0].column)].width = min(max_len + 4, 40)


async def generate_financial_report(db: AsyncSession, start_date: date, end_date: date) -> bytes:
    start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
    end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)

    wb = openpyxl.Workbook()

    # ── SHEET 1: Sales Breakdown ──────────────────────────────────────────────
    ws1 = wb.active
    ws1.title = "Sales"
    ws1.row_dimensions[1].height = 30
    headers1 = ["Invoice No", "Date", "Type", "Customer", "Cashier", "Subtotal (DA)",
                 "Trade-In Disc (DA)", "Total (DA)", "Payment", "Items Count"]
    for i, h in enumerate(headers1, 1):
        ws1.cell(row=1, column=i, value=h)
    _style_header_row(ws1, 1, len(headers1))

    txn_result = await db.execute(
        select(Transaction)
        .options(selectinload(Transaction.customer), selectinload(Transaction.cashier), selectinload(Transaction.items))
        .where(Transaction.created_at.between(start_dt, end_dt))
        .order_by(Transaction.created_at.desc())
    )
    transactions = txn_result.scalars().all()

    total_revenue = Decimal("0")
    for r_idx, txn in enumerate(transactions, 2):
        fill = ALT_FILL if r_idx % 2 == 0 else None
        row_data = [
            txn.invoice_number,
            txn.created_at.strftime("%Y-%m-%d %H:%M"),
            txn.transaction_type.value,
            txn.customer.full_name if txn.customer else "Walk-in",
            txn.cashier.full_name if txn.cashier else "",
            float(txn.subtotal),
            float(txn.trade_in_discount),
            float(txn.total_amount),
            txn.payment_method.value,
            len(txn.items),
        ]
        for c_idx, val in enumerate(row_data, 1):
            cell = ws1.cell(row=r_idx, column=c_idx, value=val)
            cell.border = BORDER
            if fill:
                cell.fill = fill
        total_revenue += txn.total_amount

    # Totals row
    total_row = len(transactions) + 2
    ws1.cell(row=total_row, column=7, value="TOTAL").font = Font(bold=True)
    ws1.cell(row=total_row, column=8, value=float(total_revenue)).font = Font(bold=True)
    _auto_width(ws1)

    # ── SHEET 2: Repair Metrics ───────────────────────────────────────────────
    ws2 = wb.create_sheet("Repairs")
    headers2 = ["Ticket No", "Device", "Customer", "Technician", "Status",
                 "Created", "Collected", "Days Open", "Parts Cost (DA)", "Service Fee (DA)", "Profit (DA)"]
    for i, h in enumerate(headers2, 1):
        ws2.cell(row=1, column=i, value=h)
    _style_header_row(ws2, 1, len(headers2))

    rep_result = await db.execute(
        select(RepairTicket)
        .options(
            selectinload(RepairTicket.customer),
            selectinload(RepairTicket.technician),
            selectinload(RepairTicket.parts_used),
        )
        .where(RepairTicket.created_at.between(start_dt, end_dt))
        .order_by(RepairTicket.created_at.desc())
    )
    tickets = rep_result.scalars().all()

    for r_idx, t in enumerate(tickets, 2):
        parts_cost = sum(p.cost_price_at_time * p.quantity for p in t.parts_used) if t.parts_used else Decimal("0")
        fee = t.actual_service_fee or Decimal("0")
        profit = fee - parts_cost
        days = (t.collected_at - t.created_at).days if t.collected_at else (datetime.now(timezone.utc) - t.created_at).days
        fill = ALT_FILL if r_idx % 2 == 0 else None
        row_data = [
            t.ticket_number,
            f"{t.device_brand} {t.device_model}",
            t.customer.full_name if t.customer else "",
            t.technician.full_name if t.technician else "Unassigned",
            t.current_status.value,
            t.created_at.strftime("%Y-%m-%d"),
            t.collected_at.strftime("%Y-%m-%d") if t.collected_at else "-",
            days,
            float(parts_cost),
            float(fee),
            float(profit),
        ]
        for c_idx, val in enumerate(row_data, 1):
            cell = ws2.cell(row=r_idx, column=c_idx, value=val)
            cell.border = BORDER
            if fill:
                cell.fill = fill
    _auto_width(ws2)

    # ── SHEET 3: Inventory Status ─────────────────────────────────────────────
    ws3 = wb.create_sheet("Inventory")
    headers3 = ["ID", "Type", "Name", "Brand", "Barcode", "IMEI",
                 "Stock", "Allocated", "Available", "Cost (DA)", "Price (DA)", "Stock Value (DA)", "Low Stock"]
    for i, h in enumerate(headers3, 1):
        ws3.cell(row=1, column=i, value=h)
    _style_header_row(ws3, 1, len(headers3))

    inv_result = await db.execute(
        select(InventoryItem).where(InventoryItem.is_active == True).order_by(InventoryItem.item_type, InventoryItem.item_name)
    )
    items = inv_result.scalars().all()

    for r_idx, item in enumerate(items, 2):
        available = item.stock_quantity - item.allocated_quantity
        is_low = item.stock_quantity <= item.low_stock_threshold
        fill = WARN_FILL if is_low else (ALT_FILL if r_idx % 2 == 0 else None)
        row_data = [
            item.id,
            item.item_type.value,
            item.item_name,
            item.brand or "",
            item.barcode or "",
            item.imei_serial or "",
            item.stock_quantity,
            item.allocated_quantity,
            available,
            float(item.cost_price),
            float(item.retail_price),
            float(item.cost_price * item.stock_quantity),
            "⚠ LOW" if is_low else "OK",
        ]
        for c_idx, val in enumerate(row_data, 1):
            cell = ws3.cell(row=r_idx, column=c_idx, value=val)
            cell.border = BORDER
            if fill:
                cell.fill = fill
    _auto_width(ws3)

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.read()

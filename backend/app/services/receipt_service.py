import io
import logging
from datetime import datetime
from decimal import Decimal
from typing import Optional
from app.core.config import settings

logger = logging.getLogger(__name__)


async def generate_pdf_receipt(transaction, shop_name: str = None) -> bytes:
    """Generate A5 PDF receipt using ReportLab."""
    from reportlab.lib.pagesizes import A5
    from reportlab.lib.units import mm
    from reportlab.lib import colors
    from reportlab.pdfgen import canvas as rl_canvas
    from reportlab.platypus import Table, TableStyle

    name = shop_name or settings.SHOP_NAME
    buf = io.BytesIO()
    w, h = A5
    c = rl_canvas.Canvas(buf, pagesize=A5)

    # Header
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(w / 2, h - 20 * mm, name)
    if settings.SHOP_PHONE:
        c.setFont("Helvetica", 9)
        c.drawCentredString(w / 2, h - 26 * mm, f"Tel: {settings.SHOP_PHONE}")
    if settings.SHOP_ADDRESS:
        c.setFont("Helvetica", 9)
        c.drawCentredString(w / 2, h - 31 * mm, settings.SHOP_ADDRESS)

    c.setLineWidth(0.5)
    c.line(10 * mm, h - 34 * mm, w - 10 * mm, h - 34 * mm)

    # Invoice info
    c.setFont("Helvetica", 9)
    c.drawString(10 * mm, h - 40 * mm, f"Invoice: {transaction.invoice_number}")
    c.drawString(10 * mm, h - 45 * mm, f"Date: {transaction.created_at.strftime('%Y-%m-%d %H:%M')}")
    cashier_name = transaction.cashier.full_name if transaction.cashier else "Staff"
    c.drawString(10 * mm, h - 50 * mm, f"Cashier: {cashier_name}")
    customer_name = transaction.customer.full_name if transaction.customer else "Walk-in"
    c.drawString(10 * mm, h - 55 * mm, f"Customer: {customer_name}")

    c.line(10 * mm, h - 58 * mm, w - 10 * mm, h - 58 * mm)

    # Items table
    table_data = [["Description", "Qty", "Price (DA)", "Total (DA)"]]
    for item in transaction.items:
        table_data.append([
            item.description[:30],
            str(item.quantity),
            f"{float(item.unit_price):,.0f}",
            f"{float(item.line_total):,.0f}",
        ])

    tbl = Table(table_data, colWidths=[70 * mm, 15 * mm, 30 * mm, 30 * mm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A5F")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F0F4F8")]),
        ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#CCCCCC")),
    ]))
    tbl.wrapOn(c, w, h)
    tbl_h = len(table_data) * 7 * mm
    tbl.drawOn(c, 10 * mm, h - 62 * mm - tbl_h)

    # Totals
    y = h - 65 * mm - tbl_h
    c.line(10 * mm, y, w - 10 * mm, y)
    y -= 6 * mm
    if float(transaction.trade_in_discount) > 0:
        c.setFont("Helvetica", 9)
        c.drawString(10 * mm, y, "Trade-In Discount:")
        c.drawRightString(w - 10 * mm, y, f"-{float(transaction.trade_in_discount):,.0f} DA")
        y -= 6 * mm

    c.setFont("Helvetica-Bold", 12)
    c.drawString(10 * mm, y, "TOTAL:")
    c.drawRightString(w - 10 * mm, y, f"{float(transaction.total_amount):,.0f} DA")
    y -= 6 * mm

    c.setFont("Helvetica", 9)
    if transaction.cash_tendered:
        c.drawString(10 * mm, y, "Cash Tendered:")
        c.drawRightString(w - 10 * mm, y, f"{float(transaction.cash_tendered):,.0f} DA")
        y -= 5 * mm
    if transaction.change_given:
        c.drawString(10 * mm, y, "Change:")
        c.drawRightString(w - 10 * mm, y, f"{float(transaction.change_given):,.0f} DA")
        y -= 5 * mm

    c.line(10 * mm, y, w - 10 * mm, y)
    y -= 8 * mm
    c.setFont("Helvetica-Oblique", 9)
    c.drawCentredString(w / 2, y, "Thank you for choosing Khaled RepairShop!")
    c.drawCentredString(w / 2, y - 5 * mm, "شكراً لزيارتكم")

    c.save()
    buf.seek(0)
    return buf.read()


async def print_thermal_receipt(transaction, printer_host: str, printer_port: int = 9100) -> bool:
    """Print to ESC/POS thermal printer. Returns True on success, False on failure."""
    try:
        from escpos.printer import Network
        p = Network(printer_host, printer_port)
        p.set(align="center", bold=True, height=2, width=2)
        p.text(f"{settings.SHOP_NAME}\n")
        p.set(align="center", bold=False, height=1, width=1)
        if settings.SHOP_PHONE:
            p.text(f"Tel: {settings.SHOP_PHONE}\n")
        p.text("-" * 32 + "\n")
        p.set(align="left")
        p.text(f"Invoice: {transaction.invoice_number}\n")
        p.text(f"Date: {transaction.created_at.strftime('%Y-%m-%d %H:%M')}\n")
        cashier_name = transaction.cashier.full_name if transaction.cashier else "Staff"
        p.text(f"Cashier: {cashier_name}\n")
        customer_name = transaction.customer.full_name if transaction.customer else "Walk-in"
        p.text(f"Customer: {customer_name}\n")
        p.text("-" * 32 + "\n")
        for item in transaction.items:
            desc = item.description[:20]
            price = f"{float(item.line_total):,.0f} DA"
            p.text(f"{desc:<20}{price:>12}\n")
        p.text("-" * 32 + "\n")
        if float(transaction.trade_in_discount) > 0:
            p.text(f"{'Trade-In:':<20}{'-' + str(int(transaction.trade_in_discount)):>12} DA\n")
        p.set(bold=True)
        p.text(f"{'TOTAL:':<20}{float(transaction.total_amount):>10,.0f} DA\n")
        p.set(bold=False)
        if transaction.cash_tendered:
            p.text(f"{'Cash:':<20}{float(transaction.cash_tendered):>10,.0f} DA\n")
        if transaction.change_given:
            p.text(f"{'Change:':<20}{float(transaction.change_given):>10,.0f} DA\n")
        p.text("-" * 32 + "\n")
        p.set(align="center")
        p.text("Thank you! Come again.\n")
        p.text("شكراً لزيارتكم\n")
        p.cut()
        return True
    except Exception as e:
        logger.warning(f"Thermal printer unavailable ({printer_host}:{printer_port}): {e}")
        return False


async def generate_repair_label_pdf(ticket) -> bytes:
    """Generate a small label PDF (80mm x 40mm) to stick on the repaired device."""
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas as rl_canvas
    from reportlab.graphics.barcode import code128

    buf = io.BytesIO()
    w, h = 80 * mm, 40 * mm
    c = rl_canvas.Canvas(buf, pagesize=(w, h))

    # Bold Header: Ticket Number
    c.setFont("Helvetica-Bold", 11)
    c.drawString(4 * mm, h - 8 * mm, f"TKT: {ticket.ticket_number}")
    c.setLineWidth(0.5)
    c.line(4 * mm, h - 10 * mm, w - 4 * mm, h - 10 * mm)

    # Details
    c.setFont("Helvetica", 8)
    client_name = ticket.customer.full_name if ticket.customer else "N/A"
    client_phone = ticket.customer.phone if ticket.customer else "N/A"
    c.drawString(4 * mm, h - 15 * mm, f"Client: {client_name[:25]}")
    c.drawString(4 * mm, h - 22 * mm, f"Phone: {client_phone}")

    # Footer date
    c.setFont("Helvetica", 7)
    c.drawRightString(w - 4 * mm, 3 * mm, ticket.created_at.strftime('%Y-%m-%d %H:%M'))

    # Barcode
    try:
        barcode = code128.Code128(ticket.barcode, barHeight=8 * mm, barWidth=0.3 * mm)
        barcode.drawOn(c, 4 * mm, 3 * mm)
    except Exception as e:
        logger.error(f"Error rendering barcode for repair label: {e}")

    c.save()
    buf.seek(0)
    return buf.read()


async def generate_repair_deposit_pdf(ticket, shop_name: str = None) -> bytes:
    """Generate an A5 PDF client copy of the repair intake/deposit receipt."""
    from reportlab.lib.pagesizes import A5
    from reportlab.lib.units import mm
    from reportlab.lib import colors
    from reportlab.pdfgen import canvas as rl_canvas
    from reportlab.platypus import Table, TableStyle
    from reportlab.graphics.barcode import code128

    name = shop_name or settings.SHOP_NAME
    buf = io.BytesIO()
    w, h = A5
    c = rl_canvas.Canvas(buf, pagesize=A5)

    # Header
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(w / 2, h - 20 * mm, name)
    if settings.SHOP_PHONE:
        c.setFont("Helvetica", 9)
        c.drawCentredString(w / 2, h - 26 * mm, f"Tel: {settings.SHOP_PHONE}")
    if settings.SHOP_ADDRESS:
        c.setFont("Helvetica", 9)
        c.drawCentredString(w / 2, h - 31 * mm, settings.SHOP_ADDRESS)

    c.setLineWidth(0.5)
    c.line(10 * mm, h - 34 * mm, w - 10 * mm, h - 34 * mm)

    # Receipt Title
    c.setFont("Helvetica-Bold", 12)
    c.drawString(10 * mm, h - 42 * mm, "BON DE RECEPTION - REPAIRS DEPOSIT")
    c.setFont("Helvetica", 9)
    c.drawRightString(w - 10 * mm, h - 42 * mm, f"Ticket No: {ticket.ticket_number}")
    c.drawString(10 * mm, h - 47 * mm, f"Date: {ticket.created_at.strftime('%Y-%m-%d %H:%M')}")
    
    c.line(10 * mm, h - 50 * mm, w - 10 * mm, h - 50 * mm)

    # Customer and Device Details in Table
    client_name = ticket.customer.full_name if ticket.customer else "N/A"
    client_phone = ticket.customer.phone if ticket.customer else "N/A"
    
    details_data = [
        ["Client Name / Nom:", client_name, "Brand / Marque:", ticket.device_brand],
        ["Client Phone / Tel:", client_phone, "Model / Modele:", ticket.device_model],
        ["IMEI / Serial No:", ticket.imei_serial or "N/A", "Lock Type / Securise:", ticket.lock_type.value],
        ["Lock Code / Passcode:", ticket.security_lock or "N/A", "Est. Cost / Cout Est.:", f"{float(ticket.estimated_cost or 0.0):,.0f} DA"],
    ]

    tbl = Table(details_data, colWidths=[40 * mm, 30 * mm, 35 * mm, 30 * mm])
    tbl.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#CCCCCC")),
        ("PADDING", (0, 0), (-1, -1), 4),
    ]))
    tbl.wrapOn(c, w, h)
    tbl.drawOn(c, 10 * mm, h - 85 * mm)

    c.line(10 * mm, h - 88 * mm, w - 10 * mm, h - 88 * mm)

    # Reported Fault & Intake Condition Notes
    c.setFont("Helvetica-Bold", 9)
    c.drawString(10 * mm, h - 94 * mm, "Reported Fault / Panne declaree:")
    c.setFont("Helvetica", 8.5)
    c.drawString(12 * mm, h - 99 * mm, ticket.reported_fault[:80])
    if len(ticket.reported_fault) > 80:
        c.drawString(12 * mm, h - 103 * mm, ticket.reported_fault[80:160])

    c.setFont("Helvetica-Bold", 9)
    c.drawString(10 * mm, h - 110 * mm, "State of Device / Etat de l'appareil:")
    c.setFont("Helvetica", 8.5)
    intake_notes = ticket.intake_condition_notes or "N/A"
    c.drawString(12 * mm, h - 115 * mm, intake_notes[:80])
    if len(intake_notes) > 80:
        c.drawString(12 * mm, h - 119 * mm, intake_notes[80:160])

    c.line(10 * mm, h - 125 * mm, w - 10 * mm, h - 125 * mm)

    # Legal Terms & Signature
    c.setFont("Helvetica-Oblique", 7.5)
    c.drawString(10 * mm, h - 132 * mm, "Note: Veuillez conserver ce bon pour retirer votre appareil. Nous ne sommes pas")
    c.drawString(10 * mm, h - 136 * mm, "responsables des donnees sur l'appareil. Les appareils non retires apres 60 jours")
    c.drawString(10 * mm, h - 140 * mm, "seront vendus pour couvrir les frais de reparation.")

    y = h - 158 * mm
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(15 * mm, y, "Signature Client")
    c.drawRightString(w - 15 * mm, y, "Signature Atelier")

    # Empty signature lines
    c.setLineWidth(0.5)
    c.setStrokeColor(colors.HexColor("#777777"))
    c.line(12 * mm, y - 12 * mm, 45 * mm, y - 12 * mm)
    c.line(w - 45 * mm, y - 12 * mm, w - 12 * mm, y - 12 * mm)

    # Barcode at bottom
    try:
        barcode = code128.Code128(ticket.barcode, barHeight=12 * mm, barWidth=0.4 * mm)
        barcode_width = barcode.width
        barcode.drawOn(c, (w - barcode_width) / 2, 5 * mm)
    except Exception as e:
        logger.error(f"Error rendering barcode for receipt: {e}")

    c.save()
    buf.seek(0)
    return buf.read()


async def generate_barcode_pdf(item) -> bytes:
    """Generate a small barcode label PDF (50mm x 25mm)."""
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas as rl_canvas
    from reportlab.graphics.barcode import code128

    buf = io.BytesIO()
    w, h = 50 * mm, 25 * mm
    c = rl_canvas.Canvas(buf, pagesize=(w, h))

    # Text: Item Name
    c.setFont("Helvetica-Bold", 7)
    item_name = item.item_name[:25]
    c.drawCentredString(w / 2, h - 4 * mm, item_name)

    # Barcode
    barcode_value = item.barcode or ""
    try:
        # Code128 automatically handles numbers and alphanumeric
        barcode = code128.Code128(barcode_value, barHeight=10 * mm, barWidth=0.3 * mm)
        barcode_width = barcode.width
        x_offset = max(1 * mm, (w - barcode_width) / 2)
        barcode.drawOn(c, x_offset, 6 * mm)
    except Exception as e:
        logger.error(f"Error rendering barcode graphics: {e}")
        c.setFont("Helvetica", 8)
        c.drawCentredString(w / 2, h / 2, f"*{barcode_value}*")

    # Text: Barcode value and Price
    c.setFont("Helvetica", 6)
    c.drawCentredString(w / 2, 3 * mm, f"{barcode_value}  |  {float(item.retail_price):,.0f} DA")

    c.save()
    buf.seek(0)
    return buf.read()


async def generate_purchase_order_pdf(order, shop_name: str = None) -> bytes:
    """Generate A5 PDF for a Purchase Order (Bon d'Achat)."""
    from reportlab.lib.pagesizes import A5
    from reportlab.lib.units import mm
    from reportlab.lib import colors
    from reportlab.pdfgen import canvas as rl_canvas
    from reportlab.platypus import Table, TableStyle

    name = shop_name or settings.SHOP_NAME
    buf = io.BytesIO()
    w, h = A5
    c = rl_canvas.Canvas(buf, pagesize=A5)

    # Header
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(w / 2, h - 20 * mm, name)
    if settings.SHOP_PHONE:
        c.setFont("Helvetica", 9)
        c.drawCentredString(w / 2, h - 26 * mm, f"Tel: {settings.SHOP_PHONE}")
    if settings.SHOP_ADDRESS:
        c.setFont("Helvetica", 9)
        c.drawCentredString(w / 2, h - 31 * mm, settings.SHOP_ADDRESS)

    c.setLineWidth(0.5)
    c.line(10 * mm, h - 34 * mm, w - 10 * mm, h - 34 * mm)

    # Document Title
    c.setFont("Helvetica-Bold", 12)
    c.drawString(10 * mm, h - 42 * mm, "BON D'ACHAT (PURCHASE ORDER)")
    c.setFont("Helvetica", 9)
    c.drawRightString(w - 10 * mm, h - 42 * mm, f"Order: {order.purchase_number}")
    c.drawString(10 * mm, h - 47 * mm, f"Date: {order.created_at.strftime('%Y-%m-%d %H:%M')}")
    supplier_name = order.supplier.name if order.supplier else "N/A"
    c.drawString(10 * mm, h - 52 * mm, f"Supplier / Fournisseur: {supplier_name}")

    c.line(10 * mm, h - 55 * mm, w - 10 * mm, h - 55 * mm)

    # Items table
    table_data = [["Item Description / Article", "Qty", "Cost (DA)", "Subtotal (DA)"]]
    for item in order.items:
        item_name = item.inventory_item.item_name if item.inventory_item else "Unknown"
        sub = float(item.quantity * item.cost_price)
        table_data.append([
            item_name[:30],
            str(item.quantity),
            f"{float(item.cost_price):,.0f}",
            f"{sub:,.0f}",
        ])

    tbl = Table(table_data, colWidths=[70 * mm, 15 * mm, 30 * mm, 30 * mm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F1F5F9")]),
        ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#CCCCCC")),
    ]))
    tbl.wrapOn(c, w, h)
    tbl_h = len(table_data) * 7 * mm
    tbl.drawOn(c, 10 * mm, h - 59 * mm - tbl_h)

    # Totals
    y = h - 62 * mm - tbl_h
    c.line(10 * mm, y, w - 10 * mm, y)
    y -= 8 * mm
    c.setFont("Helvetica-Bold", 12)
    c.drawString(10 * mm, y, "TOTAL ACHAT:")
    c.drawRightString(w - 10 * mm, y, f"{float(order.total_amount):,.0f} DA")

    if order.notes:
        y -= 10 * mm
        c.setFont("Helvetica-Bold", 8)
        c.drawString(10 * mm, y, "Notes:")
        c.setFont("Helvetica", 8)
        c.drawString(10 * mm, y - 4 * mm, order.notes)

    c.save()
    buf.seek(0)
    return buf.read()

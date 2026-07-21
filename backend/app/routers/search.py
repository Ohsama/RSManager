from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, cast, String
from app.core.database import get_db
from app.models.inventory import InventoryItem
from app.models.customers import Customer
from app.models.repairs import RepairTicket
from app.models.suppliers import PurchaseOrder, Supplier
from app.routers.auth import get_current_user

router = APIRouter(prefix="/search", tags=["search"])


@router.get("")
async def global_search(
    q: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if not q or len(q.strip()) < 2:
        return {"query": q, "results": {}}

    term = f"%{q.strip()}%"
    results: dict = {}

    # --- Inventory Items ---
    inv_q = await db.execute(
        select(InventoryItem).where(
            or_(
                InventoryItem.item_name.ilike(term),
                InventoryItem.brand.ilike(term),
                InventoryItem.barcode.ilike(term),
                InventoryItem.imei_serial.ilike(term),
            )
        ).limit(6)
    )
    inv_items = inv_q.scalars().all()
    if inv_items:
        results["inventory"] = [
            {
                "id": i.id,
                "label": f"{i.brand or ''} {i.item_name}".strip(),
                "sub": f"Stock: {i.stock_quantity} | {i.item_type.value}",
                "url": "/inventory",
            }
            for i in inv_items
        ]

    # --- Customers ---
    cust_q = await db.execute(
        select(Customer).where(
            or_(
                Customer.full_name.ilike(term),
                Customer.phone.ilike(term),
                Customer.email.ilike(term),
            )
        ).limit(6)
    )
    customers = cust_q.scalars().all()
    if customers:
        results["customers"] = [
            {
                "id": c.id,
                "label": c.full_name,
                "sub": c.phone or c.email or "",
                "url": "/customers",
            }
            for c in customers
        ]

    # --- Repair Tickets ---
    repair_q = await db.execute(
        select(RepairTicket).where(
            or_(
                RepairTicket.ticket_number.ilike(term),
                RepairTicket.device_brand.ilike(term),
                RepairTicket.device_model.ilike(term),
                RepairTicket.reported_fault.ilike(term),
                RepairTicket.barcode.ilike(term),
            )
        ).limit(6)
    )
    repairs = repair_q.scalars().all()
    if repairs:
        results["repairs"] = [
            {
                "id": r.id,
                "label": f"#{r.ticket_number} — {r.device_brand} {r.device_model}",
                "sub": r.reported_fault[:60] if r.reported_fault else r.current_status.value,
                "url": "/repairs",
            }
            for r in repairs
        ]

    # --- Purchase Orders ---
    purchase_q = await db.execute(
        select(PurchaseOrder).join(Supplier).where(
            or_(
                PurchaseOrder.purchase_number.ilike(term),
                PurchaseOrder.notes.ilike(term),
                Supplier.name.ilike(term),
            )
        ).limit(6)
    )
    purchases = purchase_q.scalars().all()
    if purchases:
        results["purchases"] = [
            {
                "id": p.id,
                "label": f"Bon #{p.purchase_number}",
                "sub": f"Total: {p.total_amount} DZD | {p.status.value}",
                "url": "/purchases",
            }
            for p in purchases
        ]

    # --- Suppliers ---
    supp_q = await db.execute(
        select(Supplier).where(
            or_(
                Supplier.name.ilike(term),
                Supplier.contact_name.ilike(term),
                Supplier.phone.ilike(term),
            )
        ).limit(4)
    )
    suppliers = supp_q.scalars().all()
    if suppliers:
        results["suppliers"] = [
            {
                "id": s.id,
                "label": s.name,
                "sub": s.phone or s.contact_name or "",
                "url": "/suppliers",
            }
            for s in suppliers
        ]

    return {"query": q, "results": results}

"""
RSManager - Full API Test Suite
Tests all features: auth, inventory, customers, repairs, suppliers, purchases, POS, finance
"""
import httpx
import json
import sys
import io

# Force UTF-8 output on Windows
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

BASE = "http://127.0.0.1:8000/api/v1"
client = httpx.Client(timeout=15)

PASS = "[PASS]"
FAIL = "[FAIL]"
results = []

def test(name, ok, detail=""):
    status = PASS if ok else FAIL
    results.append((name, ok, detail))
    print(f"  {status} {name}" + (f" -- {detail}" if detail else ""))

def section(title):
    print(f"\n{'='*55}")
    print(f"  {title}")
    print(f"{'='*55}")

token = None
customer_id = None
repair_id = None
ticket_number = None
inventory_id = None
supplier_id = None
purchase_id = None
register_id = None

# ─────────────────────────────────────────────
section("1. HEALTH CHECK")
# ─────────────────────────────────────────────
try:
    r = client.get("http://127.0.0.1:8000/health")
    test("GET /health", r.status_code == 200, r.json().get("status"))
except Exception as e:
    test("GET /health", False, str(e))

# ─────────────────────────────────────────────
section("2. AUTHENTICATION")
# ─────────────────────────────────────────────
try:
    r = client.post(f"{BASE}/auth/login", data={"username": "owner", "password": "admin123"})
    ok = r.status_code == 200 and "access_token" in r.json()
    token = r.json().get("access_token") if ok else None
    test("POST /auth/login (owner/admin123)", ok, f"token={'OK' if token else 'MISSING'}")
except Exception as e:
    test("POST /auth/login", False, str(e))

try:
    r = client.post(f"{BASE}/auth/pin-login", json={"username": "owner", "pin": "1234"})
    ok = r.status_code == 200 and "access_token" in r.json()
    test("POST /auth/pin-login (1234)", ok)
except Exception as e:
    test("POST /auth/pin-login", False, str(e))

if not token:
    print("\n[FATAL] Cannot continue tests without auth token. Exiting.")
    sys.exit(1)

headers = {"Authorization": f"Bearer {token}"}

# ─────────────────────────────────────────────
section("3. USERS")
# ─────────────────────────────────────────────
try:
    r = client.get(f"{BASE}/users", headers=headers)
    test("GET /users", r.status_code == 200, f"{len(r.json())} users")
except Exception as e:
    test("GET /users", False, str(e))

try:
    r = client.post(f"{BASE}/users", headers=headers, json={
        "username": "test_tech", "full_name": "Test Technician",
        "password": "test123", "role": "technician"
    })
    ok = r.status_code in (200, 201, 409)
    test("POST /users (create technician)", ok, f"status={r.status_code}")
except Exception as e:
    test("POST /users", False, str(e))

# ─────────────────────────────────────────────
section("4. INVENTORY")
# ─────────────────────────────────────────────
try:
    r = client.post(f"{BASE}/inventory", headers=headers, json={
        "item_type": "spare_part",
        "item_name": "iPhone 13 Screen",
        "brand": "Apple",
        "cost_price": 8500,
        "retail_price": 12000,
        "stock_quantity": 5,
        "low_stock_threshold": 2,
        "compatibility_models": ["iPhone 13", "iPhone 13 Pro"]
    })
    ok = r.status_code in (200, 201)
    if ok:
        inventory_id = r.json().get("id")
    test("POST /inventory (add iPhone 13 screen)", ok, f"id={inventory_id}")
except Exception as e:
    test("POST /inventory", False, str(e))

try:
    r = client.get(f"{BASE}/inventory", headers=headers)
    test("GET /inventory", r.status_code == 200, f"{len(r.json())} items")
except Exception as e:
    test("GET /inventory", False, str(e))

try:
    r = client.get(f"{BASE}/inventory?search=iphone", headers=headers)
    test("GET /inventory?search=iphone", r.status_code == 200, f"{len(r.json())} items")
except Exception as e:
    test("GET /inventory (search)", False, str(e))

# ─────────────────────────────────────────────
section("5. CUSTOMERS")
# ─────────────────────────────────────────────
try:
    r = client.post(f"{BASE}/customers", headers=headers, json={
        "full_name": "Mohammed Benali",
        "phone": "0551234567",
        "email": "m.benali@test.com"
    })
    ok = r.status_code in (200, 201)
    if ok:
        customer_id = r.json().get("id")
    test("POST /customers (create customer)", ok, f"id={customer_id}")
except Exception as e:
    test("POST /customers", False, str(e))

try:
    r = client.get(f"{BASE}/customers", headers=headers)
    test("GET /customers", r.status_code == 200, f"{len(r.json())} customers")
except Exception as e:
    test("GET /customers", False, str(e))

try:
    if customer_id:
        r = client.get(f"{BASE}/customers/{customer_id}", headers=headers)
        test("GET /customers/{id}", r.status_code == 200, r.json().get("full_name"))
except Exception as e:
    test("GET /customers/{id}", False, str(e))

# ─────────────────────────────────────────────
section("6. REPAIRS")
# ─────────────────────────────────────────────
try:
    r = client.post(f"{BASE}/repairs", headers=headers, json={
        "customer_id": customer_id,
        "device_brand": "Apple",
        "device_model": "iPhone 13 Pro",
        "imei_serial": "356789123456789",
        "lock_type": "pin",
        "security_lock": "1234",
        "reported_fault": "Screen is completely black, device powers on but no display",
        "intake_condition_notes": "Minor scratches on back cover, no cracks",
        "estimated_cost": 12000
    })
    ok = r.status_code in (200, 201)
    if ok:
        repair_id = r.json().get("id")
        ticket_number = r.json().get("ticket_number")
    test("POST /repairs (create ticket)", ok, f"ticket={ticket_number}")
except Exception as e:
    test("POST /repairs", False, str(e))

try:
    r = client.get(f"{BASE}/repairs/kanban", headers=headers)
    test("GET /repairs/kanban (no 500 error)", r.status_code == 200)
except Exception as e:
    test("GET /repairs/kanban", False, str(e))

try:
    if repair_id:
        r = client.put(f"{BASE}/repairs/{repair_id}/status", headers=headers,
                       json={"new_status": "diagnosed"})
        test("PUT /repairs/{id}/status (received→diagnosed)", r.status_code == 200)
except Exception as e:
    test("PUT /repairs/{id}/status", False, str(e))

try:
    if repair_id and inventory_id:
        r = client.post(f"{BASE}/repairs/{repair_id}/parts", headers=headers,
                        json={"inventory_item_id": inventory_id, "quantity": 1})
        test("POST /repairs/{id}/parts (allocate part)", r.status_code in (200, 201, 409))
except Exception as e:
    test("POST /repairs/{id}/parts", False, str(e))

try:
    if repair_id:
        r = client.get(f"{BASE}/repairs/{repair_id}/label/pdf", headers=headers)
        test("GET /repairs/{id}/label/pdf", r.status_code == 200,
             f"content-type={r.headers.get('content-type','?')[:15]}")
except Exception as e:
    test("GET /repairs/{id}/label/pdf", False, str(e))

try:
    if repair_id:
        r = client.get(f"{BASE}/repairs/{repair_id}/receipt/pdf", headers=headers)
        test("GET /repairs/{id}/receipt/pdf", r.status_code == 200,
             f"size={len(r.content)}B")
except Exception as e:
    test("GET /repairs/{id}/receipt/pdf", False, str(e))

# ─────────────────────────────────────────────
section("7. SUPPLIERS & PURCHASES")
# ─────────────────────────────────────────────
try:
    r = client.post(f"{BASE}/suppliers", headers=headers, json={
        "name": "Grosiste Algiers Tech",
        "contact_name": "Karim Mansouri",
        "phone": "0661122334",
        "email": "karim@algiers-tech.dz",
        "address": "Rue des Ateliers, El Harrach, Alger"
    })
    ok = r.status_code in (200, 201)
    if ok:
        supplier_id = r.json().get("id")
    test("POST /suppliers (create supplier)", ok, f"id={supplier_id}")
except Exception as e:
    test("POST /suppliers", False, str(e))

try:
    r = client.get(f"{BASE}/suppliers", headers=headers)
    test("GET /suppliers", r.status_code == 200, f"{len(r.json())} suppliers")
except Exception as e:
    test("GET /suppliers", False, str(e))

try:
    if supplier_id and inventory_id:
        r = client.post(f"{BASE}/purchases", headers=headers, json={
            "supplier_id": supplier_id,
            "notes": "Monthly parts batch invoice #1042",
            "items": [
                {"inventory_item_id": inventory_id, "quantity": 10, "cost_price": 7500}
            ]
        })
        ok = r.status_code in (200, 201)
        if ok:
            purchase_id = r.json().get("id")
            total = r.json().get("total_amount")
        test("POST /purchases (stock-in purchase)", ok, f"id={purchase_id}, total={total}")
except Exception as e:
    test("POST /purchases", False, str(e))

try:
    r = client.get(f"{BASE}/purchases", headers=headers)
    test("GET /purchases", r.status_code == 200, f"{len(r.json())} orders")
except Exception as e:
    test("GET /purchases", False, str(e))

try:
    if supplier_id:
        r = client.get(f"{BASE}/suppliers/{supplier_id}/purchases", headers=headers)
        test("GET /suppliers/{id}/purchases", r.status_code == 200, f"{len(r.json())} orders")
except Exception as e:
    test("GET /suppliers/{id}/purchases", False, str(e))

# Verify stock was updated after purchase
try:
    if inventory_id:
        r = client.get(f"{BASE}/inventory/{inventory_id}", headers=headers)
        qty = r.json().get("stock_quantity")
        cost = r.json().get("cost_price")
        test("Inventory stock updated after purchase", r.status_code == 200 and qty >= 10,
             f"stock={qty}, cost={cost}")
except Exception as e:
    test("Inventory stock updated", False, str(e))

# ─────────────────────────────────────────────
section("8. CASH REGISTER (Open/Close)")
# ─────────────────────────────────────────────
try:
    r = client.post(f"{BASE}/finance/register/open", headers=headers,
                    json={"opening_cash": 5000.0})
    ok = r.status_code in (200, 201, 400, 409)
    if r.status_code in (200, 201):
        register_id = r.json().get("id")
    test("POST /finance/register/open", ok, f"status={r.status_code}")
except Exception as e:
    test("POST /finance/register/open", False, str(e))

try:
    r = client.get(f"{BASE}/finance/register/active", headers=headers)
    test("GET /finance/register/active", r.status_code in (200, 404))
except Exception as e:
    test("GET /finance/register/active", False, str(e))

# ─────────────────────────────────────────────
section("9. POINT OF SALE (POS)")
# ─────────────────────────────────────────────
try:
    if customer_id and inventory_id:
        r = client.post(f"{BASE}/pos/checkout", headers=headers, json={
            "customer_id": customer_id,
            "payment_method": "cash",
            "cash_tendered": 15000,
            "cart_items": [
                {
                    "item_type": "retail",
                    "inventory_item_id": inventory_id,
                    "description": "iPhone 13 Screen (Sale)",
                    "quantity": 1,
                    "unit_price": 12000
                }
            ]
        })
        ok = r.status_code in (200, 201)
        detail = f"status={r.status_code}"
        if r.status_code in (200, 201):
            detail += f", invoice={r.json().get('invoice_number')}"
        test("POST /pos/checkout (sell item)", ok, detail)
except Exception as e:
    test("POST /pos/checkout", False, str(e))

# ─────────────────────────────────────────────
section("10. DASHBOARD & REPORTS")
# ─────────────────────────────────────────────
try:
    r = client.get(f"{BASE}/dashboard/metrics", headers=headers)
    test("GET /dashboard/metrics", r.status_code == 200)
except Exception as e:
    test("GET /dashboard/metrics", False, str(e))

try:
    r = client.get(f"{BASE}/finance/daily-summary", headers=headers)
    test("GET /finance/daily-summary", r.status_code == 200)
except Exception as e:
    test("GET /finance/daily-summary", False, str(e))

try:
    r = client.get(f"{BASE}/reports/financial?start_date=2026-06-01&end_date=2026-06-30", headers=headers)
    test("GET /reports/financial (export)", r.status_code == 200,
         f"size={len(r.content)}B")
except Exception as e:
    test("GET /reports/financial", False, str(e))

# ─────────────────────────────────────────────
# SUMMARY
# ─────────────────────────────────────────────
print(f"\n{'='*55}")
passed = sum(1 for _, ok, _ in results if ok)
failed = sum(1 for _, ok, _ in results if not ok)
total = len(results)
print(f"  RESULTS: {passed}/{total} passed  |  {failed} failed")
print(f"{'='*55}")
if failed > 0:
    print("\n  Failed tests:")
    for name, ok, detail in results:
        if not ok:
            print(f"    {FAIL} {name} — {detail}")
print()
sys.exit(0 if failed == 0 else 1)

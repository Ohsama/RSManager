# RSManager - Point of Sale & Repair Shop Management System

RSManager is a comprehensive full-stack solution built to manage electronics repair shops, inventory, point of sale (POS) transactions, customers, and suppliers.

## Features
- **Point of Sale (POS):** Fast checkout with barcode scanning support, custom items, trade-in discounts, and thermal receipt printing.
- **Repair Ticketing:** Track customer device repairs through custom kanban workflows (Received, Diagnosed, Awaiting Parts, Ready, Collected).
- **Inventory Management:** Track retail items, spare parts, and used phones with low stock alerts and barcode generation.
- **Supplier & Purchase Orders:** Manage suppliers and generate purchase orders to restock inventory automatically.
- **Customer Loyalty:** Track customer history and award loyalty points automatically on purchases.
- **Role-Based Access:** Owner, Manager, Technician, and Cashier roles with secure authentication and PIN codes for cashiers.
- **Analytics Dashboard:** Real-time metrics on sales, profit, and pending repairs.

## Tech Stack
- **Frontend:** React (Vite), TypeScript, TailwindCSS, Zustand
- **Backend:** Python (FastAPI), SQLAlchemy (Async), PostgreSQL
- **Authentication:** JWT & bcrypt
- **PDF Generation:** ReportLab
- **Hardware Integration:** python-escpos (Thermal Printers)

## Setup Instructions

### Backend Setup
1. Navigate to the `backend/` directory.
2. Create a virtual environment: `python -m venv venv`
3. Activate it: `.\venv\Scripts\Activate.ps1` (Windows) or `source venv/bin/activate` (Mac/Linux)
4. Install dependencies: `pip install -r requirements.txt`
5. Copy `.env.example` to `.env` and fill in your PostgreSQL `DATABASE_URL` and `SECRET_KEY`.
6. Run migrations (if Alembic is set up) or start the server to auto-create tables:
   ```bash
   uvicorn app.main:app --reload
   ```

### Frontend Setup
1. Navigate to the `frontend/` directory.
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`

---

*Copyright (c) 2026 Khaled. All Rights Reserved.*

# RSManager

RSManager is a comprehensive, modern Repair Shop Management system built specifically for electronics and mobile repair businesses. It features a robust Python/FastAPI backend and a sleek React/Vite frontend designed for maximum efficiency and a premium user experience.

## Features

- **Repair Tracking (Kanban)**: Track repair tickets through their lifecycle (Received, Diagnosed, In Progress, Ready, Collected, Unrepairable).
- **Inventory Management**: Maintain a catalog of parts, accessories, and components.
- **Point of Sale (POS)**: Quickly ring up customers and print receipts.
- **Customer Management**: Keep track of customer history and repair history.
- **Supplier & Purchase Management**: Manage part restocking efficiently.
- **Device Specifications**: Catalog device models and link them to compatible inventory parts.
- **Offline / Local Deployment**: Built to run as a local desktop application or hosted web app.

## Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.8+)
- **Database**: SQLite (via SQLAlchemy and aiosqlite)
- **Migrations**: Alembic
- **Authentication**: JWT

### Frontend
- **Framework**: React 18, Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **HTTP Client**: Axios

## Getting Started

### Backend Setup
1. Navigate to the `backend` directory.
2. Create a virtual environment: `python -m venv venv`
3. Activate it: `venv\Scripts\activate` (Windows)
4. Install requirements: `pip install -r requirements.txt`
5. Run migrations: `alembic upgrade head`
6. Start the API: `uvicorn app.main:app --reload`

### Frontend Setup
1. Navigate to the `frontend` directory.
2. Install dependencies: `npm install`
3. Start the dev server: `npm run dev`

---

## 📄 License

**All Rights Reserved © 2024–2026 Oussama Boukhalfa**

This project is published for **portfolio and showcase purposes only**.
You may view the source code, but you may NOT copy, modify, distribute,
or use it commercially without explicit written permission from the author.

See [LICENSE](./LICENSE) for full terms.

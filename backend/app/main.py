import os
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from app.routers import (
    auth_router,
    users_router,
    inventory_router,
    customers_router,
    repairs_router,
    pos_router,
    finance_router,
    dashboard_router,
    reports_router,
    suppliers_router,
    purchases_router,
    devices_router,
    search_router,
    upload_router,
)
from app.core.config import settings

app = FastAPI(
    title=f"{settings.SHOP_NAME} — RSManager API",
    version="1.0.0",
    description="Complete repair shop management system",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")
app.include_router(inventory_router, prefix="/api/v1")
app.include_router(customers_router, prefix="/api/v1")
app.include_router(repairs_router, prefix="/api/v1")
app.include_router(pos_router, prefix="/api/v1")
app.include_router(finance_router, prefix="/api/v1")
app.include_router(dashboard_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")
app.include_router(suppliers_router, prefix="/api/v1")
app.include_router(purchases_router, prefix="/api/v1")
app.include_router(devices_router, prefix="/api/v1")
app.include_router(search_router, prefix="/api/v1")
app.include_router(upload_router, prefix="/api/v1")

# Mount uploads directory for serving uploaded files
UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
if not os.path.exists(UPLOADS_DIR):
    os.makedirs(UPLOADS_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")

@app.on_event("startup")
async def startup():
    from app.core.database import engine, Base
    import app.models  # noqa
    
    # Run Alembic migrations to ensure schema is up-to-date (creates tables and alters columns)
    from alembic import command
    from alembic.config import Config
    import os
    
    # Get the directory where alembic.ini is located (backend root)
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    alembic_cfg = Config(os.path.join(backend_dir, "..", "alembic.ini"))
    alembic_cfg.set_main_option("script_location", os.path.join(backend_dir, "..", "alembic"))
    
    try:
        command.upgrade(alembic_cfg, "head")
    except Exception as e:
        print(f"Alembic upgrade failed: {e}")
        # Fallback: Create all tables from scratch if they don't exist
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        # Stamp the database to 'head' so it knows it's up-to-date
        try:
            command.stamp(alembic_cfg, "head")
        except Exception:
            pass
            
    from app.scripts.init_db import create_owner
    await create_owner()
    
    from app.scripts.seed_devices import seed_devices
    await seed_devices()


@app.get("/health")
async def health():
    return {"status": "ok", "shop": settings.SHOP_NAME}


@app.get("/api/v1/health")
async def health_api():
    return {"status": "ok", "shop": settings.SHOP_NAME}


# Serve Static Frontend (for offline portable bundle)
STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static")

if os.path.exists(STATIC_DIR):
    # Mount assets folder
    assets_dir = os.path.join(STATIC_DIR, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    # Catch-all route for SPA (React Router)
    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        # Allow API routes to pass through (they should 404 naturally if not caught above)
        if full_path.startswith("api/"):
            return {"error": "Not found"}
        
        # Check if the requested file exists in static (e.g. favicon, icons.svg)
        file_path = os.path.join(STATIC_DIR, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
            
        # Otherwise, return index.html
        index_path = os.path.join(STATIC_DIR, "index.html")
        if os.path.isfile(index_path):
            return FileResponse(index_path)
        return {"error": "Frontend build not found"}

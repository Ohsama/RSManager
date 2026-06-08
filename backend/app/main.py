from fastapi import FastAPI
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


@app.on_event("startup")
async def startup():
    from app.core.database import engine, Base
    import app.models  # noqa
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


@app.get("/health")
async def health():
    return {"status": "ok", "shop": settings.SHOP_NAME}


@app.get("/api/v1/health")
async def health_api():
    return {"status": "ok", "shop": settings.SHOP_NAME}

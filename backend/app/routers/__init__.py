from .auth import router as auth_router
from .users import router as users_router
from .inventory import router as inventory_router
from .customers import router as customers_router
from .repairs import router as repairs_router
from .pos import router as pos_router
from .finance import router as finance_router
from app.routers.dashboard import router as dashboard_router
from app.routers.reports import router as reports_router
from app.routers.suppliers import router as suppliers_router
from app.routers.purchases import router as purchases_router
from app.routers.devices import router as devices_router
from app.routers.search import router as search_router
from app.routers.upload import router as upload_router

__all__ = [
    "auth_router",
    "users_router",
    "inventory_router",
    "customers_router",
    "repairs_router",
    "pos_router",
    "finance_router",
    "dashboard_router",
    "reports_router",
    "suppliers_router",
    "purchases_router",
    "devices_router",
    "search_router",
    "upload_router",
]

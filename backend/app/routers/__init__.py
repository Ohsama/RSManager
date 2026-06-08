from .auth import router as auth_router
from .users import router as users_router
from .inventory import router as inventory_router
from .customers import router as customers_router
from .repairs import router as repairs_router
from .pos import router as pos_router
from .finance import router as finance_router
from .dashboard import router as dashboard_router
from .reports import router as reports_router
from .suppliers import router as suppliers_router
from .purchases import router as purchases_router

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
]

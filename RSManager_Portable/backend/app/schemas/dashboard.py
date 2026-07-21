from pydantic import BaseModel
from typing import List, Dict, Optional
from decimal import Decimal


class LowStockItem(BaseModel):
    id: int
    item_name: str
    item_type: str
    stock_quantity: int
    allocated_quantity: int
    low_stock_threshold: int


class RecentTransaction(BaseModel):
    id: int
    invoice_number: str
    transaction_type: str
    total_amount: Decimal
    customer_name: str
    created_at: str


class DashboardMetrics(BaseModel):
    gross_revenue_today: Decimal
    net_profit_today: Decimal
    cash_in_drawer: Decimal
    total_transactions_today: int
    open_repairs_by_status: Dict[str, int]
    total_open_repairs: int
    low_stock_alerts: List[LowStockItem]
    recent_transactions: List[RecentTransaction]

from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    # SQLite: database file will be created next to the backend folder
    DATABASE_URL: str = "sqlite+aiosqlite:///rsmanager.db"
    SECRET_KEY: str = "change-this-secret-key-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    SHOP_NAME: str = "Khaled RepairShop"
    SHOP_PHONE: Optional[str] = None
    SHOP_ADDRESS: Optional[str] = None
    CURRENCY: str = "DA"

    PRINTER_HOST: Optional[str] = None
    PRINTER_PORT: int = 9100

    LOW_STOCK_DISCREPANCY_THRESHOLD: float = 100.0  # DA

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()

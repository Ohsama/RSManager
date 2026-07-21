import asyncio
import os
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import AsyncSessionLocal, engine, Base
from app.models.users import User, UserRole
from app.core.security import hash_password, hash_pin


async def create_owner():
    """Create tables and seed an initial owner user if none exists."""
    # Create all tables (safe to call multiple times — skips existing tables)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        owner_username = os.getenv("OWNER_USERNAME", "owner")
        owner_password = os.getenv("OWNER_PASSWORD", "admin123")
        owner_name = os.getenv("OWNER_NAME", "Shop Owner")
        owner_pin = os.getenv("OWNER_PIN", "1234")
        owner_email = os.getenv("OWNER_EMAIL", "owner@repair.com")

        result = await db.execute(select(User).where(User.username == owner_username))
        user = result.scalar_one_or_none()
        if user:
            print(f"Owner user '{owner_username}' already exists. Skipping.")
            return

        print(f"Creating owner user '{owner_username}'...")
        owner = User(
            username=owner_username,
            full_name=owner_name,
            email=owner_email,
            role=UserRole.owner,
            hashed_password=hash_password(owner_password),
            hashed_pin=hash_pin(owner_pin),
        )
        db.add(owner)
        await db.commit()
        print(f"Owner created! Login: {owner_username} / {owner_password}  (PIN: {owner_pin})")


if __name__ == "__main__":
    asyncio.run(create_owner())

import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from app.core.database import AsyncSessionLocal, engine, Base
from app.models.users import User, UserRole
from app.core.security import hash_password, hash_pin

def ensure_database_exists():
    import urllib.parse
    from sqlalchemy import create_engine
    from app.core.config import settings
    
    url = settings.DATABASE_URL
    if "+asyncpg" in url:
        url = url.replace("+asyncpg", "")
    
    parsed = urllib.parse.urlparse(url)
    dbname = parsed.path.lstrip('/')
    
    # Connect to the default 'postgres' database to check/create the target database
    postgres_url = url.replace(f"/{dbname}", "/postgres")
    
    sync_engine = create_engine(postgres_url, isolation_level="AUTOCOMMIT")
    with sync_engine.connect() as conn:
        result = conn.execute(
            text(f"SELECT 1 FROM pg_database WHERE datname='{dbname}'")
        )
        exists = result.scalar()
        if not exists:
            print(f"Database '{dbname}' does not exist. Creating it...")
            conn.execute(text(f"CREATE DATABASE {dbname}"))
            print(f"Database '{dbname}' created successfully.")
        else:
            print(f"Database '{dbname}' already exists.")

async def create_owner():
    # Ensure database exists first
    try:
        ensure_database_exists()
    except Exception as e:
        print(f"Warning: Could not verify or create database automatically: {e}")
        print("Make sure PostgreSQL is running and your credentials are correct.")

    # Ensure tables are created first
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        import os
        owner_username = os.getenv("OWNER_USERNAME", "owner")
        owner_password = os.getenv("OWNER_PASSWORD", "admin123")
        owner_name = os.getenv("OWNER_NAME", "Shop Owner")
        owner_pin = os.getenv("OWNER_PIN", "1234")
        owner_email = os.getenv("OWNER_EMAIL", "owner@repair.com")

        result = await db.execute(select(User).where(User.username == owner_username))
        user = result.scalar_one_or_none()
        if user:
            print(f"Owner user '{owner_username}' already exists.")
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
        print(f"Owner created successfully! Login: {owner_username} / {owner_password} (PIN: {owner_pin})")

if __name__ == "__main__":
    asyncio.run(create_owner())


"""Seed the default admin user if none exist. Idempotent."""
import sys, os, asyncio

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(SCRIPT_DIR, "backend"))

env_file = os.path.join(SCRIPT_DIR, "backend", ".env")
if not os.path.exists(env_file):
    with open(env_file, "w") as f:
        f.write("DATABASE_URL=sqlite+aiosqlite:///rsmanager.db\n")
        f.write("SECRET_KEY=SUPER_SECRET_OFFLINE_KEY_CHANGE_ME\n")
        f.write("ALGORITHM=HS256\n")
        f.write("ACCESS_TOKEN_EXPIRE_MINUTES=480\n")
        f.write("SHOP_NAME=My Repair Shop\n")
        f.write("CURRENCY=DA\n")

if os.path.exists(env_file):
    with open(env_file) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())

async def main():
    try:
        from app.core.database import engine, Base, AsyncSessionLocal
        from app.models.users import User, UserRole
        from passlib.context import CryptContext
        from sqlalchemy import select

        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

        async with AsyncSessionLocal() as session:
            result = await session.execute(select(User))
            if result.scalars().first():
                return

            owner = User(
                username="owner",
                full_name="Shop Owner",
                email=None,
                hashed_password=pwd_ctx.hash("admin123"),
                hashed_pin=pwd_ctx.hash("1234"),
                role=UserRole.owner,
                is_active=True,
            )
            session.add(owner)
            await session.commit()
    except Exception as e:
        print(f"Seed warning: {e}", file=sys.stderr)

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())

import asyncio
from app.core.database import AsyncSessionLocal
from app.routers.inventory import get_item_history

async def test_history():
    async with AsyncSessionLocal() as db:
        try:
            res = await get_item_history(1, db=db)
            print("History OK:", res)
        except Exception as e:
            print("History Error:", str(e))
            import traceback
            traceback.print_exc()

asyncio.run(test_history())

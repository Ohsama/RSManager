"""
Seed Redmi & other missing brand models into the device database.
Run from backend directory:
  python seed_redmi_models.py
"""
import sys, os, json, asyncio

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

REDMI_MODELS = [
    # â”€â”€â”€ Redmi Note 13 Series â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 13 Pro+",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13-pro-plus.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz 1.5K", "cpu": "MediaTek Dimensity 7200 Ultra", "ram": "8/12 GB", "storage": "256/512 GB", "battery": "5000 mAh 120W fast charge", "camera": "200MP + 8MP + 2MP triple", "os": "Android 13 / MIUI 14"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 13 Pro",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13-pro.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 7s Gen 2", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "5100 mAh 67W fast charge", "camera": "200MP + 8MP + 2MP triple", "os": "Android 13 / MIUI 14"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 13",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 685", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh 33W fast charge", "camera": "108MP + 8MP + 2MP triple", "os": "Android 13 / MIUI 14"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 13 5G",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13-5g.jpg",
        "specs": {"display": "6.67\" IPS LCD 120Hz", "cpu": "MediaTek Dimensity 6080", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh 33W fast charge", "camera": "108MP + 8MP + 2MP triple", "os": "Android 13 / MIUI 14"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 13R",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13r.jpg",
        "specs": {"display": "6.79\" IPS LCD 90Hz", "cpu": "Snapdragon 4 Gen 2", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh 33W", "camera": "50MP + 2MP dual", "os": "Android 13 / MIUI 14"}
    },
    # â”€â”€â”€ Redmi Note 12 Series â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 12 Pro+",
        "release_year": 2023,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-12-pro-plus.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "MediaTek Dimensity 1080", "ram": "8/12 GB", "storage": "256 GB", "battery": "5000 mAh 120W fast charge", "camera": "200MP + 8MP + 2MP triple", "os": "Android 12 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 12 Pro",
        "release_year": 2023,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-12-pro.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "MediaTek Dimensity 1080", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh 67W fast charge", "camera": "50MP + 8MP + 2MP triple", "os": "Android 12 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 12",
        "release_year": 2023,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-12.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 685", "ram": "4/6/8 GB", "storage": "128 GB", "battery": "5000 mAh 33W fast charge", "camera": "50MP + 8MP + 2MP triple", "os": "Android 12 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 12 5G",
        "release_year": 2023,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-12-5g.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 4 Gen 1", "ram": "4/6/8 GB", "storage": "128 GB", "battery": "5000 mAh 33W fast charge", "camera": "48MP + 8MP + 2MP triple", "os": "Android 12 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 12 Turbo",
        "release_year": 2023,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-12-turbo.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 7+ Gen 2", "ram": "8/12/16 GB", "storage": "128/256/512 GB", "battery": "5000 mAh 67W fast charge", "camera": "64MP + 8MP + 2MP triple", "os": "Android 13 / MIUI 14"}
    },
    # â”€â”€â”€ Redmi Note 11 Series â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 11 Pro+",
        "release_year": 2022,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-11-pro-plus-5g.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "MediaTek Dimensity 920", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "4500 mAh 120W fast charge", "camera": "108MP + 8MP + 2MP triple", "os": "Android 11 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 11 Pro",
        "release_year": 2022,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-11-pro.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 695 5G / MediaTek Helio G96", "ram": "6/8 GB", "storage": "64/128 GB", "battery": "5000 mAh 67W fast charge", "camera": "108MP + 8MP + 2MP triple", "os": "Android 11 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 11",
        "release_year": 2022,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-11.jpg",
        "specs": {"display": "6.43\" AMOLED 90Hz", "cpu": "Snapdragon 680 / MediaTek Helio G88", "ram": "4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh 33W fast charge", "camera": "50MP + 8MP + 2MP + 2MP quad", "os": "Android 11 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 11S",
        "release_year": 2022,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-11s.jpg",
        "specs": {"display": "6.43\" AMOLED 90Hz", "cpu": "MediaTek Helio G96", "ram": "6/8 GB", "storage": "64/128 GB", "battery": "5000 mAh 33W fast charge", "camera": "108MP + 8MP + 2MP + 2MP quad", "os": "Android 11 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 11S 5G",
        "release_year": 2022,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-11s-5g.jpg",
        "specs": {"display": "6.6\" IPS LCD 90Hz", "cpu": "MediaTek Dimensity 810", "ram": "4/6/8 GB", "storage": "64/128 GB", "battery": "5000 mAh 33W fast charge", "camera": "50MP + 8MP + 2MP triple", "os": "Android 11 / MIUI 13"}
    },
    # â”€â”€â”€ Redmi Note 10 Series â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 10 Pro",
        "release_year": 2021,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-10-pro.jpg",
        "specs": {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 732G", "ram": "6/8 GB", "storage": "64/128 GB", "battery": "5020 mAh 33W fast charge", "camera": "108MP + 8MP + 5MP + 2MP quad", "os": "Android 11 / MIUI 12.5"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 10",
        "release_year": 2021,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-10.jpg",
        "specs": {"display": "6.43\" AMOLED 60Hz", "cpu": "Snapdragon 678", "ram": "4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh 33W fast charge", "camera": "48MP + 8MP + 2MP + 2MP quad", "os": "Android 11 / MIUI 12"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi Note 10S",
        "release_year": 2021,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-10s.jpg",
        "specs": {"display": "6.43\" AMOLED 60Hz", "cpu": "MediaTek Helio G95", "ram": "6/8 GB", "storage": "64/128 GB", "battery": "5000 mAh 33W fast charge", "camera": "64MP + 8MP + 2MP + 2MP quad", "os": "Android 11 / MIUI 12.5"}
    },
    # â”€â”€â”€ Redmi Flagship / A Series â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    {
        "brand": "Xiaomi",
        "name": "Redmi 13C",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-13c.jpg",
        "specs": {"display": "6.74\" IPS LCD 90Hz", "cpu": "MediaTek Helio G85", "ram": "4/6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh 18W charge", "camera": "50MP + 2MP + depth dual", "os": "Android 13 / MIUI 14"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi 12",
        "release_year": 2023,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-12.jpg",
        "specs": {"display": "6.79\" IPS LCD 90Hz", "cpu": "MediaTek Helio G88", "ram": "4/8 GB", "storage": "128/256 GB", "battery": "5000 mAh 18W charge", "camera": "50MP + 8MP + 2MP triple", "os": "Android 13 / MIUI 14"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi 12C",
        "release_year": 2023,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-12c.jpg",
        "specs": {"display": "6.71\" IPS LCD 60Hz", "cpu": "MediaTek Helio G85", "ram": "3/4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh 10W charge", "camera": "50MP + 2MP dual", "os": "Android 12 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi A3",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-a3.jpg",
        "specs": {"display": "6.71\" IPS LCD 90Hz", "cpu": "MediaTek Helio G36", "ram": "3/4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh 10W charge", "camera": "8MP + 0.08MP dual", "os": "Android 14 / MIUI 14"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi A2",
        "release_year": 2023,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-a2.jpg",
        "specs": {"display": "6.52\" IPS LCD 60Hz", "cpu": "MediaTek Helio G36", "ram": "2/3/4 GB", "storage": "32/64 GB", "battery": "5000 mAh 10W charge", "camera": "8MP + 0.08MP dual", "os": "Android 12 Go"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi 10C",
        "release_year": 2022,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-10c.jpg",
        "specs": {"display": "6.71\" IPS LCD 60Hz", "cpu": "Snapdragon 680", "ram": "3/4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh 18W charge", "camera": "50MP + 2MP dual", "os": "Android 11 / MIUI 13"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi 10",
        "release_year": 2022,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-10-2022.jpg",
        "specs": {"display": "6.5\" IPS LCD 90Hz", "cpu": "MediaTek Helio G88", "ram": "4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh 18W charge", "camera": "50MP + 8MP + 2MP + 2MP quad", "os": "Android 11 / MIUI 12.5"}
    },
    # â”€â”€â”€ Redmi K / POCO crossover branded as Redmi â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    {
        "brand": "Xiaomi",
        "name": "Redmi K70 Pro",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-k70-pro.jpg",
        "specs": {"display": "6.67\" LTPO AMOLED 144Hz", "cpu": "Snapdragon 8 Gen 3", "ram": "12/16 GB", "storage": "256/512 GB", "battery": "5000 mAh 120W fast charge", "camera": "50MP + 50MP + 12MP triple", "os": "Android 14 / MIUI 14"}
    },
    {
        "brand": "Xiaomi",
        "name": "Redmi K70",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-k70.jpg",
        "specs": {"display": "6.67\" AMOLED 144Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "12/16 GB", "storage": "256/512 GB", "battery": "5000 mAh 90W fast charge", "camera": "50MP + 8MP + 2MP triple", "os": "Android 14 / MIUI 14"}
    },
]

# Also add any missing Samsung Galaxy A / M series models
SAMSUNG_EXTRA = [
    {
        "brand": "Samsung",
        "name": "Galaxy A55 5G",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a55.jpg",
        "specs": {"display": "6.6\" Super AMOLED 120Hz", "cpu": "Exynos 1480", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "5000 mAh 45W fast charge", "camera": "50MP + 12MP + 5MP triple", "os": "Android 14 / One UI 6.1"}
    },
    {
        "brand": "Samsung",
        "name": "Galaxy A35 5G",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a35.jpg",
        "specs": {"display": "6.6\" Super AMOLED 120Hz", "cpu": "Exynos 1380", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh 25W fast charge", "camera": "50MP + 8MP + 5MP triple", "os": "Android 14 / One UI 6.1"}
    },
    {
        "brand": "Samsung",
        "name": "Galaxy A25 5G",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a25.jpg",
        "specs": {"display": "6.5\" Super AMOLED 120Hz", "cpu": "Exynos 1280", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh 25W fast charge", "camera": "50MP + 8MP + 2MP triple", "os": "Android 14 / One UI 6.0"}
    },
    {
        "brand": "Samsung",
        "name": "Galaxy A15 5G",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a15-5g.jpg",
        "specs": {"display": "6.5\" Super AMOLED 90Hz", "cpu": "MediaTek Dimensity 6100+", "ram": "4 GB", "storage": "128 GB", "battery": "5000 mAh 25W fast charge", "camera": "50MP + 5MP + 2MP triple", "os": "Android 14 / One UI 6.0"}
    },
    {
        "brand": "Samsung",
        "name": "Galaxy M55 5G",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-m55-5g.jpg",
        "specs": {"display": "6.7\" Super AMOLED 120Hz", "cpu": "Snapdragon 7 Gen 1", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "6000 mAh 45W fast charge", "camera": "50MP + 8MP + 2MP triple", "os": "Android 14 / One UI 6.1"}
    },
    {
        "brand": "Samsung",
        "name": "Galaxy M15 5G",
        "release_year": 2024,
        "image_url": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-m15-5g.jpg",
        "specs": {"display": "6.5\" Super AMOLED 90Hz", "cpu": "MediaTek Dimensity 6100+", "ram": "4/6 GB", "storage": "128 GB", "battery": "6000 mAh 25W fast charge", "camera": "50MP + 5MP + 2MP triple", "os": "Android 14 / One UI 6.0"}
    },
]

ALL_NEW_MODELS = REDMI_MODELS + SAMSUNG_EXTRA


async def seed():
    from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy import select, text
    from app.models.devices import DeviceBrand, DeviceModel

    env_file = os.path.join(os.path.dirname(__file__), ".env")
    if os.path.exists(env_file):
        with open(env_file) as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip())

    db_url = os.environ.get("DATABASE_URL", "sqlite+aiosqlite:///rsmanager.db")
    # If relative sqlite path, make it absolute relative to backend dir
    if db_url.startswith("sqlite+aiosqlite:///") and not db_url.startswith("sqlite+aiosqlite:////"):
        rel_path = db_url[len("sqlite+aiosqlite:///"):]
        if not os.path.isabs(rel_path):
            abs_path = os.path.join(os.path.dirname(__file__), rel_path)
            db_url = f"sqlite+aiosqlite:///{abs_path}"
    engine = create_async_engine(db_url, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    added = 0
    skipped = 0

    async with async_session() as session:
        for model_data in ALL_NEW_MODELS:
            brand_name = model_data["brand"]

            # Get or create brand
            result = await session.execute(select(DeviceBrand).where(DeviceBrand.name == brand_name))
            brand = result.scalar_one_or_none()
            if not brand:
                brand = DeviceBrand(name=brand_name)
                session.add(brand)
                await session.flush()
                print(f"  âœš Created brand: {brand_name}")

            # Skip if model already exists for this brand
            result = await session.execute(
                select(DeviceModel).where(
                    DeviceModel.brand_id == brand.id,
                    DeviceModel.name == model_data["name"]
                )
            )
            existing = result.scalar_one_or_none()
            if existing:
                # Update specs and image if missing
                updated = False
                if not existing.image_url and model_data.get("image_url"):
                    existing.image_url = model_data["image_url"]
                    updated = True
                if not existing.specs and model_data.get("specs"):
                    existing.specs = model_data["specs"]
                    updated = True
                if updated:
                    print(f"  [UPDATED] {brand_name} {model_data['name']}")
                    added += 1
                else:
                    skipped += 1
                continue

            # Create new model
            device_model = DeviceModel(
                brand_id=brand.id,
                name=model_data["name"],
                release_year=model_data.get("release_year"),
                image_url=model_data.get("image_url"),
                specs=model_data.get("specs"),
            )
            session.add(device_model)
            print(f"  âœ” Added: {brand_name} {model_data['name']}")
            added += 1

        await session.commit()

    print(f"\n Done! Added/updated: {added} | Skipped (already up to date): {skipped}")
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())


import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.devices import DeviceBrand, DeviceModel


# Comprehensive Algerian market phone database
ALGERIAN_MARKET_DEVICES = {
    "Apple": [
        ("iPhone 16 Pro Max", 2024), ("iPhone 16 Pro", 2024), ("iPhone 16 Plus", 2024), ("iPhone 16", 2024),
        ("iPhone 15 Pro Max", 2023), ("iPhone 15 Pro", 2023), ("iPhone 15 Plus", 2023), ("iPhone 15", 2023),
        ("iPhone 14 Pro Max", 2022), ("iPhone 14 Pro", 2022), ("iPhone 14 Plus", 2022), ("iPhone 14", 2022),
        ("iPhone 13 Pro Max", 2021), ("iPhone 13 Pro", 2021), ("iPhone 13 mini", 2021), ("iPhone 13", 2021),
        ("iPhone 12 Pro Max", 2020), ("iPhone 12 Pro", 2020), ("iPhone 12 mini", 2020), ("iPhone 12", 2020),
        ("iPhone 11 Pro Max", 2019), ("iPhone 11 Pro", 2019), ("iPhone 11", 2019),
        ("iPhone XS Max", 2018), ("iPhone XS", 2018), ("iPhone XR", 2018),
        ("iPhone X", 2017), ("iPhone 8 Plus", 2017), ("iPhone 8", 2017),
        ("iPhone 7 Plus", 2016), ("iPhone 7", 2016), ("iPhone SE (2022)", 2022), ("iPhone SE (2020)", 2020),
    ],
    "Samsung": [
        ("Galaxy S25 Ultra", 2025), ("Galaxy S25+", 2025), ("Galaxy S25", 2025),
        ("Galaxy S24 Ultra", 2024), ("Galaxy S24+", 2024), ("Galaxy S24 FE", 2024), ("Galaxy S24", 2024),
        ("Galaxy S23 Ultra", 2023), ("Galaxy S23+", 2023), ("Galaxy S23 FE", 2023), ("Galaxy S23", 2023),
        ("Galaxy S22 Ultra", 2022), ("Galaxy S22+", 2022), ("Galaxy S22", 2022),
        ("Galaxy S21 Ultra", 2021), ("Galaxy S21+", 2021), ("Galaxy S21 FE", 2021), ("Galaxy S21", 2021),
        ("Galaxy Z Fold 6", 2024), ("Galaxy Z Flip 6", 2024),
        ("Galaxy Z Fold 5", 2023), ("Galaxy Z Flip 5", 2023),
        ("Galaxy A55 5G", 2024), ("Galaxy A35 5G", 2024), ("Galaxy A15 5G", 2024), ("Galaxy A15", 2024),
        ("Galaxy A54 5G", 2023), ("Galaxy A34 5G", 2023), ("Galaxy A14 5G", 2023), ("Galaxy A14", 2023),
        ("Galaxy A53 5G", 2022), ("Galaxy A33 5G", 2022), ("Galaxy A13", 2022), ("Galaxy A23", 2022),
        ("Galaxy A52s 5G", 2021), ("Galaxy A52", 2021), ("Galaxy A32", 2021), ("Galaxy A12", 2021),
        ("Galaxy M55 5G", 2024), ("Galaxy M54 5G", 2023), ("Galaxy M34 5G", 2023),
        ("Galaxy F55 5G", 2024), ("Galaxy F15 5G", 2024),
        ("Galaxy Xcover 7", 2024),
    ],
    "Xiaomi": [
        ("Xiaomi 14 Ultra", 2024), ("Xiaomi 14 Pro", 2024), ("Xiaomi 14", 2024),
        ("Xiaomi 13 Ultra", 2023), ("Xiaomi 13 Pro", 2023), ("Xiaomi 13T Pro", 2023), ("Xiaomi 13T", 2023), ("Xiaomi 13", 2023),
        ("Xiaomi 12 Pro", 2022), ("Xiaomi 12", 2022), ("Xiaomi 12T Pro", 2022), ("Xiaomi 12T", 2022),
        ("Xiaomi 11T Pro", 2021), ("Xiaomi 11T", 2021), ("Xiaomi 11 Lite NE 5G", 2021),
        ("Xiaomi MIX Fold 3", 2023),
    ],
    "Redmi": [
        ("Redmi Note 14 Pro+ 5G", 2024), ("Redmi Note 14 Pro 5G", 2024), ("Redmi Note 14 Pro", 2024), ("Redmi Note 14 5G", 2024), ("Redmi Note 14", 2024),
        ("Redmi Note 13 Pro+ 5G", 2023), ("Redmi Note 13 Pro 5G", 2023), ("Redmi Note 13 Pro", 2023), ("Redmi Note 13 5G", 2023), ("Redmi Note 13", 2023),
        ("Redmi Note 12 Pro+ 5G", 2022), ("Redmi Note 12 Pro 5G", 2022), ("Redmi Note 12 Pro", 2022), ("Redmi Note 12 5G", 2022), ("Redmi Note 12", 2022),
        ("Redmi Note 11 Pro+ 5G", 2021), ("Redmi Note 11 Pro", 2021), ("Redmi Note 11 5G", 2021), ("Redmi Note 11", 2021),
        ("Redmi Note 10 Pro", 2021), ("Redmi Note 10", 2021),
        ("Redmi 14C", 2024), ("Redmi 13C 5G", 2024), ("Redmi 13C", 2023), ("Redmi 13", 2024),
        ("Redmi 12C", 2023), ("Redmi 12 5G", 2023), ("Redmi 12", 2023),
        ("Redmi A3", 2024), ("Redmi A2+", 2023), ("Redmi A2", 2023), ("Redmi A1+", 2022), ("Redmi A1", 2022),
        ("Redmi 10C", 2022), ("Redmi 10A", 2022), ("Redmi 10", 2022),
    ],
    "POCO": [
        ("POCO X7 Pro", 2025), ("POCO X7", 2025),
        ("POCO X6 Pro", 2024), ("POCO X6", 2024),
        ("POCO X5 Pro 5G", 2023), ("POCO X5 5G", 2023),
        ("POCO F6 Pro", 2024), ("POCO F6", 2024),
        ("POCO F5 Pro", 2023), ("POCO F5", 2023),
        ("POCO M6 Pro 5G", 2024), ("POCO M6 Pro", 2024), ("POCO M6", 2024),
        ("POCO M5s", 2022), ("POCO M5", 2022),
        ("POCO C75", 2024), ("POCO C65", 2024), ("POCO C55", 2023), ("POCO C40", 2022),
    ],
    "Huawei": [
        ("Pura 70 Ultra", 2024), ("Pura 70 Pro+", 2024), ("Pura 70 Pro", 2024), ("Pura 70", 2024),
        ("P60 Pro", 2023), ("P60 Art", 2023), ("P60", 2023),
        ("P50 Pro", 2021), ("P50 Pocket", 2021), ("P50", 2021),
        ("Mate 60 Pro+", 2023), ("Mate 60 Pro", 2023), ("Mate 60", 2023),
        ("Mate 50 Pro", 2022), ("Mate 50", 2022),
        ("Nova 12 Ultra", 2024), ("Nova 12 Pro", 2024), ("Nova 12", 2024), ("Nova 12 SE", 2024),
        ("Nova 11 Ultra", 2023), ("Nova 11 Pro", 2023), ("Nova 11", 2023), ("Nova 11i", 2023), ("Nova 11 SE", 2023),
        ("Nova 10 Pro", 2022), ("Nova 10", 2022), ("Nova 10 SE", 2022),
        ("Nova Y91", 2023), ("Nova Y90", 2023), ("Nova Y72", 2023), ("Nova Y71", 2023), ("Nova Y70", 2022),
        ("Nova Y61", 2022), ("Nova Y60", 2022),
        ("Enjoy 70 Pro", 2024), ("Enjoy 70", 2024),
        ("Matepad 11.5", 2023),
    ],
    "Honor": [
        ("Honor Magic7 Pro", 2025), ("Honor Magic7", 2025), ("Honor Magic7 Lite", 2025),
        ("Honor Magic6 Pro", 2024), ("Honor Magic6", 2024), ("Honor Magic6 Lite", 2024),
        ("Honor Magic5 Pro", 2023), ("Honor Magic5 Lite", 2023), ("Honor Magic5", 2023),
        ("Honor Magic4 Pro", 2022), ("Honor Magic4 Ultimate", 2022), ("Honor Magic4", 2022),
        ("Honor 200 Pro", 2024), ("Honor 200 Smart", 2024), ("Honor 200 Lite", 2024), ("Honor 200", 2024),
        ("Honor 90 Smart", 2023), ("Honor 90 Lite", 2023), ("Honor 90", 2023),
        ("Honor 80 Pro", 2023), ("Honor 80", 2023),
        ("Honor X9b", 2024), ("Honor X9a", 2023), ("Honor X9", 2022),
        ("Honor X8b", 2024), ("Honor X8a", 2023), ("Honor X8", 2022),
        ("Honor X7b", 2024), ("Honor X7a", 2023), ("Honor X7", 2022),
        ("Honor X6b", 2024), ("Honor X6a", 2023), ("Honor X6", 2022),
        ("Honor Play7T", 2024), ("Honor Play6T Pro", 2023), ("Honor Play6T", 2023),
        ("Honor 70", 2022), ("Honor 50", 2021),
    ],
    "Oppo": [
        ("Find X8 Pro", 2025), ("Find X8", 2025),
        ("Find X7 Ultra", 2024), ("Find X7 Pro", 2024), ("Find X7", 2024),
        ("Reno12 Pro 5G", 2024), ("Reno12 F 5G", 2024), ("Reno12", 2024),
        ("Reno11 Pro 5G", 2024), ("Reno11 F 5G", 2024), ("Reno11", 2024),
        ("Reno10 Pro+ 5G", 2023), ("Reno10 Pro 5G", 2023), ("Reno10", 2023),
        ("Reno8 Pro", 2022), ("Reno8 T", 2023), ("Reno8", 2022), ("Reno8 Lite", 2022),
        ("A3 Pro", 2024), ("A3x", 2024), ("A3", 2024),
        ("A98 5G", 2023), ("A78 5G", 2023), ("A78", 2023), ("A58 5G", 2023), ("A58", 2023),
        ("A38", 2023), ("A18", 2024), ("A17k", 2022), ("A17", 2022),
    ],
    "Realme": [
        ("Realme GT 7 Pro", 2024), ("Realme GT 6T", 2024), ("Realme GT 6", 2024), ("Realme GT Neo6", 2024),
        ("Realme 13 Pro+ 5G", 2024), ("Realme 13 Pro 5G", 2024), ("Realme 13 5G", 2024), ("Realme 13+", 2024),
        ("Realme 12 Pro+ 5G", 2024), ("Realme 12 Pro 5G", 2024), ("Realme 12 5G", 2024), ("Realme 12+", 2024), ("Realme 12x", 2024),
        ("Realme 11 Pro+ 5G", 2023), ("Realme 11 Pro 5G", 2023), ("Realme 11 5G", 2023), ("Realme 11", 2023), ("Realme 11x", 2023),
        ("Realme 10 Pro+ 5G", 2022), ("Realme 10 Pro 5G", 2022), ("Realme 10", 2022),
        ("Realme C75", 2024), ("Realme C67 5G", 2024), ("Realme C67", 2024), ("Realme C65", 2024),
        ("Realme C63", 2024), ("Realme C61", 2024), ("Realme C55", 2023), ("Realme C53", 2023),
        ("Realme C51", 2023), ("Realme C35", 2022), ("Realme C33", 2022), ("Realme C30", 2022),
        ("Realme Narzo 70 Pro 5G", 2024), ("Realme Narzo 70 5G", 2024), ("Realme Narzo N65 5G", 2024),
    ],
    "Tecno": [
        ("Phantom X2 Pro 5G", 2023), ("Phantom X2 5G", 2023),
        ("Phantom V Fold2 5G", 2024), ("Phantom V Flip2 5G", 2024),
        ("Camon 30 Premier 5G", 2024), ("Camon 30 Pro 5G", 2024), ("Camon 30 5G", 2024), ("Camon 30S", 2024),
        ("Camon 20 Premier 5G", 2023), ("Camon 20 Pro 5G", 2023), ("Camon 20 Pro", 2023), ("Camon 20", 2023),
        ("Camon 19 Pro 5G", 2022), ("Camon 19 Neo", 2022), ("Camon 19", 2022),
        ("Spark 30 Pro", 2025), ("Spark 30C", 2025), ("Spark 30", 2025),
        ("Spark 20 Pro+ 5G", 2024), ("Spark 20 Pro", 2024), ("Spark 20C", 2024), ("Spark 20", 2024),
        ("Spark 10 Pro", 2023), ("Spark 10C", 2023), ("Spark 10", 2023),
        ("Spark 9T", 2022), ("Spark 9 Pro", 2022), ("Spark 9", 2022), ("Spark 9T", 2022),
        ("Pova 6 Pro 5G", 2024), ("Pova 6 Neo", 2024), ("Pova 6", 2024),
        ("Pova 5 Pro", 2023), ("Pova 5", 2023),
        ("Pop 8", 2023), ("Pop 7 Pro", 2023), ("Pop 7", 2023),
    ],
    "Infinix": [
        ("Zero 40 5G", 2024), ("Zero 40 4G", 2024),
        ("Zero 30 5G", 2023), ("Zero 30 4G", 2023),
        ("Zero 20", 2022), ("Zero Ultra", 2022),
        ("Note 40 Pro+ 5G", 2024), ("Note 40 Pro 5G", 2024), ("Note 40 Pro 4G", 2024), ("Note 40 4G", 2024), ("Note 40S", 2024),
        ("Note 30 VIP", 2023), ("Note 30 Pro", 2023), ("Note 30 5G", 2023), ("Note 30", 2023), ("Note 30i", 2023),
        ("Note 12 G99", 2022), ("Note 12 Pro 5G", 2022), ("Note 12 Pro", 2022), ("Note 12i", 2022), ("Note 12", 2022),
        ("Hot 50 Pro+", 2025), ("Hot 50 Pro", 2025), ("Hot 50", 2025),
        ("Hot 40 Pro", 2024), ("Hot 40i", 2024), ("Hot 40", 2024),
        ("Hot 30 Play", 2023), ("Hot 30i", 2023), ("Hot 30", 2023),
        ("Hot 20 Play", 2022), ("Hot 20i", 2022), ("Hot 20", 2022),
        ("Smart 8 HD", 2024), ("Smart 8 Plus", 2024), ("Smart 8", 2024),
        ("Smart 7", 2023), ("Smart 7 HD", 2023),
        ("GT 20 Pro", 2024), ("GT 10 Pro", 2023),
    ],
    "Itel": [
        ("P55 5G", 2024), ("P55+", 2024), ("P55", 2024),
        ("P40+", 2023), ("P40", 2023), ("P38 Pro", 2023), ("P38", 2023),
        ("S24", 2024), ("S23+", 2023), ("S23", 2023),
        ("A70", 2023), ("A60s", 2023), ("A60", 2023), ("A58", 2023),
        ("RS4", 2024), ("RS3", 2023),
        ("Vision 3 Plus", 2023), ("Vision 3", 2023), ("Vision 2 Pro", 2022),
        ("It2361 Pro", 2023), ("It2357", 2022),
        ("Super Guru 4G", 2022),
    ],
    "LG": [
        ("Wing 5G", 2020), ("Velvet 5G", 2020), ("Velvet", 2020),
        ("V60 ThinQ 5G", 2020), ("V50S ThinQ", 2019),
        ("G8s ThinQ", 2019), ("G8 ThinQ", 2019), ("G7 ThinQ", 2018),
        ("K92 5G", 2020), ("K62", 2021), ("K52", 2021), ("K42", 2021), ("K22", 2021),
        ("Q92 5G", 2020), ("Q52", 2020), ("Q31", 2020),
        ("Stylo 7 5G", 2021), ("Stylo 6", 2020),
    ],
}


async def seed_devices():
    async with AsyncSessionLocal() as db:
        print("Seeding device brands and models...")
        total_brands = 0
        total_models = 0

        for brand_name, models in ALGERIAN_MARKET_DEVICES.items():
            # Check if brand exists
            result = await db.execute(select(DeviceBrand).where(DeviceBrand.name == brand_name))
            brand = result.scalar_one_or_none()

            if not brand:
                brand = DeviceBrand(name=brand_name)
                db.add(brand)
                await db.flush()
                total_brands += 1
                print(f"  + Brand: {brand_name}")

            # Add models
            for model_data in models:
                if isinstance(model_data, tuple):
                    model_name, release_year = model_data
                else:
                    model_name, release_year = model_data, None

                result = await db.execute(
                    select(DeviceModel).where(
                        DeviceModel.brand_id == brand.id,
                        DeviceModel.name == model_name
                    )
                )
                existing_model = result.scalar_one_or_none()

                if not existing_model:
                    new_model = DeviceModel(
                        brand_id=brand.id,
                        name=model_name,
                        release_year=release_year
                    )
                    db.add(new_model)
                    total_models += 1

        await db.commit()
        print(f"\nDone! Added {total_brands} new brands and {total_models} new models.")


if __name__ == "__main__":
    asyncio.run(seed_devices())

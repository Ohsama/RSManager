import sqlite3
import pathlib
import json
from datetime import datetime

# Find DB
db_path = None
for p in pathlib.Path(r"C:\Users\KT\Desktop\RSManager\backend").rglob("*.db"):
    db_path = p
    break

if not db_path:
    raise FileNotFoundError("No .db file found in backend folder")

print(f"Using DB: {db_path}")

conn = sqlite3.connect(str(db_path))
cur = conn.cursor()

def get_or_create_brand(name):
    cur.execute("SELECT id FROM device_brands WHERE LOWER(name) = LOWER(?)", (name,))
    row = cur.fetchone()
    if row:
        return row[0]
    cur.execute("INSERT INTO device_brands (name, created_at) VALUES (?, datetime('now'))", (name,))
    return cur.lastrowid

def upsert_model(brand_id, name, release_year, specs, image_url):
    cur.execute("SELECT id FROM device_models WHERE brand_id = ? AND LOWER(name) = LOWER(?)", (brand_id, name))
    row = cur.fetchone()
    specs_json = json.dumps(specs)
    if row:
        cur.execute("UPDATE device_models SET specs = ?, release_year = ?, image_url = ? WHERE id = ?", (specs_json, release_year, image_url, row[0]))
    else:
        cur.execute("INSERT INTO device_models (brand_id, name, release_year, specs, image_url, created_at) VALUES (?,?,?,?,?,datetime('now'))", (brand_id, name, release_year, specs_json, image_url))


# ─── DATA ───────────────────────────────────────────────

devices_data = [
    {
        "brand": "Apple",
        "models": [
            {
                "name": "iPhone 15 Pro Max",
                "year": 2023,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-15-pro-max.jpg",
                "specs": {
                    "display": "6.7\" LTPO Super Retina XDR OLED",
                    "cpu": "Apple A17 Pro (3 nm)",
                    "ram": "8 GB",
                    "storage": "256GB / 512GB / 1TB",
                    "battery": "4422 mAh",
                    "camera": "48+12+12 MP triple",
                    "os": "iOS 17"
                }
            },
            {
                "name": "iPhone 15 Pro",
                "year": 2023,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-15-pro.jpg",
                "specs": {
                    "display": "6.1\" LTPO Super Retina XDR OLED",
                    "cpu": "Apple A17 Pro (3 nm)",
                    "ram": "8 GB",
                    "storage": "128GB / 256GB / 512GB / 1TB",
                    "battery": "3274 mAh",
                    "camera": "48+12+12 MP triple",
                    "os": "iOS 17"
                }
            },
            {
                "name": "iPhone 14 Pro Max",
                "year": 2022,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-14-pro-max-.jpg",
                "specs": {
                    "display": "6.7\" LTPO Super Retina XDR OLED",
                    "cpu": "Apple A16 Bionic (5 nm)",
                    "ram": "6 GB",
                    "storage": "128GB / 256GB / 512GB / 1TB",
                    "battery": "4323 mAh",
                    "camera": "48+12+12 MP triple",
                    "os": "iOS 16"
                }
            },
            {
                "name": "iPhone 13 Pro",
                "year": 2021,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-13-pro.jpg",
                "specs": {
                    "display": "6.1\" Super Retina XDR OLED 120Hz",
                    "cpu": "Apple A15 Bionic (5 nm)",
                    "ram": "6 GB",
                    "storage": "128GB / 256GB / 512GB / 1TB",
                    "battery": "3095 mAh",
                    "camera": "12+12+12 MP triple",
                    "os": "iOS 15"
                }
            }
        ]
    },
    {
        "brand": "Samsung",
        "models": [
            {
                "name": "Galaxy S24 Ultra",
                "year": 2024,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s24-ultra-5g-sm-s928-u.jpg",
                "specs": {
                    "display": "6.8\" Dynamic LTPO AMOLED 2X",
                    "cpu": "Snapdragon 8 Gen 3 (4 nm)",
                    "ram": "12 GB",
                    "storage": "256GB / 512GB / 1TB",
                    "battery": "5000 mAh",
                    "camera": "200+50+10+12 MP quad",
                    "os": "Android 14, One UI 6.1"
                }
            },
            {
                "name": "Galaxy S23 Ultra",
                "year": 2023,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s23-ultra-5g.jpg",
                "specs": {
                    "display": "6.8\" Dynamic AMOLED 2X",
                    "cpu": "Snapdragon 8 Gen 2 (4 nm)",
                    "ram": "8 GB / 12 GB",
                    "storage": "256GB / 512GB / 1TB",
                    "battery": "5000 mAh",
                    "camera": "200+10+10+12 MP quad",
                    "os": "Android 13, One UI 5.1"
                }
            },
            {
                "name": "Galaxy A54",
                "year": 2023,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a54.jpg",
                "specs": {
                    "display": "6.4\" Super AMOLED 120Hz",
                    "cpu": "Exynos 1380 (5 nm)",
                    "ram": "6 GB / 8 GB",
                    "storage": "128GB / 256GB",
                    "battery": "5000 mAh",
                    "camera": "50+12+5 MP triple",
                    "os": "Android 13"
                }
            }
        ]
    },
    {
        "brand": "Xiaomi",
        "models": [
            {
                "name": "14 Ultra",
                "year": 2024,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-14-ultra.jpg",
                "specs": {
                    "display": "6.73\" LTPO AMOLED 120Hz",
                    "cpu": "Snapdragon 8 Gen 3 (4 nm)",
                    "ram": "12 GB / 16 GB",
                    "storage": "256GB / 512GB / 1TB",
                    "battery": "5000 mAh",
                    "camera": "50+50+50+50 MP quad",
                    "os": "Android 14, HyperOS"
                }
            },
            {
                "name": "Redmi Note 13 Pro+",
                "year": 2023,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13-pro-plus.jpg",
                "specs": {
                    "display": "6.67\" AMOLED 120Hz",
                    "cpu": "Dimensity 7200 Ultra",
                    "ram": "8 GB / 12 GB / 16 GB",
                    "storage": "256GB / 512GB",
                    "battery": "5000 mAh",
                    "camera": "200+8+2 MP triple",
                    "os": "Android 13"
                }
            }
        ]
    },
    {
        "brand": "Oppo",
        "models": [
            {
                "name": "Find X7 Ultra",
                "year": 2024,
                "image": "https://fdn2.gsmarena.com/vv/bigpic/oppo-find-x7-ultra.jpg",
                "specs": {
                    "display": "6.82\" LTPO AMOLED 120Hz",
                    "cpu": "Snapdragon 8 Gen 3 (4 nm)",
                    "ram": "12 GB / 16 GB",
                    "storage": "256GB / 512GB",
                    "battery": "5000 mAh",
                    "camera": "50+50+50+50 MP quad",
                    "os": "Android 14, ColorOS 14"
                }
            }
        ]
    }
]

# Run inserts
for brand_data in devices_data:
    brand_id = get_or_create_brand(brand_data["brand"])
    for model in brand_data["models"]:
        upsert_model(brand_id, model["name"], model["year"], model["specs"], model.get("image"))

conn.commit()
conn.close()
print("V8 rich devices seeded successfully!")

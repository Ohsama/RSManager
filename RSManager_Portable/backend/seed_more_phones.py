import sqlite3, pathlib, json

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

def upsert_model(brand_id, name, release_year, specs):
    cur.execute("SELECT id FROM device_models WHERE brand_id = ? AND LOWER(name) = LOWER(?)", (brand_id, name))
    row = cur.fetchone()
    specs_json = json.dumps(specs)
    if row:
        cur.execute("UPDATE device_models SET specs = ?, release_year = ? WHERE id = ?", (specs_json, release_year, row[0]))
    else:
        cur.execute("INSERT INTO device_models (brand_id, name, release_year, specs, created_at) VALUES (?,?,?,?,datetime('now'))", (brand_id, name, release_year, specs_json))

# ─── APPLE ───────────────────────────────────────────────
apple = get_or_create_brand("Apple")
apple_models = [
    ("iPhone 6", 2014, {"display": "4.7\" IPS LCD", "cpu": "Apple A8", "ram": "1 GB", "storage": "16/64/128 GB", "battery": "1810 mAh", "camera": "8 MP"}),
    ("iPhone 6 Plus", 2014, {"display": "5.5\" IPS LCD", "cpu": "Apple A8", "ram": "1 GB", "storage": "16/64/128 GB", "battery": "2915 mAh", "camera": "8 MP"}),
    ("iPhone 6s", 2015, {"display": "4.7\" IPS LCD", "cpu": "Apple A9", "ram": "2 GB", "storage": "16/64/128 GB", "battery": "1715 mAh", "camera": "12 MP"}),
    ("iPhone 6s Plus", 2015, {"display": "5.5\" IPS LCD", "cpu": "Apple A9", "ram": "2 GB", "storage": "16/64/128 GB", "battery": "2750 mAh", "camera": "12 MP"}),
    ("iPhone SE (2016)", 2016, {"display": "4.0\" IPS LCD", "cpu": "Apple A9", "ram": "2 GB", "storage": "16/64 GB", "battery": "1624 mAh", "camera": "12 MP"}),
    ("iPhone 7", 2016, {"display": "4.7\" IPS LCD", "cpu": "Apple A10 Fusion", "ram": "2 GB", "storage": "32/128/256 GB", "battery": "1960 mAh", "camera": "12 MP"}),
    ("iPhone 7 Plus", 2016, {"display": "5.5\" IPS LCD", "cpu": "Apple A10 Fusion", "ram": "3 GB", "storage": "32/128/256 GB", "battery": "2900 mAh", "camera": "12+12 MP dual"}),
    ("iPhone 8", 2017, {"display": "4.7\" IPS LCD", "cpu": "Apple A11 Bionic", "ram": "2 GB", "storage": "64/256 GB", "battery": "1821 mAh", "camera": "12 MP"}),
    ("iPhone 8 Plus", 2017, {"display": "5.5\" IPS LCD", "cpu": "Apple A11 Bionic", "ram": "3 GB", "storage": "64/256 GB", "battery": "2691 mAh", "camera": "12+12 MP dual"}),
    ("iPhone X", 2017, {"display": "5.8\" Super AMOLED", "cpu": "Apple A11 Bionic", "ram": "3 GB", "storage": "64/256 GB", "battery": "2716 mAh", "camera": "12+12 MP dual"}),
    ("iPhone XS", 2018, {"display": "5.8\" Super AMOLED", "cpu": "Apple A12 Bionic", "ram": "4 GB", "storage": "64/256/512 GB", "battery": "2658 mAh", "camera": "12+12 MP dual"}),
    ("iPhone XS Max", 2018, {"display": "6.5\" Super AMOLED", "cpu": "Apple A12 Bionic", "ram": "4 GB", "storage": "64/256/512 GB", "battery": "3174 mAh", "camera": "12+12 MP dual"}),
    ("iPhone XR", 2018, {"display": "6.1\" IPS LCD", "cpu": "Apple A12 Bionic", "ram": "3 GB", "storage": "64/128/256 GB", "battery": "2942 mAh", "camera": "12 MP"}),
    ("iPhone 11", 2019, {"display": "6.1\" IPS LCD", "cpu": "Apple A13 Bionic", "ram": "4 GB", "storage": "64/128/256 GB", "battery": "3110 mAh", "camera": "12+12 MP dual"}),
    ("iPhone 11 Pro", 2019, {"display": "5.8\" Super AMOLED", "cpu": "Apple A13 Bionic", "ram": "4 GB", "storage": "64/256/512 GB", "battery": "3046 mAh", "camera": "12+12+12 MP triple"}),
    ("iPhone 11 Pro Max", 2019, {"display": "6.5\" Super AMOLED", "cpu": "Apple A13 Bionic", "ram": "4 GB", "storage": "64/256/512 GB", "battery": "3969 mAh", "camera": "12+12+12 MP triple"}),
    ("iPhone SE (2020)", 2020, {"display": "4.7\" IPS LCD", "cpu": "Apple A13 Bionic", "ram": "3 GB", "storage": "64/128/256 GB", "battery": "1821 mAh", "camera": "12 MP"}),
    ("iPhone 12", 2020, {"display": "6.1\" Super AMOLED", "cpu": "Apple A14 Bionic", "ram": "4 GB", "storage": "64/128/256 GB", "battery": "2815 mAh", "camera": "12+12 MP dual"}),
    ("iPhone 12 Mini", 2020, {"display": "5.4\" Super AMOLED", "cpu": "Apple A14 Bionic", "ram": "4 GB", "storage": "64/128/256 GB", "battery": "2227 mAh", "camera": "12+12 MP dual"}),
    ("iPhone 12 Pro", 2020, {"display": "6.1\" Super AMOLED", "cpu": "Apple A14 Bionic", "ram": "6 GB", "storage": "128/256/512 GB", "battery": "2815 mAh", "camera": "12+12+12 MP triple"}),
    ("iPhone 12 Pro Max", 2020, {"display": "6.7\" Super AMOLED", "cpu": "Apple A14 Bionic", "ram": "6 GB", "storage": "128/256/512 GB", "battery": "3687 mAh", "camera": "12+12+12 MP triple"}),
    ("iPhone 13", 2021, {"display": "6.1\" Super AMOLED", "cpu": "Apple A15 Bionic", "ram": "4 GB", "storage": "128/256/512 GB", "battery": "3227 mAh", "camera": "12+12 MP dual"}),
    ("iPhone 13 Mini", 2021, {"display": "5.4\" Super AMOLED", "cpu": "Apple A15 Bionic", "ram": "4 GB", "storage": "128/256/512 GB", "battery": "2406 mAh", "camera": "12+12 MP dual"}),
    ("iPhone 13 Pro", 2021, {"display": "6.1\" Super AMOLED ProMotion", "cpu": "Apple A15 Bionic", "ram": "6 GB", "storage": "128/256/512 GB/1 TB", "battery": "3095 mAh", "camera": "12+12+12 MP triple"}),
    ("iPhone 13 Pro Max", 2021, {"display": "6.7\" Super AMOLED ProMotion", "cpu": "Apple A15 Bionic", "ram": "6 GB", "storage": "128/256/512 GB/1 TB", "battery": "4352 mAh", "camera": "12+12+12 MP triple"}),
    ("iPhone SE (2022)", 2022, {"display": "4.7\" IPS LCD", "cpu": "Apple A15 Bionic", "ram": "4 GB", "storage": "64/128/256 GB", "battery": "2018 mAh", "camera": "12 MP"}),
    ("iPhone 14", 2022, {"display": "6.1\" Super AMOLED", "cpu": "Apple A15 Bionic", "ram": "6 GB", "storage": "128/256/512 GB", "battery": "3279 mAh", "camera": "12+12 MP dual"}),
    ("iPhone 14 Plus", 2022, {"display": "6.7\" Super AMOLED", "cpu": "Apple A15 Bionic", "ram": "6 GB", "storage": "128/256/512 GB", "battery": "4323 mAh", "camera": "12+12 MP dual"}),
    ("iPhone 14 Pro", 2022, {"display": "6.1\" Super AMOLED 120Hz", "cpu": "Apple A16 Bionic", "ram": "6 GB", "storage": "128/256/512 GB/1 TB", "battery": "3200 mAh", "camera": "48+12+12 MP triple"}),
    ("iPhone 14 Pro Max", 2022, {"display": "6.7\" Super AMOLED 120Hz", "cpu": "Apple A16 Bionic", "ram": "6 GB", "storage": "128/256/512 GB/1 TB", "battery": "4323 mAh", "camera": "48+12+12 MP triple"}),
    ("iPhone 15", 2023, {"display": "6.1\" Super AMOLED 60Hz", "cpu": "Apple A16 Bionic", "ram": "6 GB", "storage": "128/256/512 GB", "battery": "3349 mAh", "camera": "48+12 MP dual"}),
    ("iPhone 15 Plus", 2023, {"display": "6.7\" Super AMOLED 60Hz", "cpu": "Apple A16 Bionic", "ram": "6 GB", "storage": "128/256/512 GB", "battery": "4383 mAh", "camera": "48+12 MP dual"}),
    ("iPhone 15 Pro", 2023, {"display": "6.1\" Super AMOLED 120Hz", "cpu": "Apple A17 Pro", "ram": "8 GB", "storage": "128/256/512 GB/1 TB", "battery": "3274 mAh", "camera": "48+12+12 MP triple"}),
    ("iPhone 15 Pro Max", 2023, {"display": "6.7\" Super AMOLED 120Hz", "cpu": "Apple A17 Pro", "ram": "8 GB", "storage": "256/512 GB/1 TB", "battery": "4422 mAh", "camera": "48+12+12 MP triple"}),
    ("iPhone 16", 2024, {"display": "6.1\" Super AMOLED 60Hz", "cpu": "Apple A18", "ram": "8 GB", "storage": "128/256/512 GB", "battery": "3561 mAh", "camera": "48+12 MP dual"}),
    ("iPhone 16 Plus", 2024, {"display": "6.7\" Super AMOLED 60Hz", "cpu": "Apple A18", "ram": "8 GB", "storage": "128/256/512 GB", "battery": "4674 mAh", "camera": "48+12 MP dual"}),
    ("iPhone 16 Pro", 2024, {"display": "6.3\" Super AMOLED 120Hz", "cpu": "Apple A18 Pro", "ram": "8 GB", "storage": "128/256/512 GB/1 TB", "battery": "3582 mAh", "camera": "48+48+12 MP triple"}),
    ("iPhone 16 Pro Max", 2024, {"display": "6.9\" Super AMOLED 120Hz", "cpu": "Apple A18 Pro", "ram": "8 GB", "storage": "256/512 GB/1 TB", "battery": "4685 mAh", "camera": "48+48+12 MP triple"}),
]
for name, year, specs in apple_models:
    upsert_model(apple, name, year, specs)
print("Apple done")

# ─── SAMSUNG ─────────────────────────────────────────────
samsung = get_or_create_brand("Samsung")
samsung_models = [
    ("Galaxy S21", 2021, {"display": "6.2\" Dynamic AMOLED 120Hz", "cpu": "Exynos 2100 / Snapdragon 888", "ram": "8 GB", "storage": "128/256 GB", "battery": "4000 mAh", "camera": "12+64+12 MP triple"}),
    ("Galaxy S21+", 2021, {"display": "6.7\" Dynamic AMOLED 120Hz", "cpu": "Exynos 2100 / Snapdragon 888", "ram": "8 GB", "storage": "128/256 GB", "battery": "4800 mAh", "camera": "12+64+12 MP triple"}),
    ("Galaxy S21 Ultra", 2021, {"display": "6.8\" Dynamic AMOLED 120Hz", "cpu": "Exynos 2100 / Snapdragon 888", "ram": "12/16 GB", "storage": "128/256/512 GB", "battery": "5000 mAh", "camera": "108+10+10+12 MP quad"}),
    ("Galaxy S22", 2022, {"display": "6.1\" Dynamic AMOLED 120Hz", "cpu": "Exynos 2200 / Snapdragon 8 Gen 1", "ram": "8 GB", "storage": "128/256 GB", "battery": "3700 mAh", "camera": "50+12+10 MP triple"}),
    ("Galaxy S22+", 2022, {"display": "6.6\" Dynamic AMOLED 120Hz", "cpu": "Exynos 2200 / Snapdragon 8 Gen 1", "ram": "8 GB", "storage": "128/256 GB", "battery": "4500 mAh", "camera": "50+12+10 MP triple"}),
    ("Galaxy S22 Ultra", 2022, {"display": "6.8\" Dynamic AMOLED 120Hz", "cpu": "Exynos 2200 / Snapdragon 8 Gen 1", "ram": "8/12 GB", "storage": "128/256/512 GB/1 TB", "battery": "5000 mAh", "camera": "108+12+10+10 MP quad"}),
    ("Galaxy S23", 2023, {"display": "6.1\" Dynamic AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "8 GB", "storage": "128/256 GB", "battery": "3900 mAh", "camera": "50+12+10 MP triple"}),
    ("Galaxy S23+", 2023, {"display": "6.6\" Dynamic AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "8 GB", "storage": "256/512 GB", "battery": "4700 mAh", "camera": "50+12+10 MP triple"}),
    ("Galaxy S23 Ultra", 2023, {"display": "6.8\" Dynamic AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "8/12 GB", "storage": "256/512 GB/1 TB", "battery": "5000 mAh", "camera": "200+12+10+10 MP quad"}),
    ("Galaxy S24", 2024, {"display": "6.2\" Dynamic AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 3 / Exynos 2400", "ram": "8 GB", "storage": "128/256 GB", "battery": "4000 mAh", "camera": "50+12+10 MP triple"}),
    ("Galaxy S24+", 2024, {"display": "6.7\" Dynamic AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 3 / Exynos 2400", "ram": "12 GB", "storage": "256/512 GB", "battery": "4900 mAh", "camera": "50+12+10 MP triple"}),
    ("Galaxy S24 Ultra", 2024, {"display": "6.8\" Dynamic AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 3", "ram": "12 GB", "storage": "256/512 GB/1 TB", "battery": "5000 mAh", "camera": "200+12+10+50 MP quad"}),
    ("Galaxy A14", 2023, {"display": "6.6\" PLS LCD 90Hz", "cpu": "Exynos 850 / Helio G80", "ram": "4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh", "camera": "50+5+2 MP triple"}),
    ("Galaxy A34", 2023, {"display": "6.6\" Super AMOLED 120Hz", "cpu": "Dimensity 1080", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "48+8+5 MP triple"}),
    ("Galaxy A54", 2023, {"display": "6.4\" Super AMOLED 120Hz", "cpu": "Exynos 1380", "ram": "8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+12+5 MP triple"}),
    ("Galaxy A15", 2024, {"display": "6.5\" Super AMOLED 90Hz", "cpu": "Helio G99 / Dimensity 6100+", "ram": "4/6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+5+2 MP triple"}),
    ("Galaxy A35", 2024, {"display": "6.6\" Super AMOLED 120Hz", "cpu": "Exynos 1380", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+8+5 MP triple"}),
    ("Galaxy A55", 2024, {"display": "6.6\" Super AMOLED 120Hz", "cpu": "Exynos 1480", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+12+5 MP triple"}),
    ("Galaxy Z Fold 5", 2023, {"display": "7.6\" Dynamic AMOLED 120Hz (inner)", "cpu": "Snapdragon 8 Gen 2", "ram": "12 GB", "storage": "256/512 GB/1 TB", "battery": "4400 mAh", "camera": "50+12+10 MP triple"}),
    ("Galaxy Z Flip 5", 2023, {"display": "6.7\" Dynamic AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "8 GB", "storage": "256/512 GB", "battery": "3700 mAh", "camera": "12+12 MP dual"}),
    ("Galaxy Note 20", 2020, {"display": "6.7\" Super AMOLED 60Hz", "cpu": "Exynos 990 / Snapdragon 865+", "ram": "8 GB", "storage": "128/256 GB", "battery": "4300 mAh", "camera": "64+12+12 MP triple"}),
    ("Galaxy Note 20 Ultra", 2020, {"display": "6.9\" Dynamic AMOLED 120Hz", "cpu": "Exynos 990 / Snapdragon 865+", "ram": "12 GB", "storage": "128/256/512 GB", "battery": "4500 mAh", "camera": "108+12+12 MP triple"}),
]
for name, year, specs in samsung_models:
    upsert_model(samsung, name, year, specs)
print("Samsung done")

# ─── XIAOMI ──────────────────────────────────────────────
xiaomi = get_or_create_brand("Xiaomi")
xiaomi_models = [
    # Redmi Series
    ("Redmi Note 10", 2021, {"display": "6.43\" Super AMOLED 60Hz", "cpu": "Snapdragon 678", "ram": "4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh", "camera": "48+8+2+2 MP quad"}),
    ("Redmi Note 10 Pro", 2021, {"display": "6.67\" Super AMOLED 120Hz", "cpu": "Snapdragon 732G", "ram": "6/8 GB", "storage": "64/128 GB", "battery": "5020 mAh", "camera": "108+8+5+2 MP quad"}),
    ("Redmi Note 11", 2022, {"display": "6.43\" AMOLED 90Hz", "cpu": "Snapdragon 680", "ram": "4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh", "camera": "50+8+2+2 MP quad"}),
    ("Redmi Note 11 Pro", 2022, {"display": "6.67\" AMOLED 120Hz", "cpu": "Helio G96", "ram": "6/8 GB", "storage": "64/128 GB", "battery": "5160 mAh", "camera": "108+8+2 MP triple"}),
    ("Redmi Note 11 Pro 5G", 2022, {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 695", "ram": "6/8 GB", "storage": "64/128 GB", "battery": "5000 mAh", "camera": "108+8+2 MP triple"}),
    ("Redmi Note 12", 2023, {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 685", "ram": "4/6/8 GB", "storage": "128 GB", "battery": "5000 mAh", "camera": "50+8+2 MP triple"}),
    ("Redmi Note 12 Pro", 2023, {"display": "6.67\" AMOLED 120Hz", "cpu": "Helio G99", "ram": "6/8/12 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+8+2 MP triple"}),
    ("Redmi Note 12 Pro 5G", 2023, {"display": "6.67\" AMOLED 120Hz", "cpu": "Dimensity 1080", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+8+2 MP triple"}),
    ("Redmi Note 13", 2024, {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 685", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "108+8+2 MP triple"}),
    ("Redmi Note 13 Pro", 2024, {"display": "6.67\" AMOLED 120Hz", "cpu": "Helio G99 Ultra", "ram": "8/12 GB", "storage": "256/512 GB", "battery": "5100 mAh", "camera": "200+8+2 MP triple"}),
    ("Redmi Note 13 Pro 5G", 2024, {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 7s Gen 2", "ram": "8/12 GB", "storage": "256/512 GB", "battery": "5100 mAh", "camera": "200+8+2 MP triple"}),
    ("Redmi Note 13 Pro+", 2024, {"display": "6.67\" AMOLED 120Hz", "cpu": "Dimensity 7200 Ultra", "ram": "8/12 GB", "storage": "256/512 GB", "battery": "4820 mAh", "camera": "200+8+2 MP triple"}),
    ("Redmi 12", 2023, {"display": "6.79\" IPS LCD 90Hz", "cpu": "Helio G88", "ram": "4/8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+8+2 MP triple"}),
    ("Redmi 12C", 2023, {"display": "6.71\" IPS LCD 60Hz", "cpu": "Helio G85", "ram": "3/4/6 GB", "storage": "32/64/128 GB", "battery": "5000 mAh", "camera": "50+0.08 MP dual"}),
    ("Redmi 13C", 2023, {"display": "6.74\" IPS LCD 90Hz", "cpu": "Helio G85", "ram": "4/6/8 GB", "storage": "128 GB", "battery": "5000 mAh", "camera": "50+0.08 MP dual"}),
    ("Redmi 13", 2024, {"display": "6.79\" IPS LCD 90Hz", "cpu": "Helio G91 Ultra", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5030 mAh", "camera": "108+0.08 MP dual"}),
    ("Redmi A3", 2024, {"display": "6.71\" IPS LCD 90Hz", "cpu": "Helio G36", "ram": "3/4/6 GB", "storage": "64/128 GB", "battery": "5000 mAh", "camera": "8 MP single"}),
    # POCO Series
    ("POCO X5 Pro", 2023, {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 778G", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "108+8+2 MP triple"}),
    ("POCO X5", 2023, {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 695", "ram": "6/8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "48+8+2 MP triple"}),
    ("POCO X6 Pro", 2024, {"display": "6.67\" Flow AMOLED 120Hz", "cpu": "Dimensity 8300 Ultra", "ram": "8/12 GB", "storage": "256/512 GB", "battery": "5000 mAh", "camera": "64+8+2 MP triple"}),
    ("POCO M6 Pro", 2024, {"display": "6.67\" AMOLED 120Hz", "cpu": "Helio G99 Ultra", "ram": "8/12 GB", "storage": "256/512 GB", "battery": "5000 mAh", "camera": "64+8+2 MP triple"}),
    ("POCO F5", 2023, {"display": "6.67\" AMOLED 120Hz", "cpu": "Snapdragon 7+ Gen 2", "ram": "8/12 GB", "storage": "256/512 GB", "battery": "5000 mAh", "camera": "64+8+2 MP triple"}),
    ("POCO F6 Pro", 2024, {"display": "6.67\" AMOLED 144Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "12/16 GB", "storage": "256/512 GB/1 TB", "battery": "5000 mAh", "camera": "50+8+2 MP triple"}),
    # Xiaomi flagship
    ("Xiaomi 13", 2023, {"display": "6.36\" AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "4500 mAh", "camera": "54+10+12 MP triple"}),
    ("Xiaomi 13 Pro", 2023, {"display": "6.73\" AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "12 GB", "storage": "256 GB", "battery": "4820 mAh", "camera": "50+10+12 MP triple"}),
    ("Xiaomi 14", 2024, {"display": "6.36\" AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 3", "ram": "12/16 GB", "storage": "256/512 GB/1 TB", "battery": "4610 mAh", "camera": "50+10+12 MP triple"}),
    ("Xiaomi 14 Pro", 2024, {"display": "6.73\" AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 3", "ram": "12/16 GB", "storage": "256/512 GB/1 TB", "battery": "4880 mAh", "camera": "50+10+12 MP triple"}),
    ("Xiaomi 14 Ultra", 2024, {"display": "6.73\" AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 3", "ram": "16 GB", "storage": "512 GB/1 TB", "battery": "5300 mAh", "camera": "50+50+50+12 MP quad"}),
]
for name, year, specs in xiaomi_models:
    upsert_model(xiaomi, name, year, specs)
print("Xiaomi done")

# ─── HUAWEI ──────────────────────────────────────────────
huawei = get_or_create_brand("Huawei")
huawei_models = [
    ("P30", 2019, {"display": "6.1\" AMOLED", "cpu": "Kirin 980", "ram": "6/8 GB", "storage": "128 GB", "battery": "3650 mAh", "camera": "40+16+8 MP triple"}),
    ("P30 Pro", 2019, {"display": "6.47\" AMOLED", "cpu": "Kirin 980", "ram": "8 GB", "storage": "128/256/512 GB", "battery": "4200 mAh", "camera": "40+20+8 MP triple"}),
    ("P40", 2020, {"display": "6.1\" OLED", "cpu": "Kirin 990 5G", "ram": "8 GB", "storage": "128 GB", "battery": "3800 mAh", "camera": "50+16+8 MP triple"}),
    ("P40 Pro", 2020, {"display": "6.58\" OLED 90Hz", "cpu": "Kirin 990 5G", "ram": "8 GB", "storage": "128/256 GB", "battery": "4200 mAh", "camera": "50+40+12 MP triple"}),
    ("Mate 30 Pro", 2019, {"display": "6.53\" OLED 90Hz", "cpu": "Kirin 990", "ram": "8 GB", "storage": "128/256 GB", "battery": "4500 mAh", "camera": "40+40+8 MP triple"}),
    ("Mate 40 Pro", 2020, {"display": "6.76\" OLED 90Hz", "cpu": "Kirin 9000", "ram": "8/12 GB", "storage": "256 GB", "battery": "4400 mAh", "camera": "50+20+12 MP triple"}),
    ("Nova 9", 2021, {"display": "6.57\" AMOLED 120Hz", "cpu": "Snapdragon 778G", "ram": "8 GB", "storage": "128/256 GB", "battery": "4300 mAh", "camera": "50+8+2+2 MP quad"}),
    ("Nova 11", 2023, {"display": "6.7\" OLED 120Hz", "cpu": "Snapdragon 778G", "ram": "8 GB", "storage": "128/256 GB", "battery": "4500 mAh", "camera": "50+8+2 MP triple"}),
]
for name, year, specs in huawei_models:
    upsert_model(huawei, name, year, specs)
print("Huawei done")

# ─── OnePlus ─────────────────────────────────────────────
oneplus = get_or_create_brand("OnePlus")
oneplus_models = [
    ("OnePlus 9", 2021, {"display": "6.55\" Fluid AMOLED 120Hz", "cpu": "Snapdragon 888", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "4500 mAh", "camera": "48+50+2 MP triple"}),
    ("OnePlus 9 Pro", 2021, {"display": "6.7\" Fluid AMOLED 120Hz", "cpu": "Snapdragon 888", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "4500 mAh", "camera": "48+50+8+2 MP quad"}),
    ("OnePlus 10 Pro", 2022, {"display": "6.7\" Fluid AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 1", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "48+50+8 MP triple"}),
    ("OnePlus 11", 2023, {"display": "6.7\" Fluid AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "8/16 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+48+32 MP triple"}),
    ("OnePlus 12", 2024, {"display": "6.82\" LTPO AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 3", "ram": "12/16 GB", "storage": "256/512 GB", "battery": "5400 mAh", "camera": "50+48+64 MP triple"}),
    ("OnePlus Nord 3", 2023, {"display": "6.74\" Fluid AMOLED 120Hz", "cpu": "Dimensity 9000", "ram": "8/16 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "50+8+2 MP triple"}),
]
for name, year, specs in oneplus_models:
    upsert_model(oneplus, name, year, specs)
print("OnePlus done")

# ─── OPPO ────────────────────────────────────────────────
oppo = get_or_create_brand("Oppo")
oppo_models = [
    ("Reno 8", 2022, {"display": "6.4\" AMOLED 90Hz", "cpu": "Helio G99", "ram": "8 GB", "storage": "128 GB", "battery": "4500 mAh", "camera": "50+8+2 MP triple"}),
    ("Reno 8 Pro", 2022, {"display": "6.7\" AMOLED 120Hz", "cpu": "Dimensity 8100 Max", "ram": "8/12 GB", "storage": "128/256 GB", "battery": "4500 mAh", "camera": "50+8+2 MP triple"}),
    ("Reno 10", 2023, {"display": "6.7\" AMOLED 120Hz", "cpu": "Snapdragon 778G", "ram": "8 GB", "storage": "128/256 GB", "battery": "5000 mAh", "camera": "64+32+8 MP triple"}),
    ("Reno 10 Pro", 2023, {"display": "6.74\" AMOLED 120Hz", "cpu": "Dimensity 8200", "ram": "12 GB", "storage": "256 GB", "battery": "4600 mAh", "camera": "50+32+8 MP triple"}),
    ("Find X6 Pro", 2023, {"display": "6.82\" AMOLED 120Hz", "cpu": "Snapdragon 8 Gen 2", "ram": "12/16 GB", "storage": "256/512 GB", "battery": "5000 mAh", "camera": "50+50+50 MP triple"}),
    ("A96", 2022, {"display": "6.62\" AMOLED 90Hz", "cpu": "Snapdragon 680", "ram": "8 GB", "storage": "128 GB", "battery": "4500 mAh", "camera": "64+2+2 MP triple"}),
]
for name, year, specs in oppo_models:
    upsert_model(oppo, name, year, specs)
print("Oppo done")

conn.commit()
conn.close()
print("All phone models seeded successfully!")

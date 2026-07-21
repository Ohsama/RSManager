import sqlite3, pathlib

db_path = None
for p in pathlib.Path(r"C:\Users\KT\Desktop\RSManager\backend").rglob("*.db"):
    db_path = p
    break
if not db_path:
    raise FileNotFoundError("No .db file found in backend folder")

print(f"Using DB: {db_path}")
conn = sqlite3.connect(str(db_path))
cur = conn.cursor()
cur.execute("UPDATE inventory_items SET item_type = 'phone' WHERE item_type = 'used_phone'")
print(f"Updated {cur.rowcount} rows from 'used_phone' to 'phone'")
conn.commit()
conn.close()
print("Migration done.")

import os
import secrets
import subprocess
import sys

def get_input(prompt, default):
    val = input(f"{prompt} [{default}]: ").strip()
    return val if val else default

def main():
    print("====================================================")
    print("  RSManager - Interactive Shop Installer / Setup")
    print("====================================================")
    print("This script will configure the branding, database, and")
    print("owner login credentials for this local installation.")
    print()

    # 1. Branding
    shop_name = get_input("Shop Name", "Khaled RepairShop")
    currency = get_input("Currency", "DA")
    
    # 2. Database
    db_host = get_input("PostgreSQL Host", "localhost")
    db_port = get_input("PostgreSQL Port", "5432")
    db_user = get_input("PostgreSQL Username", "postgres")
    db_pass = get_input("PostgreSQL Password", "LV2011")
    db_name = get_input("PostgreSQL Database Name", "rsmanager")

    # 3. Owner Credentials
    owner_name = get_input("Owner Full Name", "Shop Owner")
    owner_user = get_input("Owner Login Username", "owner")
    owner_pass = get_input("Owner Password (min 4 chars)", "admin123")
    owner_pin = get_input("Owner 4-digit login PIN", "1234")
    owner_email = get_input("Owner Email", "owner@repair.com")

    # Generate secure random secret key
    secret_key = secrets.token_hex(32)

    database_url = f"postgresql+asyncpg://{db_user}:{db_pass}@{db_host}:{db_port}/{db_name}"

    env_content = f"""# Database Configuration
POSTGRES_USER={db_user}
POSTGRES_PASSWORD={db_pass}
POSTGRES_DB={db_name}
DATABASE_URL={database_url}

# Security
SECRET_KEY={secret_key}
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480

# Shop Branding
SHOP_NAME={shop_name}
CURRENCY={currency}

# Seed Owner Account
OWNER_USERNAME={owner_user}
OWNER_PASSWORD={owner_pass}
OWNER_NAME={owner_name}
OWNER_PIN={owner_pin}
OWNER_EMAIL={owner_email}

# Thermal Printer (Optional)
PRINTER_HOST=
PRINTER_PORT=9100
"""

    backend_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "backend")
    env_path = os.path.join(backend_dir, ".env")

    print("\nWriting configuration file to backend/.env...")
    with open(env_path, "w", encoding="utf-8") as f:
        f.write(env_content)
    print("Configuration written successfully.")

    # Run Database migrations/seeds
    print("\nRunning database initialization...")
    
    # Determine the python command in the venv
    venv_python = os.path.join(backend_dir, "venv", "Scripts", "python.exe")
    if not os.path.exists(venv_python):
        # Fallback for unix/mac worktrees if any, or just search
        venv_python = os.path.join(backend_dir, "venv", "bin", "python")
        
    if not os.path.exists(venv_python):
        print("[WARNING] Virtual environment python not found at backend/venv. Using global python instead.")
        python_cmd = "python"
    else:
        python_cmd = venv_python

    try:
        # Run init_db in the backend folder
        result = subprocess.run(
            [python_cmd, "-m", "app.scripts.init_db"],
            cwd=backend_dir,
            capture_output=True,
            text=True
        )
        if result.returncode == 0:
            print(result.stdout)
            print("====================================================")
            print("  SETUP COMPLETE!")
            print("====================================================")
            print(f"Shop Name:      {shop_name}")
            print(f"Database:       {db_name} on {db_host}")
            print(f"Admin User:     {owner_user}")
            print(f"Admin Password: {owner_pass}")
            print(f"Admin PIN:      {owner_pin}")
            print()
            print("You can now start the application normally using run_local.bat")
        else:
            print("[ERROR] Database initialization failed:")
            print(result.stderr)
            print(result.stdout)
    except Exception as e:
        print(f"[ERROR] Failed to run database initialization script: {e}")

if __name__ == "__main__":
    main()

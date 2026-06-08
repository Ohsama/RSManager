@echo off
echo ===================================================
echo Khaled RepairShop - Local Start Script (No Docker)
echo ===================================================
echo.

:: Check for Python (prefer 3.12 via launcher, then fallback to python)
set PYTHON_CMD=python
py -3.12 --version >nul 2>&1
IF %ERRORLEVEL% EQU 0 (
    set PYTHON_CMD=py -3.12
) ELSE (
    python --version >nul 2>&1
    IF %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Python is not installed or not in PATH.
        echo Please install Python 3.10+ from python.org
        pause
        exit /b
    )
)

:: Check for Node.js
node --version >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js from nodejs.org
    pause
    exit /b
)

:: Start Backend
echo Starting Backend (FastAPI)...
cd backend
if not exist venv (
    echo Creating virtual environment...
    %PYTHON_CMD% -m venv venv
)
call venv\Scripts\activate
echo Installing Python dependencies...
pip install -r requirements.txt >nul
echo Initializing database and tables...
python -m app.scripts.init_db
start "RSManager Backend" cmd /c "venv\Scripts\activate && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

cd ..

:: Start Frontend
echo Starting Frontend (Vite/React)...
cd frontend
if not exist node_modules (
    echo Installing Node dependencies...
    call npm install
)
start "RSManager Frontend" cmd /c "npm run dev"

cd ..

echo.
echo ===================================================
echo ALL SERVICES STARTED!
echo.
echo 1. The Backend is running in a new window.
echo 2. The Frontend is running in a new window.
echo.
echo TO ACCESS LOCALLY:
echo Open your browser and go to: http://localhost:5173
echo.
echo TO ACCESS FROM OTHER DEVICES ON THIS WI-FI:
for /f "tokens=14" %%a in ('ipconfig ^| findstr IPv4') do set _IP=%%a
echo Open a browser on your phone/tablet and go to: http://%_IP%:5173
echo ===================================================
pause

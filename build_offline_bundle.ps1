$ErrorActionPreference = "Stop"
$ProgressPreference  = "SilentlyContinue"

# Force TLS 1.2 for all downloads
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$ROOT        = $PSScriptRoot
$BUNDLE      = "$ROOT\RSManager_Portable"
$OUTPUT_DIR  = "$ROOT\dist"
$WHEELS_DIR  = "$ROOT\wheels_py38"
$INNO_EXE    = "C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
$ISS_FILE    = "$env:TEMP\rsmanager_setup.iss"

# Output EXE name
$OUTPUT_NAME = "RSManager_Installer_v9.2"

# URLs
$PY_URL       = "https://www.python.org/ftp/python/3.12.4/python-3.12.4-embed-amd64.zip"
$INNO_URL     = "https://jrsoftware.org/download.php/is.exe"
$VCREDIST_URL = "https://aka.ms/vs/17/release/vc_redist.x64.exe"

# System pip/python (venv with working SSL)
$SYSTEM_PIP    = "$ROOT\backend\venv\Scripts\pip.exe"
$SYSTEM_PYTHON = "$ROOT\backend\venv\Scripts\python.exe"
$REQ_TXT       = "$ROOT\backend\requirements.txt"

function Step([int]$n, [int]$total, [string]$msg) { Write-Host ""; Write-Host "  [$n/$total] $msg" -ForegroundColor Cyan }
function OK([string]$msg)   { Write-Host "        OK  $msg" -ForegroundColor Green }
function WARN([string]$msg) { Write-Host "        ..  $msg" -ForegroundColor Yellow }
function FAIL([string]$msg) { Write-Host "        !!  $msg" -ForegroundColor Red; throw $msg }

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Magenta
Write-Host "   RSManager  -  Desktop App Installer Builder  v9.0      " -ForegroundColor Magenta
Write-Host "   pywebview + Edge WebView2 (Modern Chromium, Win 10/11)  " -ForegroundColor Magenta
Write-Host "==========================================================" -ForegroundColor Magenta

# ── PRE-CHECKS ────────────────────────────────────────────────────────────────
if (-not (Test-Path $SYSTEM_PIP))  { throw "System pip not found: $SYSTEM_PIP" }
if (-not (Test-Path $REQ_TXT))     { throw "requirements.txt not found: $REQ_TXT" }
if (-not (Test-Path "$ROOT\desktop_main.py")) { throw "desktop_main.py not found in $ROOT" }

# ── 1. Build React frontend ───────────────────────────────────────────────────
Step 1 7 "Building React frontend..."
Push-Location "$ROOT\frontend"
npm run build --silent
Pop-Location
if (-not (Test-Path "$ROOT\frontend\dist\index.html")) { throw "Frontend build failed" }
OK "Frontend built."

# ── 2. Prepare clean bundle directory ────────────────────────────────────────
Step 2 7 "Preparing bundle directory..."
if (Test-Path $BUNDLE) { Remove-Item -Recurse -Force $BUNDLE }
New-Item -ItemType Directory -Path "$BUNDLE\backend" | Out-Null
New-Item -ItemType Directory -Path "$BUNDLE\python"  | Out-Null

# Copy backend app code
Copy-Item -Path "$ROOT\backend\*" -Destination "$BUNDLE\backend" -Recurse `
    -Exclude "venv","__pycache__",".env","*.pyc","alembic.ini","Dockerfile","test_*.py","requirements-py38.txt"

# Copy built React frontend as static assets served by FastAPI
New-Item -ItemType Directory -Force -Path "$BUNDLE\backend\static" | Out-Null
Copy-Item -Path "$ROOT\frontend\dist\*" -Destination "$BUNDLE\backend\static" -Recurse -Force

# Copy desktop entry point and splash screen
Copy-Item "$ROOT\desktop_main.py" "$BUNDLE\desktop_main.py"
Copy-Item "$ROOT\splash.html" "$BUNDLE\splash.html"
if (Test-Path "$ROOT\app_icon.ico") {
    Copy-Item "$ROOT\app_icon.ico" "$BUNDLE\app_icon.ico"
}

OK "Files staged."

# ── 3. Portable Python 3.12.4 ────────────────────────────────────────────────
Step 3 7 "Setting up Portable Python 3.12.4..."
$pyZip = "$env:TEMP\py312_embed.zip"
WARN "Downloading Python 3.12.4 embed (~10MB)..."
curl.exe -L -s -o $pyZip $PY_URL
if (-not (Test-Path $pyZip)) { throw "Failed to download Python embed" }
Expand-Archive -Path $pyZip -DestinationPath "$BUNDLE\python" -Force
Remove-Item $pyZip

# Enable site-packages in embeddable Python
$pthPath = "$BUNDLE\python\python312._pth"
$pthContent = [System.IO.File]::ReadAllText($pthPath)
$pthContent = $pthContent -replace '#import site','import site'
$pthContent = $pthContent.TrimEnd() + "`r`nLib\site-packages`r`n"
[System.IO.File]::WriteAllText($pthPath, $pthContent, [System.Text.Encoding]::ASCII)

New-Item -ItemType Directory -Path "$BUNDLE\python\Lib\site-packages" -Force | Out-Null
OK "Python 3.12.4 extracted and patched."

# ── 4. Build + Download all Python 3.12 wheels (incl. pywebview) ────────────
Step 4 7 "Building Python 3.12 compatible packages (incl. pywebview + Edge WebView2)..."
if (Test-Path $WHEELS_DIR) { Remove-Item -Recurse -Force $WHEELS_DIR }
New-Item -ItemType Directory -Path $WHEELS_DIR | Out-Null

WARN "Building wheels. pywebview + pythonnet may take 1-3 minutes..."
& $SYSTEM_PIP wheel `
    --wheel-dir $WHEELS_DIR `
    -r $REQ_TXT
if ($LASTEXITCODE -ne 0) { throw "pip wheel failed" }
OK "Wheels downloaded."

WARN "Extracting wheels into portable Python's site-packages..."
$BUNDLE_FWD = $BUNDLE -replace '\\', '/'
$WHEELS_FWD = $WHEELS_DIR -replace '\\', '/'
& $SYSTEM_PYTHON -c "import zipfile, glob; [zipfile.ZipFile(f).extractall('$BUNDLE_FWD/python/Lib/site-packages') for f in glob.glob('$WHEELS_FWD/*.whl')]"
if ($LASTEXITCODE -ne 0) { throw "Wheel extraction failed" }

# Verify critical packages are present
$checks = @("uvicorn","fastapi","sqlalchemy","aiosqlite","pydantic","webview")
foreach ($pkg in $checks) {
    if (-not (Test-Path "$BUNDLE\python\Lib\site-packages\$pkg")) {
        FAIL "$pkg not found in site-packages!"
    }
}
OK "All packages installed and verified (pywebview + Edge WebView2 + pythonnet)."

# ── 5. Download VC++ 2022 Redistributable ────────────────────────────────────
Step 5 7 "Downloading VC++ 2022 Redistributable..."
$vcRedistPath = "$BUNDLE\redist\vc_redist.x64.exe"
New-Item -ItemType Directory -Path "$BUNDLE\redist" -Force | Out-Null
WARN "Downloading VC++ 2022 x64 (~25MB)..."
curl.exe -L -s -o $vcRedistPath $VCREDIST_URL
if (-not (Test-Path $vcRedistPath)) { throw "Failed to download VC++ redist" }
OK "VC++ 2022 redistributable downloaded."

# ── 6. Write startup scripts & Compile Launcher ───────────────────────────────
Step 6 7 "Writing startup scripts and compiling .exe launcher..."

# seed_admin.py — idempotent DB seeder
$seedAdmin = @'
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
'@
Set-Content "$BUNDLE\seed_admin.py" -Value $seedAdmin -Encoding ASCII

# C# Launcher code
$csLauncher = @'
using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;

namespace RSManager {
    class Program {
        static void Main() {
            string appDir = AppDomain.CurrentDomain.BaseDirectory;
            string pywPath = Path.Combine(appDir, "python", "pythonw.exe");
            string pyPath = Path.Combine(appDir, "python", "python.exe");
            string seedScript = Path.Combine(appDir, "seed_admin.py");
            string mainScript = Path.Combine(appDir, "desktop_main.py");
            
            // Set PYTHONPATH so python knows where to find the code
            Environment.SetEnvironmentVariable("PYTHONPATH", 
                Path.Combine(appDir, "python", "Lib", "site-packages") + ";" + 
                Path.Combine(appDir, "backend"));

            // 1. Seed DB silently
            try {
                using (Process seedProc = new Process()) {
                    seedProc.StartInfo.FileName = pyPath;
                    seedProc.StartInfo.Arguments = "\"" + seedScript + "\"";
                    seedProc.StartInfo.CreateNoWindow = true;
                    seedProc.StartInfo.UseShellExecute = false;
                    seedProc.StartInfo.WorkingDirectory = appDir;
                    seedProc.Start();
                    seedProc.WaitForExit();
                }
            } catch { /* Ignore seed errors */ }

            // 2. Launch Main App silently (pythonw avoids console window)
            try {
                using (Process mainProc = new Process()) {
                    mainProc.StartInfo.FileName = pywPath;
                    mainProc.StartInfo.Arguments = "\"" + mainScript + "\"";
                    mainProc.StartInfo.CreateNoWindow = true;
                    mainProc.StartInfo.UseShellExecute = false;
                    mainProc.StartInfo.WorkingDirectory = appDir;
                    mainProc.Start();
                }
            } catch (Exception ex) {
                // If it totally fails, at least show a message
                System.Windows.Forms.MessageBox.Show("Failed to launch RSManager: " + ex.Message, "Error", System.Windows.Forms.MessageBoxButtons.OK, System.Windows.Forms.MessageBoxIcon.Error);
            }
        }
    }
}
'@
$csFile = "$env:TEMP\RSManagerLauncher.cs"
Set-Content $csFile -Value $csLauncher -Encoding UTF8

WARN "Compiling RSMANAGER.exe launcher..."
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
    $csc = "$env:WINDIR\Microsoft.NET\Framework\v4.0.30319\csc.exe"
}
$iconPath = "$ROOT\app_icon.ico"
if (Test-Path $iconPath) {
    & $csc /nologo /win32icon:"$iconPath" /target:winexe /out:"$BUNDLE\RSMANAGER.exe" $csFile
} else {
    & $csc /nologo /target:winexe /out:"$BUNDLE\RSMANAGER.exe" $csFile
}
if ($LASTEXITCODE -ne 0) { throw "C# Compilation failed." }
Remove-Item $csFile -ErrorAction SilentlyContinue

OK "Startup scripts and RSMANAGER.exe compiled."

# ── 7. Build .exe installer with Inno Setup ───────────────────────────────────
Step 7 7 "Building .exe installer with Inno Setup..."

if (-not (Test-Path $INNO_EXE)) {
    WARN "Inno Setup not found. Downloading..."
    $innoInst = "$env:TEMP\innosetup_latest.exe"
    curl.exe -L -s -o $innoInst $INNO_URL
    if (-not (Test-Path $innoInst)) { throw "Failed to download Inno Setup" }
    Start-Process -FilePath $innoInst -ArgumentList "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /NOCANCEL" -Wait
    Remove-Item $innoInst -ErrorAction SilentlyContinue
    if (-not (Test-Path $INNO_EXE)) { throw "Inno Setup install failed." }
    OK "Inno Setup installed."
}

if (-not (Test-Path $OUTPUT_DIR)) { New-Item -ItemType Directory -Path $OUTPUT_DIR | Out-Null }

$BUNDLEiss = $BUNDLE.Replace('\','\\')
$OUTiss    = $OUTPUT_DIR.Replace('\','\\')

$iss = @"
[Setup]
AppName=RSManager
AppVersion=1.0
AppPublisher=RSManager Repair Shop
DefaultDirName={userdesktop}\RSMGR
DefaultGroupName=RSManager
OutputDir=$OUTiss
OutputBaseFilename=$OUTPUT_NAME
Compression=lzma2/ultra64
SolidCompression=yes
MinVersion=10.0
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
SetupIconFile=$ROOT\app_icon.ico

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"

[Files]
Source: "$BUNDLEiss\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userdesktop}\RSMANAGER"; Filename: "{app}\RSMANAGER.exe"; WorkingDir: "{app}"; Comment: "Launch RSMANAGER"
Name: "{group}\RSMANAGER";       Filename: "{app}\RSMANAGER.exe"; WorkingDir: "{app}"; Comment: "Launch RSMANAGER"
Name: "{group}\Uninstall RSMANAGER"; Filename: "{uninstallexe}"

[Run]
; Install VC++ redistributable silently
Filename: "{app}\redist\vc_redist.x64.exe"; Parameters: "/install /quiet /norestart"; StatusMsg: "Installing Visual C++ Runtime..."; Flags: waituntilterminated
; Offer to launch after install
Filename: "{app}\RSMANAGER.exe"; Description: "Launch RSMANAGER now"; Flags: postinstall nowait shellexec skipifsilent

[Code]
procedure CurPageChanged(CurPageID: Integer);
begin
  if CurPageID = wpFinished then
    WizardForm.FinishedLabel.Caption :=
      'RSMANAGER installed successfully!' + #13#10 + #13#10 +
      'A shortcut has been placed on your Desktop.' + #13#10 + #13#10 +
      'Default login credentials:' + #13#10 +
      '  Username : owner' + #13#10 +
      '  Password : admin123' + #13#10 +
      '  PIN      : 1234' + #13#10 + #13#10 +
      'Double-click the RSMANAGER icon on your Desktop to launch.';
end;
"@

Set-Content $ISS_FILE -Value $iss -Encoding UTF8
& $INNO_EXE $ISS_FILE
if ($LASTEXITCODE -ne 0) { throw "Inno Setup compilation failed (exit code: $LASTEXITCODE)" }
Remove-Item $ISS_FILE -ErrorAction SilentlyContinue

$exePath = "$OUTPUT_DIR\$OUTPUT_NAME.exe"
if (-not (Test-Path $exePath)) { throw "Installer EXE not found: $exePath" }
$sizeMB = [math]::Round((Get-Item $exePath).Length / 1MB, 1)

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  BUILD COMPLETE!  v7.0 - DESKTOP + WEB APP                " -ForegroundColor Green
Write-Host ""
Write-Host "  Installer : $exePath" -ForegroundColor White
Write-Host "  Size      : $sizeMB MB" -ForegroundColor White
Write-Host ""
Write-Host "  Includes  : Python 3.12.4 + pywebview + VC++ Runtime    " -ForegroundColor Cyan
Write-Host "  Desktop   : Native Edge WebView2 window (no browser!)   " -ForegroundColor Cyan
Write-Host "  Web App   : http://<local-ip>:8000 from any device       " -ForegroundColor Cyan
Write-Host "  Installs to: Desktop\RSMGR  (no admin needed!)          " -ForegroundColor Green
Write-Host "  Works on  : Windows 10/11 x64                           " -ForegroundColor Green
Write-Host "  Login     : owner / admin123  (PIN: 1234)                " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host ""

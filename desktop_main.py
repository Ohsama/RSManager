"""
RSManager Desktop Entry Point
Starts the FastAPI server in a background thread, then opens a native
pywebview window using Microsoft Edge WebView2 (built into Windows 10/11).

- Server binds to 0.0.0.0 so local-network devices can also use it as a web app
- Desktop window connects to http://127.0.0.1:8000 (loopback)
- Closing the window shuts the server and all threads down cleanly
"""

import sys
import os

# ── Fix missing stdout/stderr when launched by pythonw.exe (no console) ───────
if sys.stdout is None:
    sys.stdout = open(os.devnull, "w")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w")

import threading
import time
import socket
import asyncio

# ── Paths ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR  = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(SCRIPT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)

# ── Load .env so DATABASE_URL, SECRET_KEY etc. are available ──────────────────
env_file = os.path.join(BACKEND_DIR, ".env")
if os.path.exists(env_file):
    with open(env_file) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


# ── Helper: wait until TCP port is open ───────────────────────────────────────
def wait_for_port(host: str, port: int, timeout: float = 30.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with socket.create_connection((host, port), timeout=1):
                return True
        except OSError:
            time.sleep(0.25)
    return False


# ── Start uvicorn server in a daemon thread ────────────────────────────────────
_server_error: str = ""

def start_server():
    global _server_error
    try:
        # Windows requires the selector event-loop for asyncio in threads
        if sys.platform == "win32":
            asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

        import uvicorn
        from app.main import app  # direct import — avoids working-dir issues

        # Bind to 0.0.0.0 so local-network clients can reach the web app too
        uvicorn.run(
            app,
            host="0.0.0.0",
            port=8000,
            log_level="error",
        )
    except Exception:
        import traceback
        _server_error = traceback.format_exc()
        crash_path = os.path.join(SCRIPT_DIR, "server_crash.txt")
        with open(crash_path, "w") as f:
            f.write(_server_error)


server_thread = threading.Thread(target=start_server, daemon=True)
server_thread.start()

APP_TITLE = "RSManager"
APP_URL   = "http://127.0.0.1:8000"


# ── Python API for Web Frontend ───────────────────────────────────────────────
class DesktopApi:
    def print_pdf_url(self, pdf_url: str):
        """Downloads a PDF from a URL and prints it using the default system printer."""
        import tempfile
        import win32api
        import win32print
        import urllib.request
        import os

        try:
            # Download PDF to a temporary file
            fd, temp_path = tempfile.mkstemp(suffix=".pdf")
            os.close(fd)
            urllib.request.urlretrieve(pdf_url, temp_path)

            # Open the PDF in the default system viewer so the user can use the native print dialog
            os.startfile(temp_path)
            return {"status": "success", "message": "Print dialog opened"}
        except Exception as e:
            import traceback
            traceback.print_exc()
            return {"status": "error", "message": str(e)}

def _show_error(title: str, message: str):
    """Show a native Windows error dialog (works without console)."""
    try:
        import ctypes
        ctypes.windll.user32.MessageBoxW(0, message, title, 0x10)  # MB_ICONERROR
    except Exception:
        pass


def main():
    # ── Open Edge WebView2 desktop window immediately ─────────────────────────
    import webview
    
    # Set AppUserModelID so Windows taskbar groups the icon properly
    try:
        import ctypes
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("RSManager.RepairShopApp.1")
    except Exception:
        pass

    icon_path = os.path.join(SCRIPT_DIR, "app_icon.ico")
    if not os.path.exists(icon_path):
        icon_path = None

    splash_path = os.path.join(SCRIPT_DIR, "splash.html")
    initial_url = f"file:///{splash_path.replace(chr(92), '/')}" if os.path.exists(splash_path) else APP_URL

    # Expose the API to JavaScript
    api = DesktopApi()

    window = webview.create_window(
        title=APP_TITLE,
        url=initial_url,
        width=1440,
        height=900,
        min_size=(1024, 700),
        resizable=True,
        confirm_close=False,
        js_api=api
    )

    # Use Edge WebView2 (built into Windows 10/11 — modern Chromium, supports ES2020+)
    webview.start(gui="edgechromium", icon=icon_path)

    # Window was closed — force-exit to kill the daemon server thread
    os._exit(0)

if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback
        msg = traceback.format_exc()
        crash_path = os.path.join(SCRIPT_DIR, "desktop_crash.txt")
        try:
            with open(crash_path, "w") as f:
                f.write(msg)
        except Exception:
            pass
        _show_error("RSManager — Fatal Error", "RSManager crashed.\n\nSee desktop_crash.txt for details.")

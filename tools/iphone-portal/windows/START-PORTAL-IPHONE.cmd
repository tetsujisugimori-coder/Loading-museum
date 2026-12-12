@echo off
cd /d "%~dp0"
py -3 -c "import sys; raise SystemExit(sys.version_info < (3,10))" >nul 2>&1
if errorlevel 1 (
  echo Python 3.10 or newer with the Windows py launcher is required.
  pause
  exit /b 1
)
echo Use a trusted private Wi-Fi network only. The local connection is HTTP.
echo Open the printed URL in iPhone Safari on the same Wi-Fi.
echo To stop the server, return to this window and press Ctrl+C.
py -3 serve.py dist --ask-lan --port 8765
if errorlevel 1 pause

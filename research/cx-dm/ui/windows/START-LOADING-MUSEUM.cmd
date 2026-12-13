@echo off
setlocal
cd /d "%~dp0"
set "LAN_ARGUMENT="
if /I "%~1"=="--lan" set "LAN_ARGUMENT=--ask-lan"
if defined LAN_ARGUMENT echo Open the printed address in Safari on an iPhone connected to the same home Wi-Fi.
echo Portal: open the printed URL. Research rooms: add research.html to that URL.
echo To stop, return to this window and press Ctrl+C.
py -3 -c "import sys; raise SystemExit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 (
  py -3 serve.py web --preparation --port 8765 %LAN_ARGUMENT%
  exit /b
)
python -c "import sys; raise SystemExit(sys.version_info < (3,10))" >nul 2>&1
if errorlevel 1 (
  echo Python 3.10 or newer is required.
  exit /b 1
)
python serve.py web --preparation --port 8765 %LAN_ARGUMENT%

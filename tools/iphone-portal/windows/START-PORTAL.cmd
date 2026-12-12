@echo off
cd /d "%~dp0"
py -3 -c "import sys; raise SystemExit(sys.version_info < (3,10))" >nul 2>&1
if errorlevel 1 (
  echo Python 3.10 or newer with the Windows py launcher is required.
  pause
  exit /b 1
)
echo Open http://127.0.0.1:8765/ in Edge or Chrome after the verification succeeds.
echo To stop the server, return to this window and press Ctrl+C.
py -3 serve.py dist --bind 127.0.0.1 --port 8765
if errorlevel 1 pause

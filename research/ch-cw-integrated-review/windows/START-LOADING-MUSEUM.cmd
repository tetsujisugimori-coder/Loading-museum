@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install or enable Node.js and run this file again.
  pause
  exit /b 1
)
if exist "portal\START-PORTAL.cmd" start "Loading Museum iPhone Portal" cmd /c call "%~dp0portal\START-PORTAL.cmd"
node serve.mjs
pause

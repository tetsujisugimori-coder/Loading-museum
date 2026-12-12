@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install or enable Node.js and run this file again.
  pause
  exit /b 1
)
echo Use on a trusted home network. Close this window after testing.
if exist "portal\START-PORTAL-IPHONE.cmd" start "Loading Museum iPhone Portal LAN" cmd /c call "%~dp0portal\START-PORTAL-IPHONE.cmd"
node serve.mjs --lan
pause

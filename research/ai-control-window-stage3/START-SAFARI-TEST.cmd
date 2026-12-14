@echo off
setlocal
where py >nul 2>&1 || (echo Python 3 launcher is required. & pause & exit /b 1)
echo Private household Wi-Fi only. Do not disable or modify firewall settings.
echo This serves only the synthetic Research HTML. Ctrl+C stops it.
py -3 "%~dp0serve-safari.py" --prompt --private-lan
pause

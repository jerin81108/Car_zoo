@echo off
title CarZoo - Unified Certified Second-Hand Car Platform
color 0B
echo =====================================================================
echo   CARZOO: Unified Automotive Platform Running on Python Backend
echo =====================================================================
echo.
echo   [1] Unified Platform (Role Chooser): http://127.0.0.1:5000/
echo   [2] Public Buyer Marketplace:        http://127.0.0.1:5000/buyer
echo   [3] Showroom Partner Console:        http://127.0.0.1:5000/dealer
echo.
echo Launching CarZoo in browser...
timeout /t 2 >nul
start "" "http://127.0.0.1:5000/"
if exist "%~dp0..\.venv\Scripts\python.exe" (
    "%~dp0..\.venv\Scripts\python.exe" "%~dp0server.py"
) else (
    python "%~dp0server.py"
)
pause

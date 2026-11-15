@echo off
title CarZoo - Certified Second-Hand Car Showroom & Buyer Platform
color 0B
echo =====================================================================
echo   CARZOO: Two Connected Platforms Running on One Python Backend
echo =====================================================================
echo.
echo   [1] Public Buyer Marketplace: http://127.0.0.1:5000/
echo   [2] Showroom Partner Console: http://127.0.0.1:5000/showroom
echo   [3] Mobile Phone Access Hub:  http://127.0.0.1:5000/mobile
echo.
echo Mobile Phone Links (Open on mobile phone connected to same Wi-Fi):
echo   - Buyer Mobile App:    http://10.50.15.135:5000/
echo   - Showroom Mobile App: http://10.50.15.135:5000/showroom
echo   - Mobile App Gateway:  http://10.50.15.135:5000/mobile
echo.
echo Verified Demo Showroom Accounts (1-Click Autofill in Portal):
echo   - Bengaluru : SHR-BLR-01  (Password: password123)
echo   - Mumbai    : SHR-MUM-02  (Password: password123)
echo   - New Delhi : SHR-DEL-03  (Password: password123)
echo   - Chennai   : SHR-CHN-04  (Password: password123)
echo   - Hyderabad : SHR-HYD-05  (Password: password123)
echo.
echo Launching Public Buyer Marketplace in browser...
timeout /t 2 >nul
start "" "http://127.0.0.1:5000/"
python server.py
pause

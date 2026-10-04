@echo off
echo ========================================================
echo   AutoHub - Allow Mobile Connection Through Firewall
echo ========================================================
echo.
netsh advfirewall firewall add rule name="AutoHub_Port_5173" dir=in action=allow protocol=TCP localport=5173
powershell -Command "Set-NetConnectionProfile -InterfaceAlias 'Wi-Fi' -NetworkCategory Private -ErrorAction SilentlyContinue"
echo.
echo [SUCCESS] Firewall rule added!
echo Your phone can now open: http://10.35.81.198:5173
echo.
pause

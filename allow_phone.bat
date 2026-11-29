@echo off
title CarZoo - Allow Mobile Phone Connection on Wi-Fi (Port 5000)
color 0A
echo =====================================================================
echo   CarZoo - Allow Mobile Phone Connection on Wi-Fi (Port 5000)
echo =====================================================================
echo.
netsh advfirewall firewall add rule name="CarZoo_Python_Port_5000" dir=in action=allow protocol=TCP localport=5000
echo.
echo [SUCCESS] Windows Firewall port 5000 opened for mobile phone connections!
echo.
echo Finding your PC's IP address on your Wi-Fi network:
for /f "tokens=4" %%a in ('route print ^| find " 0.0.0.0"') do (
    echo Open these URLs on your mobile phone browser (connected to same Wi-Fi):
    echo.
    echo   [1] Public Buyer App:    http://%%a:5000/people
    echo   [2] Showroom Dealer App: http://%%a:5000/dealer
    echo.
    goto :done
)
:done
echo Press any key to launch the CarZoo server...
pause
python server.py

@echo off
title Cafe App - Launcher
color 0A

echo ============================================
echo     CAFE APP - KHOI DONG HE THONG
echo ============================================
echo.

:: Kiểm tra XAMPP MySQL có đang chạy không
echo [1/3] Kiem tra MySQL (XAMPP)...
netstat -ano | findstr :3306 >nul 2>&1
IF ERRORLEVEL 1 (
    echo  [!] MySQL chua chay! Hay mo XAMPP va Start MySQL truoc.
    pause
    exit
) ELSE (
    echo  [OK] MySQL dang chay tren port 3306
)

:: Set Maven vào PATH
set "MAVEN_HOME=G:\TL\maven\apache-maven-3.9.6"
set "PATH=%MAVEN_HOME%\bin;%PATH%"

:: Chạy Backend trong cửa sổ mới
echo.
echo [2/3] Khoi dong Backend (Spring Boot - port 8080)...
start "BACKEND" cmd /k "color 0B && echo === SPRING BOOT BACKEND === && cd /d G:\TL\backend && set PATH=G:\TL\maven\apache-maven-3.9.6\bin;%PATH% && mvn spring-boot:run"

:: Chạy Ngrok trong cửa sổ mới
echo.
echo [2.5/3] Khoi dong Ngrok Tunnel...
start "NGROK" cmd /k "color 0D && echo === NGROK TUNNEL === && cd /d G:\TL && run-ngrok.bat"

:: Đợi backend khởi động
echo  Doi backend khoi dong (15 giay)...
timeout /t 15 /nobreak >nul

:: Chạy Frontend trong cửa sổ mới
echo.
echo [3/3] Khoi dong Frontend (Expo React Native)...
start "FRONTEND" cmd /k "color 0E && echo === EXPO FRONTEND === && cd /d G:\TL\frontend && npx expo start --tunnel"

echo.
echo ============================================
echo  [XONG] Ca hai da khoi dong!
echo  - Backend : http://localhost:8080
echo  - Frontend: Quet QR trong cua so Expo
echo ============================================
echo.
pause

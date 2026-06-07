@echo off
title Cafe App - Dung He Thong
color 0C

echo ============================================
echo     TAT BACKEND VA FRONTEND
echo ============================================
echo.

:: Tắt cửa sổ Backend, Frontend và Ngrok
echo Dang tat Backend, Frontend va Ngrok...
taskkill /FI "WINDOWTITLE eq BACKEND" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq FRONTEND" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq NGROK" /F >nul 2>&1
taskkill /IM ngrok.exe /F >nul 2>&1

:: Tắt toàn bộ Java process của Spring Boot
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
)

echo  [OK] Da tat Backend (port 8080)
echo  [OK] Da tat Frontend (Expo)
echo.
pause

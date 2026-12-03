@echo off
title ResolveMate Launcher
echo ====================================================
echo   ResolveMate - AI Payment Dispute Resolution
echo ====================================================
echo.
echo Starting Backend (http://127.0.0.1:8000)...
start "ResolveMate Backend" cmd /k "%~dp0start_backend.bat"

timeout /t 3 /nobreak >nul

echo Starting Frontend (http://localhost:5173)...
start "ResolveMate Frontend" cmd /k "%~dp0start_frontend.bat"

timeout /t 4 /nobreak >nul

echo Opening ResolveMate in your default browser...
start "" "http://localhost:5173"
echo.
echo Both servers launched in separate windows. Close those windows to stop the servers.

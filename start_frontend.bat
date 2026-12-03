@echo off
title ResolveMate - React Frontend
cd /d "%~dp0frontend"

if not exist "node_modules" (
    echo [ResolveMate] Installing frontend packages...
    call npm install
)

echo [ResolveMate] Starting Vite React Frontend on http://localhost:5173 ...
call npm run dev
pause

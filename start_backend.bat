@echo off
title ResolveMate - FastAPI Backend
cd /d "%~dp0backend"

if not exist ".venv\Scripts\python.exe" (
    echo [ResolveMate] Virtual environment not found. Please run setup first or see README.md.
    pause
    exit /b 1
)

echo [ResolveMate] Starting FastAPI Backend on http://127.0.0.1:8000 ...
".venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause

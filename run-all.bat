@echo off
title GovInsight AI - Project Launcher
color 0b

echo ===================================================
echo           GOVINSIGHT AI - SYSTEM LAUNCHER
echo ===================================================
echo.

:: 1. Start MongoDB Service
echo [1/4] Ensuring MongoDB is running...
net start MongoDB >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo     MongoDB service started successfully.
) else (
    echo     Starting MongoDB server directly...
    start "GovInsight AI - MongoDB Server (Port 27017)" cmd /k ""C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe" --config "C:\Program Files\MongoDB\Server\9.0\bin\mongod.cfg""
)
echo.

:: 2. Start AI Service (Python FastAPI)
echo [2/4] Starting AI Service (FastAPI on Port 8000)...
start "GovInsight AI - AI Service (Port 8000)" cmd /k "cd /d "%~dp0govinsight-ai\ai-service" && call venv\Scripts\activate && python main.py"
timeout /t 2 /nobreak >nul

:: 3. Start Backend Server (Node.js Express)
echo [3/4] Starting Backend API (Port 5001)...
start "GovInsight AI - Backend API (Port 5001)" cmd /k "cd /d "%~dp0govinsight-ai\backend" && npm run dev"
timeout /t 2 /nobreak >nul

:: 4. Start Frontend Server (Vite React)
echo [4/4] Starting Frontend (Port 5173)...
start "GovInsight AI - Frontend (Port 5173)" cmd /k "cd /d "%~dp0govinsight-ai\frontend" && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo ===================================================
echo     All GovInsight AI services have been launched!
echo ===================================================
echo.
echo - Frontend:    http://localhost:5173
echo - Backend API: http://localhost:5001
echo - AI Service:  http://localhost:8000
echo - Swagger API: http://localhost:8000/docs
echo.
echo Press any key to open the web app in your browser...
pause >nul
start http://localhost:5173


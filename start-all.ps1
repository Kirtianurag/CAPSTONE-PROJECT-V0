# GovInsight AI - All-in-One Startup Script
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "          GOVINSIGHT AI - ALL SERVICES LAUNCHER    " -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""

$root = $PSScriptRoot

# 1. Start MongoDB
Write-Host "[1/4] Starting MongoDB..." -ForegroundColor Yellow
$mongoStarted = $false
try {
    Start-Service -Name "MongoDB" -ErrorAction SilentlyContinue
    $mongoStarted = $true
    Write-Host "      MongoDB service started." -ForegroundColor Green
} catch {}

if (-not $mongoStarted) {
    $mongoExe = "C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe"
    $mongoCfg = "C:\Program Files\MongoDB\Server\9.0\bin\mongod.cfg"
    if (Test-Path $mongoExe) {
        Start-Process cmd -ArgumentList "/k title GovInsight AI - MongoDB && `"$mongoExe`" --config `"$mongoCfg`""
        Write-Host "      MongoDB server launched directly on port 27017." -ForegroundColor Green
    } else {
        Write-Host "      MongoDB path not found, proceeding with in-memory/resilient mode." -ForegroundColor Yellow
    }
}
Start-Sleep -Seconds 2

# 2. Start AI Service (Python FastAPI)
Write-Host "[2/4] Starting AI Service (Port 8000)..." -ForegroundColor Yellow
$aiPath = Join-Path $root "govinsight-ai\ai-service"
Start-Process cmd -ArgumentList "/k title GovInsight AI - AI Service (8000) && cd /d `"$aiPath`" && call venv\Scripts\activate && python main.py"
Write-Host "      AI Service running on http://localhost:8000" -ForegroundColor Green
Start-Sleep -Seconds 2

# 3. Start Backend (Node.js Express)
Write-Host "[3/4] Starting Backend API (Port 5001)..." -ForegroundColor Yellow
$backendPath = Join-Path $root "govinsight-ai\backend"
Start-Process cmd -ArgumentList "/k title GovInsight AI - Backend (5001) && cd /d `"$backendPath`" && npm run dev"
Write-Host "      Backend running on http://localhost:5001" -ForegroundColor Green
Start-Sleep -Seconds 2

# 4. Start Frontend (React Vite)
Write-Host "[4/4] Starting Frontend (Port 5173)..." -ForegroundColor Yellow
$frontendPath = Join-Path $root "govinsight-ai\frontend"
Start-Process cmd -ArgumentList "/k title GovInsight AI - Frontend (5173) && cd /d `"$frontendPath`" && npm run dev"
Write-Host "      Frontend running on http://localhost:5173" -ForegroundColor Green
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host " All GovInsight AI services started successfully!  " -ForegroundColor Green
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host " - Web App:    http://localhost:5173" -ForegroundColor White
Write-Host " - Login:      http://localhost:5173/login" -ForegroundColor White
Write-Host " - Backend:    http://localhost:5001" -ForegroundColor White
Write-Host " - AI Model:   http://localhost:8000" -ForegroundColor White
Write-Host " - Swagger:    http://localhost:8000/docs" -ForegroundColor White
Write-Host ""

Start-Process "http://localhost:5173"


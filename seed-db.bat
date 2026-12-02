@echo off
title GovInsight AI - Database Seeder
color 0a

echo ===================================================
echo        GOVINSIGHT AI - SEED DEMO DATA
echo ===================================================
echo.
echo Ensuring MongoDB is running...
net start MongoDB >nul 2>&1
echo.
echo Seeding database with projects, vendors, anomalies, and demo users...
cd /d "%~dp0govinsight-ai\backend"
node seed/seedData.js
echo.
echo Seeding complete!
pause


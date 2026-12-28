@echo off
echo ========================================================
echo   Starting AI Resume Analyzer Full-Stack Application
echo ========================================================

echo [1/3] Starting Python AI Engine on port 5000...
start "AI Engine - Port 5000" cmd /k "cd /d "%~dp0ai-engine" && python run.py"

echo [2/3] Starting Spring Boot Backend on port 8080...
start "Spring Boot Backend - Port 8080" cmd /k "cd /d "%~dp0backend" && mvn spring-boot:run"

echo [3/3] Starting React Frontend on port 3000...
start "React Frontend - Port 3000" cmd /k "cd /d "%~dp0frontend" && npm start"

echo.
echo All 3 services are launching in separate terminal windows!
echo - AI Engine: http://localhost:5000
echo - Backend:   http://localhost:8080
echo - Frontend:  http://localhost:3000
echo.
pause

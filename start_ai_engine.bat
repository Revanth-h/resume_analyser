@echo off
echo Starting Python AI Engine on port 5000...
cd /d "%~dp0ai-engine"
if exist "venv\Scripts\activate.bat" (
    call venv\Scripts\activate.bat
)
python run.py

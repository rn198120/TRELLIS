@echo off
setlocal
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo [ERROR] Python environment .venv not found. Run SETUP_AND_LAUNCH.bat first.
    exit /b 1
)
if not exist "dashboard\dist\index.html" (
    echo [ERROR] Built frontend dashboard\dist\index.html not found. Run SETUP_AND_LAUNCH.bat first.
    exit /b 1
)

echo Starting TRELLIS Digital Communication Laboratory at http://127.0.0.1:8000
start "" http://127.0.0.1:8000
".venv\Scripts\python.exe" -m uvicorn src.api:app --host 127.0.0.1 --port 8000
endlocal

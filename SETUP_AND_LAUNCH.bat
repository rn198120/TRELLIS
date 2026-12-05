@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

echo ========================================================================
echo   TRELLIS - Portable First-Time Setup and Launch
echo ========================================================================

set "PY_CMD="
where py >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    py -3 --version >nul 2>&1
    if !ERRORLEVEL! EQU 0 set "PY_CMD=py -3"
)
if not defined PY_CMD (
    where python >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        python --version >nul 2>&1
        if !ERRORLEVEL! EQU 0 set "PY_CMD=python"
    )
)
if not defined PY_CMD (
    echo [ERROR] Python 3.10+ was not found on PATH. Please install Python 3 and retry.
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo [1/4] Creating Python virtual environment in .venv...
    %PY_CMD% -m venv .venv
    if !ERRORLEVEL! NEQ 0 (
        echo [ERROR] Failed to create virtual environment.
        exit /b 1
    )
) else (
    echo [1/4] Using existing .venv virtual environment.
)

echo [2/4] Installing Python dependencies from requirements.txt...
".venv\Scripts\python.exe" -m pip install --upgrade pip
if %ERRORLEVEL% NEQ 0 exit /b 1
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if %ERRORLEVEL% NEQ 0 exit /b 1

if not exist "dashboard\dist\index.html" (
    echo [3/4] Building TRELLIS React frontend bundle...
    where npm.cmd >nul 2>&1
    if !ERRORLEVEL! NEQ 0 (
        echo [ERROR] Node.js / npm.cmd not found on PATH. Install Node.js LTS to build dashboard\dist.
        exit /b 1
    )
    pushd dashboard
    call npm.cmd install
    if !ERRORLEVEL! NEQ 0 (
        popd
        exit /b 1
    )
    call npm.cmd run build
    if !ERRORLEVEL! NEQ 0 (
        popd
        exit /b 1
    )
    popd
) else (
    echo [3/4] Prebuilt frontend found in dashboard\dist.
)

echo [4/4] Launching TRELLIS dashboard...
call "%~dp0LAUNCH.bat"
endlocal

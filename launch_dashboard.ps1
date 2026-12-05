$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

if (-not (Test-Path "$ProjectRoot\.venv\Scripts\python.exe")) {
    throw "Virtual environment .venv not found. Run SETUP_AND_LAUNCH.bat first."
}
if (-not (Test-Path "$ProjectRoot\dashboard\dist\index.html")) {
    throw "Built frontend dashboard\dist\index.html not found. Run SETUP_AND_LAUNCH.bat first."
}

Write-Host "Starting TRELLIS Digital Communication Laboratory at http://127.0.0.1:8000" -ForegroundColor Cyan
Start-Process "http://127.0.0.1:8000"
& "$ProjectRoot\.venv\Scripts\python.exe" -m uvicorn src.api:app --host 127.0.0.1 --port 8000

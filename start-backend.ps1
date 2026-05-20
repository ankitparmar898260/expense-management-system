Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "   Starting Vortex ERP Backend Server    " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

Set-Location $PSScriptRoot\backend
.\venv\Scripts\python run.py

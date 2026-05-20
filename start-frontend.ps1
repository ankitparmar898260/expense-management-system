Write-Host "=========================================" -ForegroundColor Magenta
Write-Host "   Starting Vortex ERP Frontend Server   " -ForegroundColor Magenta
Write-Host "=========================================" -ForegroundColor Magenta

Set-Location $PSScriptRoot\frontend
npm run dev

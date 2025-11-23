# Stop any process using port 5001
Write-Host "Checking for processes using port 5001..." -ForegroundColor Yellow

$connections = Get-NetTCPConnection -LocalPort 5001 -ErrorAction SilentlyContinue
if ($connections) {
    $processIds = $connections | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($pid in $processIds) {
        Write-Host "Stopping process $pid..." -ForegroundColor Red
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Seconds 2
    Write-Host "Processes stopped." -ForegroundColor Green
} else {
    Write-Host "No process found using port 5001." -ForegroundColor Green
}

# Run the application
Write-Host "`nStarting backend on http://localhost:5001..." -ForegroundColor Cyan
dotnet run

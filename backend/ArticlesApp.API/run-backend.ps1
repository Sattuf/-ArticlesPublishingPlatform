# Stop any process using port 5000
$process = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
if ($process) {
    Write-Host "Stopping process $process using port 5000..."
    Stop-Process -Id $process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

# Run the application on port 5001
Write-Host "Starting backend on http://localhost:5001..."
dotnet run --urls "http://localhost:5001"

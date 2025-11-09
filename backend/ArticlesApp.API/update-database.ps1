# Update Database Script
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Updating Database" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if there are pending migrations
Write-Host "Checking for pending migrations..." -ForegroundColor Yellow
dotnet ef migrations list

Write-Host ""
Write-Host "Creating new migration for Status field..." -ForegroundColor Yellow
dotnet ef migrations add AddStatusToArticles

Write-Host ""
Write-Host "Applying migrations to database..." -ForegroundColor Yellow
dotnet ef database update

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Database updated successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Read-Host "Press Enter to exit"

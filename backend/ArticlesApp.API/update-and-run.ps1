# تحديث قاعدة البيانات وتشغيل Backend

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  تحديث قاعدة البيانات وتشغيل Backend" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# التحقق من وجود dotnet
Write-Host "1. التحقق من dotnet..." -ForegroundColor Yellow
$dotnetVersion = dotnet --version
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✓ dotnet version: $dotnetVersion" -ForegroundColor Green
} else {
    Write-Host "   ✗ dotnet غير مثبت!" -ForegroundColor Red
    exit 1
}
Write-Host ""

# التحقق من اتصال قاعدة البيانات
Write-Host "2. التحقق من قاعدة البيانات..." -ForegroundColor Yellow
$connectionTest = dotnet ef database drop --force --dry-run 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✓ اتصال قاعدة البيانات ناجح" -ForegroundColor Green
} else {
    Write-Host "   ⚠ تحذير: تحقق من إعدادات قاعدة البيانات" -ForegroundColor Yellow
}
Write-Host ""

# تحديث قاعدة البيانات
Write-Host "3. تطبيق Migrations..." -ForegroundColor Yellow
dotnet ef database update
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✓ تم تحديث قاعدة البيانات بنجاح" -ForegroundColor Green
} else {
    Write-Host "   ✗ فشل تحديث قاعدة البيانات" -ForegroundColor Red
    Write-Host ""
    Write-Host "   الحلول الممكنة:" -ForegroundColor Yellow
    Write-Host "   - تأكد من تشغيل PostgreSQL" -ForegroundColor White
    Write-Host "   - تحقق من ConnectionString في appsettings.json" -ForegroundColor White
    Write-Host "   - جرب: dotnet ef database drop --force" -ForegroundColor White
    Write-Host "   - ثم: dotnet ef database update" -ForegroundColor White
    Write-Host ""
    Read-Host "اضغط Enter للمتابعة رغم الخطأ أو Ctrl+C للإلغاء"
}
Write-Host ""

# بناء المشروع
Write-Host "4. بناء المشروع..." -ForegroundColor Yellow
dotnet build
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✓ تم البناء بنجاح" -ForegroundColor Green
} else {
    Write-Host "   ✗ فشل البناء" -ForegroundColor Red
    exit 1
}
Write-Host ""

# تشغيل Backend
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Backend جاهز للتشغيل!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "URLs:" -ForegroundColor Cyan
Write-Host "  • API: http://localhost:5001" -ForegroundColor White
Write-Host "  • Swagger: http://localhost:5001/swagger" -ForegroundColor White
Write-Host ""
Write-Host "Endpoints الجديدة:" -ForegroundColor Cyan
Write-Host "  • POST /api/video/thumbnail - إضافة فيديو" -ForegroundColor White
Write-Host "  • GET /api/admin/AdminAnalytics/dashboard - إحصائيات" -ForegroundColor White
Write-Host ""
Write-Host "اضغط Ctrl+C لإيقاف Backend" -ForegroundColor Yellow
Write-Host ""

dotnet run

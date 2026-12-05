# Uygulamayı yerel olarak çalıştırır: API http://localhost:5001, site http://localhost:5173.
# Yalnızca .NET 10 SDK ve Node.js gerekir. DB_CONNECTION yoksa API yerel bir SQLite dosyası kullanır.
# Gemini API anahtarı bir kez sorulur ve gemini.env dosyasında saklanır (git'e asla eklenmez).

$root = $PSScriptRoot
$frontend = Join-Path $root 'frontend'
$keyFile = Join-Path $root 'gemini.env'

if (-not (Test-Path $keyFile)) {
    Write-Host ''
    Write-Host 'Gemini API anahtarı (https://aistudio.google.com/apikey adresinden alınır).' -ForegroundColor Cyan
    Write-Host 'Anahtar girmeden Enter tuşuna basarsanız yerleşik yerel özetleyici kullanılır.' -ForegroundColor Cyan
    $key = (Read-Host 'GEMINI_API_KEY').Trim()
    if ($key) {
        Set-Content -Path $keyFile -Value "GEMINI_API_KEY=$key" -Encoding ASCII
        Write-Host "gemini.env dosyasına kaydedildi. Anahtarı değiştirmek için bu dosyayı silin." -ForegroundColor Green
    }
}

if (Test-Path $keyFile) {
    $line = Get-Content $keyFile | Where-Object { $_ -match '^\s*GEMINI_API_KEY\s*=' } | Select-Object -First 1
    if ($line) { $env:GEMINI_API_KEY = ($line -split '=', 2)[1].Trim().Trim('"') }
}

if ($env:GEMINI_API_KEY) {
    Write-Host 'Yapay zekâ özetleri: Gemini' -ForegroundColor Green
} else {
    Write-Host 'Yapay zekâ özetleri: yerel (Gemini anahtarı yok)' -ForegroundColor Yellow
}

if (-not (Test-Path (Join-Path $frontend 'node_modules'))) {
    npm --prefix $frontend ci
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

$api = Start-Process dotnet -PassThru -WorkingDirectory (Join-Path $root 'backend\ArticlesApp.API') -ArgumentList 'run', '--launch-profile', 'http'

try {
    npm --prefix $frontend run dev -- --open
}
finally {
    Stop-Process -Id $api.Id -Force -ErrorAction SilentlyContinue
}

# Uygulamayı yerel olarak çalıştırır: API http://localhost:5001, site http://localhost:5173.
# Yalnızca .NET 10 SDK ve Node.js gerekir. DB_CONNECTION yoksa API yerel bir SQLite dosyası kullanır.
# Gemini API anahtarı ve isteğe bağlı Google istemci kimliği bir kez sorulur; gemini.env ve google.env
# dosyalarında saklanır (git'e asla eklenmez).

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

# İsteğe bağlı: Google ile tek tıkla giriş için OAuth istemci kimliği (bkz. GOOGLE_OAUTH_SETUP.md).
# Bir kez sorulur ve google.env dosyasında saklanır; hem API'ye hem arayüze aynı değer verilir.
$googleFile = Join-Path $root 'google.env'
if (-not (Test-Path $googleFile)) {
    Write-Host ''
    Write-Host 'Google ile giriş için OAuth Client ID (...apps.googleusercontent.com). Boş bırakmak için Enter.' -ForegroundColor Cyan
    $gid = (Read-Host 'GOOGLE_CLIENT_ID').Trim()
    Set-Content -Path $googleFile -Value "GOOGLE_CLIENT_ID=$gid" -Encoding ASCII
}
$gline = Get-Content $googleFile | Where-Object { $_ -match '^\s*GOOGLE_CLIENT_ID\s*=' } | Select-Object -First 1
$gid = if ($gline) { ($gline -split '=', 2)[1].Trim().Trim('"') } else { '' }
if ($gid) {
    $env:GOOGLE_CLIENT_ID = $gid
    $env:VITE_GOOGLE_CLIENT_ID = $gid
    Write-Host 'Google ile giriş: açık' -ForegroundColor Green
} else {
    Write-Host 'Google ile giriş: kapalı (google.env dosyasına GOOGLE_CLIENT_ID yazarak açabilirsiniz)' -ForegroundColor Yellow
}

# İsteğe bağlı: local.env içindeki ADMIN_EMAIL ve SMTP_* değerleri (yönetici hesabı ve şifre sıfırlama e-postaları).
$localFile = Join-Path $root 'local.env'
if (Test-Path $localFile) {
    foreach ($entry in Get-Content $localFile) {
        if ($entry -match '^\s*([A-Z_]+)\s*=\s*(.+?)\s*$') {
            Set-Item -Path "Env:$($Matches[1])" -Value $Matches[2].Trim('"')
        }
    }
}
if ($env:SMTP_HOST -and $env:SMTP_PASSWORD) {
    Write-Host 'Şifre sıfırlama e-postaları: açık' -ForegroundColor Green
} else {
    Write-Host 'Şifre sıfırlama e-postaları: kapalı (local.env dosyasına SMTP_* değerlerini yazın)' -ForegroundColor Yellow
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

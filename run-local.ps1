# Runs the app locally: API on http://localhost:5001, site on http://localhost:5173.
# Needs only the .NET 10 SDK and Node.js. Without DB_CONNECTION the API uses a local SQLite file.
# The Gemini API key is asked for once and kept in gemini.env (ignored by git, never committed).

$root = $PSScriptRoot
$frontend = Join-Path $root 'frontend'
$keyFile = Join-Path $root 'gemini.env'

if (-not (Test-Path $keyFile)) {
    Write-Host ''
    Write-Host 'Gemini API key (from https://aistudio.google.com/apikey).' -ForegroundColor Cyan
    Write-Host 'Press Enter without a key to use the built-in local summarizer instead.' -ForegroundColor Cyan
    $key = (Read-Host 'GEMINI_API_KEY').Trim()
    if ($key) {
        Set-Content -Path $keyFile -Value "GEMINI_API_KEY=$key" -Encoding ASCII
        Write-Host "Saved to gemini.env. Delete that file to change the key." -ForegroundColor Green
    }
}

if (Test-Path $keyFile) {
    $line = Get-Content $keyFile | Where-Object { $_ -match '^\s*GEMINI_API_KEY\s*=' } | Select-Object -First 1
    if ($line) { $env:GEMINI_API_KEY = ($line -split '=', 2)[1].Trim().Trim('"') }
}

if ($env:GEMINI_API_KEY) {
    Write-Host 'AI summaries: Gemini' -ForegroundColor Green
} else {
    Write-Host 'AI summaries: local (no Gemini key)' -ForegroundColor Yellow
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

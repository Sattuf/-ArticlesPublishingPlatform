# Runs the app locally: API on http://localhost:5001, site on http://localhost:5173.
# Needs only the .NET 10 SDK and Node.js. Without DB_CONNECTION the API uses a local SQLite file.

$root = $PSScriptRoot
$frontend = Join-Path $root 'frontend'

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

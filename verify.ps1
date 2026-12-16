# Run in a new Compose project. Never reuse the developer's data volume.
$ErrorActionPreference = 'Stop'
$project = 'connect-test-' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$previousApiPort = $env:API_PORT
$previousWebPort = $env:WEB_PORT
function Invoke-ConnectCompose {
    & docker compose -f "$PSScriptRoot/compose.yaml" -p $project @args
    if ($LASTEXITCODE -ne 0) { throw "Compose failed ($LASTEXITCODE): $args" }
}
Push-Location $PSScriptRoot
try {
    $env:API_PORT = '0'
    $env:WEB_PORT = '0'
    Invoke-ConnectCompose up -d --wait --build
    Invoke-ConnectCompose exec -T api python -m pytest -p no:cacheprovider -q
    Invoke-ConnectCompose run --rm --build --no-deps checks
} catch {
    & docker compose -f "$PSScriptRoot/compose.yaml" -p $project logs --tail 25 api migrate web
    throw
} finally {
    $env:API_PORT = $previousApiPort
    $env:WEB_PORT = $previousWebPort
    try {
        Invoke-ConnectCompose --profile test down --volumes --rmi local
    } finally {
        Pop-Location
    }
}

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
    Invoke-ConnectCompose exec -T -e ENVIRONMENT=testing api python -m pytest -p no:cacheprovider -q
    Invoke-ConnectCompose run --rm --build --no-deps checks
    # Verify both authorized and refused guest access in the isolated database.
    $audit = @'
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM access_audit WHERE object_type = 'guest.get_screening_answers.denied')
       OR NOT EXISTS (SELECT 1 FROM access_audit WHERE object_type = 'guest.get_screening_answers.allowed')
       OR NOT EXISTS (SELECT 1 FROM access_audit WHERE object_type = 'guest.download_screening_report.allowed')
       OR EXISTS (SELECT 1 FROM access_audit a JOIN screening_sessions s ON a.patient_id=s.id
                  WHERE a.object_id IS DISTINCT FROM s.id::text OR a.actor_user_id IS NOT NULL)
    THEN RAISE EXCEPTION 'Guest audit verification failed';
    END IF;
END $$;
'@
    Invoke-ConnectCompose exec -T db psql -U postgres -d detection -v ON_ERROR_STOP=1 -c $audit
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

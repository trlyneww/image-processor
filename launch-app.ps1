# Leni's Nursery — Post Studio Launcher
$ErrorActionPreference = 'Stop'

$AppDir = $PSScriptRoot
$Port = 3000
$Url = "http://localhost:$Port"

function Test-ServerReady {
    try {
        $resp = Invoke-WebRequest -Uri "$Url/api/status" -UseBasicParsing -TimeoutSec 2
        return ($resp.StatusCode -eq 200)
    } catch {
        return $false
    }
}

if (-not (Test-ServerReady)) {
    # Start Node server hidden in the background from the app directory
    Start-Process -FilePath "node" `
        -ArgumentList "server.js" `
        -WorkingDirectory $AppDir `
        -WindowStyle Hidden

    # Wait up to 10 seconds for the server to become ready
    for ($i = 0; $i -lt 20; $i++) {
        Start-Sleep -Milliseconds 500
        if (Test-ServerReady) {
            break
        }
    }
}

# Open the web app in the default browser
Start-Process $Url

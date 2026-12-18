$ErrorActionPreference = "Stop"

$project = Split-Path -Parent $PSScriptRoot
$url = "http://127.0.0.1:3000"

function Test-WebReady {
    try {
        $response = Invoke-WebRequest `
            -Uri "$url/api/dashboard" `
            -UseBasicParsing `
            -TimeoutSec 2

        return $response.StatusCode -eq 200
    }
    catch {
        return $false
    }
}

# Jangan menjalankan server baru jika aplikasi sudah tersedia.
if (-not (Test-WebReady)) {
    $logFolder = Join-Path $project "logs"
    New-Item -ItemType Directory -Path $logFolder -Force | Out-Null

    Start-Process `
        -FilePath $env:ComSpec `
        -ArgumentList "/d /c npm run start" `
        -WorkingDirectory $project `
        -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logFolder "desktop-start.log") `
        -RedirectStandardError (Join-Path $logFolder "desktop-start-error.log")

    $ready = $false

    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        if (Test-WebReady) {
            $ready = $true
            break
        }

        Start-Sleep -Seconds 1
    }

    if (-not $ready) {
        Start-Process notepad.exe `
            -ArgumentList "`"$(Join-Path $logFolder 'desktop-start-error.log')`""
        exit 1
    }
}

Start-Process $url

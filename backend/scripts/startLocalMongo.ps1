$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $false
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue

$backendPath = Split-Path -Parent $PSScriptRoot
$dataPath = Join-Path $backendPath ".local-mongo"
$dbPath = Join-Path $dataPath "data"
$logPath = Join-Path $dataPath "mongod.log"
$mongoPath = (Get-Command mongod -ErrorAction Stop).Source
$shellPath = (Get-Command mongosh -ErrorAction Stop).Source

New-Item -ItemType Directory -Force -Path $dbPath | Out-Null
$listener = Get-NetTCPConnection -LocalPort 27018 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1

if (-not $listener) {
    Start-Process -FilePath $mongoPath -ArgumentList @("--dbpath", $dbPath, "--port", "27018", "--replSet", "rs0", "--bind_ip", "127.0.0.1", "--logpath", $logPath) -WindowStyle Hidden
}

$uri = "mongodb://127.0.0.1:27018/admin?directConnection=true"
$ready = $false

for ($attempt = 0; $attempt -lt 30; $attempt++) {
    $response = & $shellPath $uri --quiet --eval "db.adminCommand({ hello: 1 }).ok" 2>$null
    if ($response -contains "1") {
        $ready = $true
        break
    }
    Start-Sleep -Seconds 1
}

if (-not $ready) {
    throw "MongoDB did not become ready on port 27018. Check $logPath."
}

$setName = & $shellPath $uri --quiet --eval "db.adminCommand({ hello: 1 }).setName" 2>$null

if (-not $setName) {
    & $shellPath $uri --quiet --eval "rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: '127.0.0.1:27018' }] })" 2>$null | Out-Null
}

for ($attempt = 0; $attempt -lt 30; $attempt++) {
    $setName = & $shellPath $uri --quiet --eval "db.adminCommand({ hello: 1 }).setName" 2>$null
    if ($setName -contains "rs0") {
        Write-Output "Local MongoDB replica set rs0 is available on port 27018."
        exit 0
    }
    Start-Sleep -Seconds 1
}

throw "MongoDB did not initialize replica set rs0. Check $logPath."

param([Parameter(Mandatory=$true)][string]$Zip, [Parameter(Mandatory=$true)][string]$Version)
$ErrorActionPreference = 'Stop'
# Disposable Windows CI runner only; never run against an existing user profile.
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') { throw 'CI-only integration test' }
$local = [Environment]::GetFolderPath('LocalApplicationData')
$data = Join-Path $local 'QuestRotation\Data'
if (Test-Path $data) { throw 'Refusing to use existing QuestRotation profile' }
$test = Join-Path $env:RUNNER_TEMP ("qr-handover-" + [guid]::NewGuid().ToString('N'))
$target = Join-Path $test 'old'
$job = Join-Path $local ('QuestRotation\UpdateWork\' + [guid]::NewGuid().ToString('N'))
$workerDir = Join-Path $job 'worker'
$old = $null; $worker = $null; $blocker = $null
New-Item -ItemType Directory -Force $test,$target,$workerDir | Out-Null
try {
    $oldZip = Join-Path $test 'beta11.zip'
    Invoke-WebRequest -Uri 'https://github.com/mkito89/quest-rotation/releases/download/v2.4.0-beta.11/QuestRotation-Windows-2.4.0-beta.11.zip' -OutFile $oldZip -TimeoutSec 60
    if ((Get-FileHash $oldZip -Algorithm SHA256).Hash.ToLowerInvariant() -ne '0bcf112056d35f2c0df93002a9b901b7d87ad78690a38ce148ec5e95647084a5') { throw 'Unexpected beta.11 package hash' }
    Expand-Archive $oldZip -DestinationPath $target
    Copy-Item "$target/*" -Destination $workerDir -Recurse
    Copy-Item $Zip (Join-Path $job 'package.zip')
    $hash = (Get-FileHash $Zip -Algorithm SHA256).Hash.ToLowerInvariant()
    @("v$Version",$hash,$target) | Set-Content (Join-Path $job 'job.txt') -Encoding utf8
    $exe = Join-Path $target 'QuestRotation.exe'
    $old = Start-Process $exe -WorkingDirectory $target -PassThru
    $instance = Join-Path $data 'instance.txt'
    $state = Join-Path $data 'state.json'
    $deadline = (Get-Date).AddSeconds(40)
    while ((Get-Date) -lt $deadline) {
        if ($old.HasExited) { throw 'Beta.11 exited before startup' }
        $old.Refresh()
        if ((Test-Path $instance) -and (Test-Path $state) -and $old.MainWindowHandle -ne 0) { break }
        Start-Sleep -Milliseconds 250
    }
    if (!(Test-Path $state) -or !(Test-Path $instance)) { throw 'Beta.11 did not load its local state' }
    # Force real loopback requests before normal shutdown to reproduce TCP TIME_WAIT.
    $cookie = 'Cookie: qr_session=' + (Get-Content $instance -Raw).Trim()
    1..5 | ForEach-Object {
        & curl.exe -fsS --max-time 3 --noproxy '*' -H $cookie 'http://127.0.0.1:49165/api/state' | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Beta.11 local API unavailable' }
    }
    $old.Refresh()
    if (!$old.CloseMainWindow() -or !$old.WaitForExit(20000)) { throw 'Beta.11 did not close normally' }
    $previous = Get-Content $state -Raw | ConvertFrom-Json
    if (!$previous.data) { throw 'Missing prior state' }
    # Model Marco's case: a different process listens on the old port while closed
    # IPv4 connections remain in TIME_WAIT. Use IPv6-only as a fallback fixture if
    # Windows has not released IPv4 yet; do not steal the original socket.
    $blocker = [System.Net.Sockets.Socket]::new([System.Net.Sockets.AddressFamily]::InterNetwork,[System.Net.Sockets.SocketType]::Stream,[System.Net.Sockets.ProtocolType]::Tcp)
    $blocker.ExclusiveAddressUse = $true
    try {
        $blocker.Bind([System.Net.IPEndPoint]::new([System.Net.IPAddress]::Loopback,49165))
        $blocker.Listen(4)
    } catch [System.Net.Sockets.SocketException] {
        $blocker.Dispose()
        $blocker = [System.Net.Sockets.Socket]::new([System.Net.Sockets.AddressFamily]::InterNetworkV6,[System.Net.Sockets.SocketType]::Stream,[System.Net.Sockets.ProtocolType]::Tcp)
        $blocker.DualMode = $false
        $blocker.ExclusiveAddressUse = $true
        $blocker.Bind([System.Net.IPEndPoint]::new([System.Net.IPAddress]::IPv6Loopback,49165))
        $blocker.Listen(4)
    }
    $listener = Get-NetTCPConnection -LocalPort 49165 -State Listen -ErrorAction Stop | Where-Object OwningProcess -eq $PID
    if (!$listener) { throw 'Unrelated live listener fixture missing' }
    Write-Host "Foreign listener on old port: $($listener.LocalAddress), PID $PID"

    # Use the actual released beta.11 helper, not a mock. Its parent already closed.
    $worker = Start-Process (Join-Path $workerDir 'QuestRotation.exe') -WorkingDirectory $workerDir -ArgumentList @('--apply-portable-update',(Split-Path $job -Leaf),$old.Id) -PassThru
    if (!$worker.WaitForExit(80000)) { throw 'Beta.11 updater did not finish in time' }
    if ($worker.ExitCode -ne 0) { throw "Beta.11 updater exited with code $($worker.ExitCode)" }
    if (!(Test-Path (Join-Path $job 'success.txt')) -or !(Test-Path (Join-Path $job 'ready.txt'))) { throw 'Missing update confirmation' }
    if ((Get-Content (Join-Path $job 'ready.txt') -Raw).Trim() -ne $Version) { throw 'Incorrect ready version' }
    if ((Get-Item $exe).VersionInfo.ProductVersion -ne $Version) { throw 'Wrong installed version' }
    $newPort = [int](Get-Content ($instance + '.port') -Raw).Trim()
    if ($newPort -eq 49165 -or $newPort -le 0) { throw 'Expected alternate port during update' }
    if (!(Get-NetTCPConnection -LocalPort 49165 -State Listen -ErrorAction Stop | Where-Object OwningProcess -eq $PID)) { throw 'Foreign listener no longer active' }
    $newCookie = 'Cookie: qr_session=' + (Get-Content $instance -Raw).Trim()
    $loaded = & curl.exe -fsS --max-time 3 --noproxy '*' -H $newCookie "http://127.0.0.1:$newPort/api/state"
    if ($LASTEXITCODE -ne 0) { throw 'Updated local API unavailable' }
    $updated = $loaded | ConvertFrom-Json
    if ($updated.savedAt -lt $previous.savedAt) { throw 'State reverted' }
    # Ensure only the owning instance serves the profile.
    $duplicate = Start-Process $exe -WorkingDirectory $target -PassThru
    if (!$duplicate.WaitForExit(8000)) { Stop-Process -Id $duplicate.Id -Force; throw 'Second instance did not exit' }
    Write-Host "Actual beta.11 update worker successfully installed $Version and WebView2 confirmed readiness on alternate port $newPort."
} finally {
    if ($blocker) { $blocker.Dispose() }
    if ($worker -and !$worker.HasExited) { Stop-Process -Id $worker.Id -Force -ErrorAction SilentlyContinue }
    # Only terminate this test's executables on a disposable runner.
    Get-Process QuestRotation -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq (Join-Path $target 'QuestRotation.exe') -or $_.Path -eq (Join-Path $workerDir 'QuestRotation.exe') } | Stop-Process -Force -ErrorAction SilentlyContinue
    if (Test-Path (Join-Path $job 'startup-error.txt')) { Get-Content (Join-Path $job 'startup-error.txt') }
}

param([Parameter(Mandatory=$true)][string]$Baseline)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '../..')
$sdk = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin" -Directory | Sort-Object Name -Descending | Where-Object { Test-Path (Join-Path $_.FullName 'x64\makeappx.exe') } | Select-Object -First 1
if (-not $sdk) { throw 'Windows SDK MakeAppx missing' }
$makeappx = Join-Path $sdk.FullName 'x64\makeappx.exe'
$signtool = Join-Path $sdk.FullName 'x64\signtool.exe'
$root = Join-Path $env:RUNNER_TEMP 'QuestRotation-StoreBuild'
$stage = Join-Path $root 'stage'
$out = Join-Path $root 'build'
New-Item -ItemType Directory -Force $stage,$out | Out-Null
dotnet build V2/QuestRotation.csproj -c Release -p:Platform=x64 -p:PlatformTarget=x64 -p:StoreBuild=true -r win-x64 -o $out --nologo
if ($LASTEXITCODE -ne 0) { throw 'Store build failed' }
Copy-Item "$out/*" $stage -Recurse
Get-ChildItem $stage -Filter *.pdb -Recurse | Remove-Item
Copy-Item V2/Store/AppxManifest.xml $stage
foreach ($name in @('webview2-1.0.4402.50-LICENSE.txt','webview2-1.0.4402.50-NOTICE.txt')) {
  $packaged = Join-Path (Join-Path $stage 'licenses') $name
  if (!(Test-Path $packaged) -or (Get-FileHash $packaged).Hash -ne (Get-FileHash (Join-Path 'V2/licenses' $name)).Hash) { throw "Missing or modified SDK notice $name" }
}

Add-Type -AssemblyName System.Drawing
function New-StoreAssets([string]$icon,[string]$target) {
$assets = Join-Path $target 'Assets'
New-Item -ItemType Directory -Force $assets | Out-Null
$source = [System.Drawing.Image]::FromFile($icon)
try {
  foreach ($size in @(44,50,150)) {
    $filename = if ($size -eq 50) { 'StoreLogo.png' } else { "Square${size}x${size}Logo.png" }
    $image = New-Object System.Drawing.Bitmap($size,$size)
    $graphics = [System.Drawing.Graphics]::FromImage($image)
    try {
      $graphics.Clear([System.Drawing.Color]::Transparent)
      $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $graphics.DrawImage($source,0,0,$size,$size)
      $image.Save((Join-Path $assets $filename),[System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $graphics.Dispose(); $image.Dispose() }
  }
} finally { $source.Dispose() }
}
New-StoreAssets (Resolve-Path V2/web/icon.png).Path $stage
[xml]$manifest = Get-Content V2/Store/AppxManifest.xml -Raw
$version = $manifest.Package.Identity.Version
$expected = (Get-Content V2/VERSION -Raw).Trim()
if ($expected -notmatch '^2\.4\.0-beta\.(\d+)$' -or $version -ne "2.4.$($Matches[1]).0" -or [version]$version -le [version]'2.4.24.0') { throw 'Unexpected Store update version' }
if ($manifest.Package.Identity.Name -ne 'QuestRotation.QuestRotation' -or $manifest.Package.Identity.Publisher -ne 'CN=BA9C55EA-4D50-4719-90F6-8EF06E6F39FF') { throw 'Unexpected Store identity' }
if ((Get-Item (Join-Path $stage 'QuestRotation.exe')).VersionInfo.ProductVersion -ne $expected) { throw 'Wrong application version' }
$versionCheck = Start-Process -FilePath (Join-Path $stage 'QuestRotation.exe') -ArgumentList @('--self-test-version',$expected) -Wait -PassThru
if ($versionCheck.ExitCode -ne 0) { throw "Native resource and version self-test failed: $($versionCheck.ExitCode)" }
$upload = Join-Path (Get-Location) "QuestRotation-Store-$version-x64.msix"
& $makeappx pack /d $stage /p $upload /o
if ($LASTEXITCODE -ne 0) { throw 'MakeAppx failed' }
# Build the exact submitted source (not a synthetic lower-version copy of the new binary).
$baseStage = Join-Path $root 'baseline'
New-Item -ItemType Directory -Force $baseStage | Out-Null
dotnet build (Join-Path $Baseline 'V2/QuestRotation.csproj') -c Release -p:Platform=x64 -p:PlatformTarget=x64 -p:StoreBuild=true -r win-x64 -o $baseStage --nologo
if ($LASTEXITCODE -ne 0) { throw 'Original Store build failed' }
Get-ChildItem $baseStage -Filter *.pdb -Recurse | Remove-Item
Copy-Item (Join-Path $Baseline 'V2/Store/AppxManifest.xml') $baseStage
[xml]$baseManifest = Get-Content (Join-Path $baseStage 'AppxManifest.xml') -Raw
if ($baseManifest.Package.Identity.Version -ne '2.4.24.0' -or $baseManifest.Package.Identity.Name -ne $manifest.Package.Identity.Name -or $baseManifest.Package.Identity.Publisher -ne $manifest.Package.Identity.Publisher) { throw 'Baseline identity mismatch' }
if ((Get-Item (Join-Path $baseStage 'QuestRotation.exe')).VersionInfo.ProductVersion -ne '2.4.0-beta.24') { throw 'Wrong baseline binary' }
New-StoreAssets (Join-Path $Baseline 'V2/web/icon.png') $baseStage
$baselinePackage = Join-Path $root 'baseline-test.msix'
& $makeappx pack /d $baseStage /p $baselinePackage /o
if ($LASTEXITCODE -ne 0) { throw 'Baseline MakeAppx failed' }
# Only the unsigned, correctly identified Store package is delivered.
$test = Join-Path $root 'local-test.msix'
Copy-Item $upload $test
$cert = New-SelfSignedCertificate -Type Custom -Subject $manifest.Package.Identity.Publisher -KeyUsage DigitalSignature -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3','2.5.29.19={text}') -CertStoreLocation Cert:\CurrentUser\My
$public = Join-Path $root 'local-test.cer'
Export-Certificate -Cert $cert -FilePath $public | Out-Null
Import-Certificate -FilePath $public -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null
function Install-TestPackage($path, [bool]$Upgrade = $false) {
  & $signtool sign /fd SHA256 /sha1 $cert.Thumbprint /s My $path
  if ($LASTEXITCODE -ne 0) { throw 'Temporary test signature failed' }
  if ($Upgrade) {
    # Hosted CI only: the app has closed and its state was saved. Windows may retain
    # package-associated WebView2 processes briefly. Only target this test package.
    Start-Sleep -Seconds 4
    try { Add-AppxPackage -Path $path }
    catch {
      if ($_ -notmatch '0x80073D02') { throw }
      Write-Host 'Package still in use after graceful close; retry targeted CI deployment.'
      Add-AppxPackage -Path $path -ForceTargetApplicationShutdown
    }
  } else { Add-AppxPackage -Path $path }
}
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class StoreActivation {
    [ComImport, Guid("2e941141-7f97-4756-ba1d-9decde894a3d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IApplicationActivationManager {
        [PreserveSig] int ActivateApplication([MarshalAs(UnmanagedType.LPWStr)] string appUserModelId,
           [MarshalAs(UnmanagedType.LPWStr)] string arguments, uint options, out uint processId);
    }
    public static uint Launch(string id) {
        var t = Type.GetTypeFromCLSID(new Guid("45BA127D-10A8-46EA-8AB7-56EA9078943C"));
        var m = (IApplicationActivationManager)Activator.CreateInstance(t);
        uint pid;
        Marshal.ThrowExceptionForHR(m.ActivateApplication(id, "", 0, out pid));
        return pid;
    }
}
'@
function Test-InstalledApp($package, [bool]$CheckUpdate = $false) {
  $data = Join-Path $env:LOCALAPPDATA ("Packages\" + $package.PackageFamilyName + "\LocalState\QuestRotation\Data")
  $state = Join-Path $data 'state.json'
  $before = if (Test-Path $state) { (Get-Item $state).LastWriteTimeUtc } else { [datetime]::MinValue }
  $processId = [StoreActivation]::Launch($package.PackageFamilyName + '!App')
  $process = Get-Process -Id $processId
  $deadline = (Get-Date).AddSeconds(60)
  do {
    Start-Sleep -Milliseconds 500
    $process.Refresh()
    if ($process.HasExited) { throw 'Installed QuestRotation exited early' }
    if ($process.MainWindowTitle -eq 'QuestRotation' -and (Test-Path $state) -and (Get-Item $state).LastWriteTimeUtc -gt $before) { break }
  } while ((Get-Date) -lt $deadline)
  if (-not (Test-Path $state) -or (Get-Item $state).LastWriteTimeUtc -le $before) { throw 'Installed WebView2 UI never persisted current state' }
  $json = Get-Content $state -Raw | ConvertFrom-Json
  if (-not $json.savedAt -or $null -eq $json.data) { throw 'Invalid stored state' }
  if ($CheckUpdate) {
    $port = [int](Get-Content (Join-Path $data 'instance.txt.port') -Raw).Trim()
    $token = (Get-Content (Join-Path $data 'instance.txt') -Raw).Trim()
    $baseUrl = "http://127.0.0.1:$port"
    $uri = [uri]$baseUrl
    $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
    $session.Cookies.Add($uri, [System.Net.Cookie]::new('qr_session',$token,'/'))
    $status = Invoke-RestMethod -Uri "$baseUrl/api/update" -Method Post -WebSession $session -TimeoutSec 10
    if (-not $status.store -or $status.available -or $status.current -ne $expected) { throw 'Store update routing or app version incorrect' }
    foreach ($endpoint in @('prepare','apply')) {
      $blocked = Invoke-WebRequest -Uri "$baseUrl/api/update/$endpoint" -Method Post -WebSession $session -SkipHttpErrorCheck -TimeoutSec 10
      if ($blocked.StatusCode -ne 403) { throw "Portable updater endpoint $endpoint not blocked" }
    }
    $indexPage = Invoke-WebRequest -Uri "$baseUrl/" -WebSession $session -TimeoutSec 10
    if ($indexPage.Content -notmatch 'data-update-channel="store"' -or $indexPage.Content -notmatch 'mastery-data.js' -or $indexPage.Content -notmatch 'mastery.js') { throw 'Store channel or Mastery resources missing from native HTML' }
    foreach ($asset in @('mastery-data.js','mastery.js','app.js')) {
      $resource = Invoke-WebRequest -Uri "$baseUrl/$asset" -WebSession $session -TimeoutSec 10
      if ($resource.StatusCode -ne 200 -or $resource.Content.Length -lt 100) { throw "Missing native resource $asset" }
    }
    if ($indexPage.Content -notmatch 'src="brand-mark.png"') { throw 'Canonical brand mark missing from native HTML' }
    $brandFile = Join-Path $root 'native-brand-mark.png'
    Invoke-WebRequest -Uri "$baseUrl/brand-mark.png" -WebSession $session -TimeoutSec 10 -OutFile $brandFile
    if ((Get-FileHash $brandFile).Hash -ne (Get-FileHash V2/web/brand-mark.png).Hash) { throw 'Native host served incorrect brand mark' }
    # The explicit Store click is covered by Chromium mock tests. Do not launch an external Store app from unattended CI.
    Write-Host 'Store update API owns updates; portable endpoints rejected; Mastery resources served by native host.'
  }
  if (-not $process.CloseMainWindow()) { throw 'Cannot close installed QuestRotation' }
  if (-not $process.WaitForExit(20000)) { Stop-Process -Id $processId -Force; throw 'Installed app shutdown timed out' }
  if (Test-Path (Join-Path $data 'instance.txt')) { throw 'Server shutdown marker still present' }
  Write-Host "Installed MSIX UI started, persisted state and shut down."
  return $data
}
try {
  Install-TestPackage $baselinePackage
  $pkg = Get-AppxPackage -Name $manifest.Package.Identity.Name
  if (-not $pkg -or $pkg.PackageFamilyName -ne 'QuestRotation.QuestRotation_6zez2d36c2fvm' -or $pkg.Version -ne '2.4.24.0') { throw 'Unexpected original Store package identity' }
  $data = Test-InstalledApp $pkg
  $marker = Join-Path $data 'update-test-marker.txt'
  Set-Content $marker 'persist'
  $statePath = Join-Path $data 'state.json'
  node V2/tests/store-review-fixture.cjs seed $Baseline $statePath
  if ($LASTEXITCODE -ne 0) { throw 'Baseline Store save fixture failed' }
  # The existing Store app has been closed. Upgrade in place, with the same test certificate.
  Install-TestPackage $test $true
  $pkg = Get-AppxPackage -Name $manifest.Package.Identity.Name
  if ($pkg.PackageFamilyName -ne 'QuestRotation.QuestRotation_6zez2d36c2fvm' -or $pkg.Version -ne $version) { throw 'Real Store upgrade did not install the new version' }
  if (-not (Test-Path $marker) -or (Get-Content $marker -Raw).Trim() -ne 'persist') { throw 'Package update lost local data' }
  $null = Test-InstalledApp $pkg $true
  node V2/tests/store-review-fixture.cjs verify $Baseline $statePath
  if ($LASTEXITCODE -ne 0) { throw 'Existing Store progress was not preserved after upgrade' }
  Write-Host "Verified real 2.4.24.0 to $version in-place upgrade and existing library/profile retention."
  Remove-AppxPackage -Package $pkg.PackageFullName
  if (Get-AppxPackage -Name $manifest.Package.Identity.Name) { throw 'Uninstall failed' }
  Write-Host 'Store package install, UI startup, graceful shutdown, update data retention and uninstall passed.'
} finally {
  Get-AppxPackage -Name $manifest.Package.Identity.Name | Remove-AppxPackage -ErrorAction SilentlyContinue
  Remove-Item "Cert:\LocalMachine\TrustedPeople\$($cert.Thumbprint)" -ErrorAction SilentlyContinue
  Remove-Item "Cert:\CurrentUser\My\$($cert.Thumbprint)" -ErrorAction SilentlyContinue
}
$hash = (Get-FileHash $upload -Algorithm SHA256).Hash.ToLowerInvariant()
"$hash  $([IO.Path]::GetFileName($upload))" | Set-Content "$upload.sha256" -Encoding ascii

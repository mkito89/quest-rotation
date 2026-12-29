param(
  [Parameter(Mandatory=$true)][string]$Readme,
  [Parameter(Mandatory=$true)][string]$NoticeDirectory,
  [switch]$VerifyOnly
)
$ErrorActionPreference = 'Stop'
$utf8 = [Text.UTF8Encoding]::new($false,$true)
$names = @('webview2-1.0.4402.50-LICENSE.txt','webview2-1.0.4402.50-NOTICE.txt')
$marker = '## Microsoft WebView2 SDK 1.0.4402.50 - original redistribution notices'
$path = (Resolve-Path $Readme).Path
if (!$VerifyOnly) {
  if ([IO.File]::ReadAllText($path,$utf8).Contains($marker)) { throw 'SDK notices already appended' }
  $output = [IO.File]::Open($path,[IO.FileMode]::Append,[IO.FileAccess]::Write,[IO.FileShare]::None)
  try {
    $heading = $utf8.GetBytes("`r`n`r`n$marker`r`n")
    $output.Write($heading,0,$heading.Length)
    foreach ($name in $names) {
      $header = $utf8.GetBytes("`r`n### $name`r`n`r`n" + '~~~text' + "`r`n")
      $bytes = [IO.File]::ReadAllBytes((Resolve-Path (Join-Path $NoticeDirectory $name)).Path)
      $footer = $utf8.GetBytes("`r`n~~~`r`n")
      $output.Write($header,0,$header.Length)
      $output.Write($bytes,0,$bytes.Length)
      $output.Write($footer,0,$footer.Length)
    }
  } finally { $output.Dispose() }
}
$content = $utf8.GetString([IO.File]::ReadAllBytes($path))
if (!$content.Contains($marker)) { throw 'SDK redistribution notice heading missing' }
foreach ($name in $names) {
  $originalBytes = [IO.File]::ReadAllBytes((Resolve-Path (Join-Path $NoticeDirectory $name)).Path)
  $original = $utf8.GetString($originalBytes)
  $expected = "### $name`r`n`r`n"+'~~~text'+"`r`n"+$original+"`r`n~~~"
  if ($content.IndexOf($expected,[StringComparison]::Ordinal) -lt 0) { throw "Missing or modified SDK notice: $name" }
}
Write-Host 'PASS: complete original WebView2 license and notice texts, verbatim in portable README.'

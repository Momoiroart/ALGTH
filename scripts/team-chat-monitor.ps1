param(
  [ValidateSet('Start','Status','Stop','Pause','Resume','Retry')][string]$Action = 'Status',
  [string]$Root = 'D:\prototype1',
  [string]$Thread
)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath $Root).Path
$monitorScript = Join-Path $PSScriptRoot 'team-chat-monitor.mjs'
$nodePath = (Get-Command node -ErrorAction Stop).Source
$runtimeDir = Join-Path $projectRoot 'tmp\team-chat-monitor'
if ($Action -ne 'Start') {
  & $nodePath $monitorScript $Action.ToLowerInvariant() --root $projectRoot
  exit $LASTEXITCODE
}
if ($Thread -notmatch '^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$') { throw 'Start requires the GPT chat UUID in -Thread.' }
$codexCommand = (Get-Command codex -ErrorAction Stop).Source
$codexLauncher = Join-Path (Split-Path $codexCommand -Parent) 'node_modules\@openai\codex\bin\codex.js'
if (-not (Test-Path -LiteralPath $codexLauncher -PathType Leaf)) { throw 'Installed npm Codex launcher not found. No installation or permission changes were made.' }
foreach ($argPath in @($monitorScript, $projectRoot, $codexLauncher)) {
  if ($argPath.Contains('"')) { throw 'Paths containing quotes are unsupported.' }
}
$status = (& $nodePath $monitorScript status --root $projectRoot | Out-String | ConvertFrom-Json)
if ($LASTEXITCODE -ne 0) { throw 'Could not read monitor state.' }
if ($status.running) { Write-Output "Already running (PID $($status.pid)); no second watcher started."; exit 0 }
if ($status.pidAlive) { throw $status.lockWarning }
$arguments = @(('"' + $monitorScript + '"'), 'watch', '--root', ('"' + $projectRoot + '"'), '--thread', $Thread,
  '--codex-cli', ('"' + $codexLauncher + '"'))
$process = Start-Process -FilePath $nodePath -ArgumentList $arguments -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru `
  -RedirectStandardOutput (Join-Path $runtimeDir 'stdout.log') -RedirectStandardError (Join-Path $runtimeDir 'stderr.log')
Start-Sleep -Seconds 2
if ($process.HasExited) { throw "Monitor exited. Inspect $runtimeDir\stderr.log" }
Write-Output "Started monitor PID $($process.Id). Check Status for its checkpoint. Stop with this script -Action Stop."

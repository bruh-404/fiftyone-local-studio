$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

foreach ($name in @("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy")) {
    $val = [Environment]::GetEnvironmentVariable($name, "Process")
    if ([string]::IsNullOrWhiteSpace($val)) {
        $uval = [Environment]::GetEnvironmentVariable($name, "User")
        if (-not [string]::IsNullOrWhiteSpace($uval)) {
            Set-Item -Path "Env:$name" -Value $uval
        }
    }
}

$curNp = $env:NO_PROXY
if ([string]::IsNullOrWhiteSpace($curNp)) {
    $curNp = [Environment]::GetEnvironmentVariable("NO_PROXY", "User")
}
$parts = @()
if (-not [string]::IsNullOrWhiteSpace($curNp)) {
    $parts = $curNp -split "," | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne "" }
}
foreach ($h in @("localhost", "127.0.0.1", "::1")) {
    if (-not ($parts -contains $h)) { $parts += $h }
}
$merged = ($parts -join ",")
$env:NO_PROXY = $merged
$env:no_proxy = $merged

$venvPy = Join-Path $RepoRoot ".venv\Scripts\python.exe"
$pyExe = if (Test-Path $venvPy) { $venvPy } else { "python" }

$rawArgs = @($args)
if ($rawArgs.Count -gt 0 -and $rawArgs[0] -in @("-h", "--help", "-Help", "/?")) {
    Write-Host "FiftyOne Local Studio Launcher (fiftyone)"
    Write-Host "Usage:"
    Write-Host "  fiftyone                  Launch on default port 5151"
    Write-Host "  fiftyone 5152             Launch on custom port 5152"
    Write-Host "  fiftyone --port 5152      Launch on custom port 5152"
    Write-Host "  fiftyone <cli-args...>    Forward arguments to fiftyone CLI"
    exit 0
}

$Port = 5151
$forwardCli = $false

if ($rawArgs.Count -eq 1 -and $rawArgs[0] -match "^\d+$") {
    $Port = [int]$rawArgs[0]
} elseif ($rawArgs.Count -eq 2 -and $rawArgs[0] -in @("--port", "-Port", "-p") -and $rawArgs[1] -match "^\d+$") {
    $Port = [int]$rawArgs[1]
} elseif ($rawArgs.Count -gt 0) {
    $forwardCli = $true
}

$cliBootstrap = "import sys; from fiftyone.server.safe_shutdown import run_cli_with_safe_shutdown; sys.exit(run_cli_with_safe_shutdown())"

if ($forwardCli) {
    $execArgs = @($rawArgs)
    $isAppLaunch = ($execArgs.Count -ge 2 -and $execArgs[0] -eq "app" -and $execArgs[1] -eq "launch")
    $hasWaitOrHelp = $false
    foreach ($a in $execArgs) {
        if ($a -in @("-w", "--wait", "-h", "--help") -or $a -like "--wait=*") {
            $hasWaitOrHelp = $true
            break
        }
    }
    if ($isAppLaunch -and -not $hasWaitOrHelp) {
        $execArgs += @("--wait", "-1")
    }
    & $pyExe -c $cliBootstrap @execArgs
    exit $LASTEXITCODE
}

Write-Host "Starting FiftyOne Local Studio on http://localhost:$Port ..." -ForegroundColor Cyan
& $pyExe -c $cliBootstrap app launch --port $Port --wait -1
exit $LASTEXITCODE

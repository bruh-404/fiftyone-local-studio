param(
    [int]$Port = 5151
)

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

Write-Host "Starting FiftyOne Local Studio on http://localhost:$Port ..." -ForegroundColor Cyan
& $pyExe -m fiftyone.core.cli app launch --port $Port --wait -1

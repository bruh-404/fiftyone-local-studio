param(
    [switch]$Global,
    [int]$Port = 5151,
    [switch]$SkipLaunch
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $RepoRoot

function Ensure-NoProxy {
    $required = @("localhost", "127.0.0.1", "::1")
    $current = $env:NO_PROXY
    if ([string]::IsNullOrWhiteSpace($current)) {
        $current = [Environment]::GetEnvironmentVariable("NO_PROXY", "User")
    }
    $parts = @()
    if (-not [string]::IsNullOrWhiteSpace($current)) {
        $parts = $current -split "," | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne "" }
    }
    $changed = $false
    foreach ($hostEntry in $required) {
        if (-not ($parts -contains $hostEntry)) {
            $parts += $hostEntry
            $changed = $true
        }
    }
    $merged = ($parts -join ",")
    $env:NO_PROXY = $merged
    $env:no_proxy = $merged
    if ($changed) {
        try {
            [Environment]::SetEnvironmentVariable("NO_PROXY", $merged, "User")
            Write-Host "[PROXY] Added localhost,127.0.0.1,::1 to User NO_PROXY." -ForegroundColor Cyan
        } catch {
            Write-Host "[WARN] Could not persist User NO_PROXY; set for current session only." -ForegroundColor Yellow
        }
    }
}

function Sync-UserProxyEnv {
    foreach ($name in @("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy")) {
        $val = [Environment]::GetEnvironmentVariable($name, "Process")
        if ([string]::IsNullOrWhiteSpace($val)) {
            $uval = [Environment]::GetEnvironmentVariable($name, "User")
            if (-not [string]::IsNullOrWhiteSpace($uval)) {
                Set-Item -Path "Env:$name" -Value $uval
            }
        }
    }
    try {
        $reg = Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" -ErrorAction SilentlyContinue
        if ($reg -and $reg.ProxyEnable -eq 1 -and -not [string]::IsNullOrWhiteSpace($reg.ProxyServer)) {
            $srv = $reg.ProxyServer.Trim()
            if ($srv -notmatch "://") { $srv = "http://$srv" }
            if ([string]::IsNullOrWhiteSpace($env:HTTP_PROXY)) { $env:HTTP_PROXY = $srv }
            if ([string]::IsNullOrWhiteSpace($env:HTTPS_PROXY)) { $env:HTTPS_PROXY = $srv }
        }
    } catch {}

    foreach ($pvar in @("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY")) {
        $pv = Get-Item -Path "Env:$pvar" -ErrorAction SilentlyContinue
        if ($pv -and $pv.Value -match "127\.0\.0\.1:(\d+)") {
            $pport = [int]$Matches[1]
            $tcp = $null
            try {
                $tcp = New-Object System.Net.Sockets.TcpClient
                $iar = $tcp.BeginConnect("127.0.0.1", $pport, $null, $null)
                $ok = $iar.AsyncWaitHandle.WaitOne(400, $false)
                if (-not $ok -or -not $tcp.Connected) {
                    Write-Host "[PROXY] Local proxy 127.0.0.1:$pport is unreachable; clearing $pvar for this run." -ForegroundColor Yellow
                    Remove-Item "Env:$pvar" -ErrorAction SilentlyContinue
                    Remove-Item ("Env:" + $pvar.ToLower()) -ErrorAction SilentlyContinue
                }
            } catch {
                Remove-Item "Env:$pvar" -ErrorAction SilentlyContinue
                Remove-Item ("Env:" + $pvar.ToLower()) -ErrorAction SilentlyContinue
            } finally {
                if ($tcp) { $tcp.Dispose() }
            }
        }
    }
}

function Find-CompatiblePython {
    $candidates = @(
        @("py", "-3.12"),
        @("py", "-3.11"),
        @("py", "-3.10"),
        @("python"),
        @("python3")
    )
    foreach ($cand in $candidates) {
        $exe = $cand[0]
        $prefix = @()
        if ($cand.Length -gt 1) { $prefix = $cand[1..($cand.Length - 1)] }
        if (-not (Get-Command $exe -ErrorAction SilentlyContinue)) { continue }
        try {
            $verRaw = & $exe @prefix -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}|{sys.executable}')" 2>$null
            if ($LASTEXITCODE -eq 0 -and $verRaw) {
                $parts = $verRaw.Trim() -split "\|"
                $ver = [Version]$parts[0]
                if ($ver.Major -eq 3 -and $ver.Minor -ge 10 -and $ver.Minor -le 12) {
                    return @{ Exe = $exe; Args = $prefix; Version = $parts[0]; Path = $parts[1] }
                }
            }
        } catch {}
    }
    return $null
}

function Invoke-PipWithProxyFallback {
    param(
        [string]$PythonExe,
        [string[]]$PipArgs
    )
    $fullArgs = @("-m", "pip") + $PipArgs + @("--retries", "5", "--timeout", "60")
    Write-Host "Running: $PythonExe $($fullArgs -join ' ')" -ForegroundColor DarkGray
    & $PythonExe @fullArgs
    if ($LASTEXITCODE -eq 0) { return }

    $saved = @{}
    foreach ($k in @("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy")) {
        $saved[$k] = [Environment]::GetEnvironmentVariable($k, "Process")
    }

    $hasSocks = (-not [string]::IsNullOrWhiteSpace($saved["ALL_PROXY"])) -or (-not [string]::IsNullOrWhiteSpace($saved["all_proxy"]))
    $hasHttp = (-not [string]::IsNullOrWhiteSpace($saved["HTTP_PROXY"])) -or (-not [string]::IsNullOrWhiteSpace($saved["HTTPS_PROXY"])) -or (-not [string]::IsNullOrWhiteSpace($saved["http_proxy"])) -or (-not [string]::IsNullOrWhiteSpace($saved["https_proxy"]))

    try {
        if ($hasSocks -and $hasHttp) {
            Write-Host "[WARN] pip failed with ALL_PROXY active. Retrying via HTTP/HTTPS proxy only..." -ForegroundColor Yellow
            Remove-Item "Env:ALL_PROXY" -ErrorAction SilentlyContinue
            Remove-Item "Env:all_proxy" -ErrorAction SilentlyContinue
            & $PythonExe @fullArgs
            if ($LASTEXITCODE -eq 0) { return }
        }

        $hasAnyProxy = $hasSocks -or $hasHttp
        if ($hasAnyProxy) {
            Write-Host "[WARN] pip failed via proxy. Retrying via direct connection..." -ForegroundColor Yellow
            foreach ($k in $saved.Keys) {
                Remove-Item "Env:$k" -ErrorAction SilentlyContinue
            }
            & $PythonExe @fullArgs
            if ($LASTEXITCODE -eq 0) { return }
        }
    } finally {
        foreach ($k in $saved.Keys) {
            if ($saved[$k]) { Set-Item -Path "Env:$k" -Value $saved[$k] }
        }
    }
    throw "pip command failed with exit code $LASTEXITCODE."
}

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host " FiftyOne Local Studio - Windows Installer" -ForegroundColor Cyan
Write-Host "=====================================================" -ForegroundColor Cyan

Sync-UserProxyEnv
Ensure-NoProxy

$vcDll = Join-Path $env:SystemRoot "System32\vcruntime140_1.dll"
if (-not (Test-Path $vcDll)) {
    Write-Host "[WARN] vcruntime140_1.dll not found. MongoDB (fiftyone-db) requires Visual C++ Redistributable 2015-2022 x64." -ForegroundColor Yellow
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        Write-Host "Attempting automatic Visual C++ Redistributable install via winget..." -ForegroundColor Yellow
        winget install -e --id Microsoft.VCRedist.2015+.x64 --accept-package-agreements --accept-source-agreements --silent | Out-Null
    }
}

$pyInfo = Find-CompatiblePython
if (-not $pyInfo) {
    Write-Host "[WARN] Compatible Python (3.10 - 3.12) not found." -ForegroundColor Yellow
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        Write-Host "Installing Python 3.12 via winget..." -ForegroundColor Cyan
        winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
        $env:PATH = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
        $pyInfo = Find-CompatiblePython
    }
}
if (-not $pyInfo) {
    throw "Python 3.10, 3.11, or 3.12 is required for fiftyone==1.22.1. Download from https://www.python.org/downloads/ and re-run."
}

Write-Host "[OK] Found Python $($pyInfo.Version) at $($pyInfo.Path)" -ForegroundColor Green

$targetPy = $pyInfo.Path
if (-not $Global) {
    $venvDir = Join-Path $RepoRoot ".venv"
    $venvPy = Join-Path $venvDir "Scripts\python.exe"
    if (-not (Test-Path $venvPy)) {
        Write-Host "Creating virtual environment in $venvDir ..." -ForegroundColor Cyan
        & $pyInfo.Exe @($pyInfo.Args) -m venv $venvDir
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path $venvPy)) {
            throw "Failed to create Python virtual environment."
        }
    }
    $targetPy = $venvPy
}

& $targetPy -m pip --version *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Bootstrapping pip via ensurepip..." -ForegroundColor Yellow
    & $targetPy -m ensurepip --upgrade
}

$hasProxyNow = (-not [string]::IsNullOrWhiteSpace($env:HTTP_PROXY)) -or (-not [string]::IsNullOrWhiteSpace($env:ALL_PROXY))
if ($hasProxyNow) {
    try {
        Invoke-PipWithProxyFallback -PythonExe $targetPy -PipArgs @("install", "--upgrade", "pysocks")
    } catch {
        Write-Host "[WARN] Pre-installing pysocks failed, continuing..." -ForegroundColor Yellow
    }
}

Invoke-PipWithProxyFallback -PythonExe $targetPy -PipArgs @("install", "--upgrade", "pip", "wheel", "setuptools")
Invoke-PipWithProxyFallback -PythonExe $targetPy -PipArgs @("install", "-r", (Join-Path $RepoRoot "requirements.txt"))

Write-Host "Applying FiftyOne Local Studio extensions..." -ForegroundColor Cyan
& $targetPy (Join-Path $RepoRoot "scripts\apply_patch.py") --apply
if ($LASTEXITCODE -ne 0) { throw "Failed applying overrides." }

Write-Host "Verifying installation..." -ForegroundColor Cyan
& $targetPy (Join-Path $RepoRoot "scripts\verify_install.py")
if ($LASTEXITCODE -ne 0) { throw "Verification check failed." }

Write-Host "Registering global command 'fifiyone' in User PATH..." -ForegroundColor Cyan
& $targetPy (Join-Path $RepoRoot "scripts\setup_path.py")
if ($LASTEXITCODE -ne 0) { Write-Host "[WARN] Could not register PATH launcher." -ForegroundColor Yellow }

Write-Host ""
Write-Host "[SUCCESS] Installation complete!" -ForegroundColor Green
Write-Host "Open any CMD/PowerShell window anywhere and run: fifiyone" -ForegroundColor Cyan
Write-Host "Or launch directly from this folder with: .\launch.ps1 -Port $Port" -ForegroundColor DarkGray

if (-not $SkipLaunch) {
    $ans = Read-Host "Launch FiftyOne Local Studio now on http://localhost:$Port ? [Y/n]"
    if ([string]::IsNullOrWhiteSpace($ans) -or $ans -match "^[Yy]") {
        & (Join-Path $RepoRoot "launch.ps1") -Port $Port
    }
}

[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Continue'

function Write-Section {
    param([Parameter(Mandatory = $true)][string] $Title)

    Write-Host "`n== $Title ==" -ForegroundColor Cyan
}

function Show-PortOwner {
    param([Parameter(Mandatory = $true)][int] $Port)

    Write-Host "Port $Port"

    $connections = @(
        Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    )
    $processIds = @($connections | Select-Object -ExpandProperty OwningProcess -Unique)

    if ($processIds.Count -eq 0) {
        $netstatMatches = @(
            netstat -ano |
                Select-String -Pattern "^\s*TCP\s+\S+:$Port\s+\S+\s+LISTENING\s+(\d+)\s*$"
        )
        $processIds = @(
            $netstatMatches | ForEach-Object {
                [int] $_.Matches[0].Groups[1].Value
            } | Select-Object -Unique
        )
    }

    if ($processIds.Count -eq 0) {
        Write-Host '  available (no listening process found)'
        return
    }

    foreach ($ownerProcessId in $processIds) {
        $process = Get-Process -Id $ownerProcessId -ErrorAction SilentlyContinue
        if ($null -eq $process) {
            Write-Host "  PID $ownerProcessId (process details unavailable)"
            continue
        }

        $processPath = if ($process.Path) { $process.Path } else { '<path unavailable>' }
        Write-Host "  PID $ownerProcessId - $($process.ProcessName) - $processPath"
    }
}

Write-Section 'Docker'
$dockerCommand = Get-Command docker -ErrorAction SilentlyContinue
if ($null -eq $dockerCommand) {
    Write-Warning 'Docker CLI is not installed or is not available in PATH.'
} else {
    Write-Host "CLI: $($dockerCommand.Source)"
    $versionOutput = & docker version --format 'Client={{.Client.Version}} Server={{.Server.Version}}' 2>&1
    $engineAvailable = $LASTEXITCODE -eq 0
    $versionOutput | ForEach-Object { Write-Host $_ }

    if (-not $engineAvailable) {
        Write-Warning 'Docker Engine is unavailable. Start Docker Desktop, wait until it is ready, then rerun this script.'
    }
}

Write-Section 'Listening ports'
Show-PortOwner -Port 8000
Show-PortOwner -Port 5173

Write-Section 'Docker Compose'
if ($null -eq $dockerCommand) {
    Write-Host 'Skipped: Docker CLI is unavailable.'
} elseif (-not $engineAvailable) {
    Write-Host 'Skipped: Docker Engine is unavailable.'
} else {
    & docker compose version
    if ($LASTEXITCODE -eq 0) {
        & docker compose ps
    } else {
        Write-Warning 'Docker Compose is unavailable.'
    }
}

Write-Host "`nDiagnostic complete. No service or process was started, stopped, or terminated."

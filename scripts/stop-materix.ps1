$ErrorActionPreference = "SilentlyContinue"

function Stop-MaterixProcesses {
    param([int[]] $Ports = @(3000, 8000))

    foreach ($port in $Ports) {
        $listeners = Get-NetTCPConnection -LocalPort $port -State Listen
        foreach ($listener in $listeners) {
            $processId = $listener.OwningProcess
            $proc = Get-Process -Id $processId
            $name = if ($proc) { $proc.ProcessName } else { $null }

            if ($name -and $name -notmatch "^(node|python|pythonw|uvicorn)$") {
                Write-Host "  PERINGATAN: port $port dipakai $name (PID $processId), dilewati."
                continue
            }

            $label = if ($name) { $name } else { "proses tidak dikenal" }
            Write-Host "  - Menghentikan $label (PID $processId) di port $port"
            taskkill /PID $processId /T /F 2>$null | Out-Null
        }
    }

    # Kill any remaining Materix uvicorn supervisor/worker (e.g. --reload parent).
    Get-CimInstance Win32_Process | Where-Object {
        $_.CommandLine -and $_.CommandLine -match "uvicorn(\.exe)?.+app\.main:app"
    } | ForEach-Object {
        Write-Host "  - Menghentikan backend Materix (PID $($_.ProcessId))"
        Stop-Process -Id $_.ProcessId -Force
    }

    # uvicorn --reload creates a worker whose parent (supervisor) may already be gone.
    # Kill those orphaned multiprocessing workers so port 8000 is actually released.
    Get-CimInstance Win32_Process -Filter "Name='python.exe'" | ForEach-Object {
        if ($_.CommandLine -match "spawn_main\(parent_pid=(\d+)") {
            $parentId = [int] $Matches[1]
            if (-not (Get-Process -Id $parentId)) {
                Write-Host "  - Menghentikan worker uvicorn yatim (PID $($_.ProcessId))"
                Stop-Process -Id $_.ProcessId -Force
            }
        }
    }

    Start-Sleep -Milliseconds 800
}

Stop-MaterixProcesses
exit 0

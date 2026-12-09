<#
.SYNOPSIS
  Stop a dev server the agent started (wrangler dev, vite, astro), found by its port.

.DESCRIPTION
  Stopping `wrangler dev` means stopping `workerd`, which holds the port, and the `node`
  process running wrangler above it; stop only one and the other lingers or restarts it.
  `pkill -f` from an agent shell can match and kill the agent's own shell. This finds the
  process listening on each port, checks it is a dev server, walks up through its `node` and
  `workerd` parents while their command lines match -Match, and stops the top one and everything
  under it (wrangler also runs a second `workerd` and an `esbuild` service), top first. It never
  stops a shell or any process this script runs under, and refuses a port held by something
  that isn't a dev server. It prints names and process ids only, never command lines (they can
  carry file paths and flags).

  Windows uses Get-NetTCPConnection and CIM; macOS and Linux use lsof and ps.

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/stop-dev-server.ps1 -Port 8787

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/stop-dev-server.ps1 -Port 8787,5173
#>
param(
  [Parameter(Mandatory)][string[]]$Port,
  # A process counts as part of the dev server if its name or command line matches this.
  [string]$Match = 'wrangler|workerd|miniflare|vite|svelte-kit|astro',
  [int]$TimeoutSeconds = 15
)
$ErrorActionPreference = 'Stop'

# Called as `pwsh file.ps1 -Port 8787,5173`, the list arrives as one string: split it.
$ports = @($Port | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ } | ForEach-Object { [int]$_ })

# Only these may be stopped as a server's parents: never a shell or a terminal.
$parentNames = '^(node|workerd|bun)(\.exe)?$'

function Get-ProcInfo([int]$Id) {
  if ($IsWindows) {
    $p = Get-CimInstance Win32_Process -Filter "ProcessId = $Id" -ErrorAction SilentlyContinue
    if (-not $p) { return $null }
    return [pscustomobject]@{ Id = $Id; Name = $p.Name; ParentId = [int]$p.ParentProcessId; CommandLine = "$($p.CommandLine)" }
  }
  $name = (/bin/ps -o comm= -p $Id 2>$null)
  if (-not $name) { return $null }
  $parent = (/bin/ps -o ppid= -p $Id 2>$null)
  $args_ = (/bin/ps -o args= -p $Id 2>$null)
  return [pscustomobject]@{ Id = $Id; Name = (Split-Path -Leaf "$name".Trim()); ParentId = [int]"$parent".Trim(); CommandLine = "$args_" }
}

function Get-ListenerIds([int]$P) {
  if ($IsWindows) {
    return @(Get-NetTCPConnection -LocalPort $P -State Listen -ErrorAction SilentlyContinue |
      Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 0 })
  }
  return @(lsof -nP "-iTCP:$P" -sTCP:LISTEN -t 2>$null | ForEach-Object { [int]$_ } | Select-Object -Unique)
}

function Get-Descendants([int]$Id) {
  if ($IsWindows) {
    $table = @(Get-CimInstance Win32_Process | ForEach-Object { [pscustomobject]@{ Id = [int]$_.ProcessId; Name = $_.Name; ParentId = [int]$_.ParentProcessId } })
  } else {
    $table = @(/bin/ps -eo pid=,ppid=,comm= | ForEach-Object {
      $f = "$_".Trim() -split '\s+', 3
      [pscustomobject]@{ Id = [int]$f[0]; ParentId = [int]$f[1]; Name = (Split-Path -Leaf $f[2]) } })
  }
  $found = [System.Collections.Generic.List[object]]::new()
  $queue = [System.Collections.Generic.Queue[int]]::new()
  $queue.Enqueue($Id)
  while ($queue.Count -gt 0) {
    $parent = $queue.Dequeue()
    foreach ($child in ($table | Where-Object { $_.ParentId -eq $parent -and $_.Id -ne $parent })) {
      if ($found | Where-Object Id -eq $child.Id) { continue }
      $found.Add($child); $queue.Enqueue($child.Id)
    }
  }
  return $found
}

function Test-DevServer($Info) { return ($Info.Name -match $Match) -or ($Info.CommandLine -match $Match) }

# This script's own ancestors (its pwsh, the agent's shell, the agent): never stopped.
$protected = @{}
$cursor = Get-ProcInfo $PID
while ($cursor -and -not $protected.ContainsKey($cursor.Id)) {
  $protected[$cursor.Id] = $true
  if ($cursor.ParentId -le 0) { break }
  $cursor = Get-ProcInfo $cursor.ParentId
}

$failed = $false
foreach ($p in $ports) {
  $listeners = @(Get-ListenerIds $p)
  if ($listeners.Count -eq 0) { Write-Host "Port ${p}: nothing listening."; continue }

  $toStop = [System.Collections.Generic.List[object]]::new()
  foreach ($id in $listeners) {
    $info = Get-ProcInfo $id
    if (-not $info) { continue }
    if ($protected.ContainsKey($info.Id)) { Write-Host "Port ${p}: held by $($info.Name) ($($info.Id)), which runs this script. Not stopped."; $failed = $true; continue }
    if (-not (Test-DevServer $info)) { Write-Host "Port ${p}: held by $($info.Name) ($($info.Id)), which doesn't look like a dev server (-Match '$Match'). Not stopped."; $failed = $true; continue }
    $chain = @($info)
    $up = Get-ProcInfo $info.ParentId
    while ($up -and -not $protected.ContainsKey($up.Id) -and $up.Name -match $parentNames -and (Test-DevServer $up)) {
      $chain += $up
      $up = Get-ProcInfo $up.ParentId
    }
    # Everything under the top of the chain goes too: wrangler runs a second workerd and an
    # esbuild service beside the listener, and they can outlive a stopped parent.
    $top = $chain[-1]
    $tree = @($top) + @(Get-Descendants $top.Id | Where-Object { -not $protected.ContainsKey($_.Id) })
    # Top first, so a parent can't restart what was just stopped.
    foreach ($c in $tree) { if (-not ($toStop | Where-Object Id -eq $c.Id)) { $toStop.Add($c) } }
  }
  if ($toStop.Count -eq 0) { continue }

  foreach ($c in $toStop) {
    try { Stop-Process -Id $c.Id -Force -ErrorAction Stop } catch { if (Get-Process -Id $c.Id -ErrorAction SilentlyContinue) { throw } }
  }
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  while ((Get-ListenerIds $p).Count -gt 0 -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 250 }
  $names = ($toStop | ForEach-Object { "$($_.Name) ($($_.Id))" }) -join ', '
  $left = @($toStop | Where-Object { Get-Process -Id $_.Id -ErrorAction SilentlyContinue })
  if ((Get-ListenerIds $p).Count -gt 0 -or $left.Count -gt 0) {
    Write-Host "Port ${p}: stopped $names, but the port or a process is still there after ${TimeoutSeconds}s."
    $failed = $true
  } else {
    Write-Host "Port ${p}: stopped $names; the port is free."
  }
}
if ($failed) { exit 1 }

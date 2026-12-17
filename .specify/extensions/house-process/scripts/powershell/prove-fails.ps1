<#
.SYNOPSIS
  Prove that checks fail: plant breaks from a plan, run the commands, report which command
  stopped each plant and whether any planted value was printed, then restore every byte.

.DESCRIPTION
  A new checker, test suite or gate step is only trusted once it has been seen to fail. Doing
  that by hand (break the code in several places, run, read the output, put everything back)
  is slow and easy to get wrong on the way back. This script takes a JSON plan:

    {
      "commands": [
        { "name": "boundaries", "run": "npm run check:boundaries" },
        { "name": "scan", "run": "npm run scan:privacy", "env": { "CI": "1" }, "timeoutSeconds": 600 }
      ],
      "plants": [
        {
          "name": "an area imports another area",
          "edits": [ { "file": "src/areas/a/x.ts", "create": "import '../b/y.ts';\n" } ],
          "expect": ["boundaries"]
        },
        {
          "name": "a made-up private term",
          "edits": [
            { "file": ".private-terms", "append": "zorblax-made-up\n" },
            { "file": "README.md", "find": "## Usage", "replace": "## Usage\n\nzorblax-made-up" }
          ],
          "expect": ["scan"],
          "match": "README\\.md",
          "mustNotPrint": ["zorblax-made-up"]
        }
      ]
    }

  An edit is one of: `create` (a new file; refused if it exists), `find` + `replace` (literal
  text that must occur exactly once at that point), or `append` (creates the file if missing).
  `\n` in planted text follows the file's own line endings; a byte-order mark is kept.

  A plant is CAUGHT when every command in `expect` fails and its output matches `match` (a
  regex; by default any edited file's path, with / or \). The match is what ties a failure to
  its plant when several plants share a run: for a test runner, match the failing test's name.
  A command that times out (`timeoutSeconds`, default 900) is a miss, not a catch.
  A value in `mustNotPrint` found in any command's output is a LEAK, reported by plant and
  command only, never the value.

  -Mode Batch (default) applies every plant, runs each command once and restores: the fast
  way, since each plant is told apart by its match. -Mode Each applies one plant at a time and
  runs every command for it, to see exactly which steps stop which plant.

  Before anything is planted every edit is checked in memory, and the commands run once on the
  clean tree (skip with -SkipBaseline): a red baseline makes the result meaningless. Each file
  is saved to a journal in the temp folder before it changes; the files are restored in a
  `finally`, checked by hash, and `git status` must match what it was. If a run is killed, the
  next run refuses to start until `-Restore` puts the journal back.

  Command output is not printed (it may carry planted values); -ShowOutput prints each
  command's last lines with planted values masked. Exit code 0: baseline green, every plant
  caught, nothing leaked, everything restored. 1: a plant missed or leaked, or a restore
  check failed. 2: the plan is wrong or the baseline is red.

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/prove-fails.ps1 -Plan drill.json

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/prove-fails.ps1 -Plan drill.json -Mode Each -ShowOutput

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/prove-fails.ps1 -Restore
#>
#Requires -Version 7.0
param(
  [string]$Plan,
  [ValidateSet('Batch', 'Each')][string]$Mode = 'Batch',
  [string]$Root,
  [switch]$SkipBaseline,
  [switch]$ShowOutput,
  [switch]$ValidateOnly,
  [switch]$Restore,
  [int]$TailLines = 40
)
$ErrorActionPreference = 'Stop'

function Stop-Plan([string]$msg) { Write-Host "Plan error: $msg" -ForegroundColor Red; exit 2 }

if (-not $Root) {
  $Root = (& git rev-parse --show-toplevel 2>$null)
  if (-not $Root) { Stop-Plan 'not inside a git repository; pass -Root.' }
}
$Root = (Resolve-Path $Root).Path
$sha = [Security.Cryptography.SHA1]::Create()
$rootKey = -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($Root.ToLowerInvariant())) | Select-Object -First 6 | ForEach-Object { $_.ToString('x2') })
$journal = Join-Path ([IO.Path]::GetTempPath()) "prove-fails-$rootKey"
$manifestPath = Join-Path $journal 'manifest.json'

function Get-FileHashOrNull([string]$p) { if (Test-Path -LiteralPath $p -PathType Leaf) { (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash } else { $null } }

function Restore-Journal {
  if (-not (Test-Path -LiteralPath $manifestPath)) { return $true }
  $entries = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
  $ok = $true
  foreach ($e in $entries.files) {
    $full = Join-Path $Root $e.file
    if ($e.existed) { [IO.File]::WriteAllBytes($full, [IO.File]::ReadAllBytes((Join-Path $journal $e.blob))) }
    elseif (Test-Path -LiteralPath $full) { Remove-Item -LiteralPath $full -Force }
    if ((Get-FileHashOrNull $full) -ne $e.hash) { Write-Host "Restore check failed: $($e.file)" -ForegroundColor Red; $ok = $false }
  }
  foreach ($d in @($entries.dirs | Sort-Object { $_.Length } -Descending)) {
    $full = Join-Path $Root $d
    if ((Test-Path -LiteralPath $full) -and -not (Get-ChildItem -LiteralPath $full -Force)) { Remove-Item -LiteralPath $full -Force }
  }
  if ($ok) { Remove-Item -LiteralPath $journal -Recurse -Force }
  return $ok
}

if ($Restore) {
  if (-not (Test-Path -LiteralPath $manifestPath)) { Write-Host "Nothing to restore for $Root."; exit 0 }
  if (Restore-Journal) { Write-Host 'Restored every file from the journal.'; exit 0 } else { exit 1 }
}
if (Test-Path -LiteralPath $manifestPath) {
  Stop-Plan "a previous run left planted files in $Root. Run this script with -Restore first."
}
if (-not $Plan) { Stop-Plan 'pass -Plan <file.json> (or -Restore).' }

# --- Read and check the plan -------------------------------------------------------------------
if (-not (Test-Path -LiteralPath $Plan -PathType Leaf)) { Stop-Plan "no plan file at $Plan." }
try { $p = Get-Content -LiteralPath $Plan -Raw | ConvertFrom-Json -Depth 20 }
catch { Stop-Plan "$Plan isn't valid JSON: $($_.Exception.Message)" }
$commands = @($p.commands); $plants = @($p.plants)
if (-not $commands.Count) { Stop-Plan 'no commands.' }
if (-not $plants.Count) { Stop-Plan 'no plants.' }
$cmdNames = @($commands | ForEach-Object { $_.name })
foreach ($c in $commands) { if (-not $c.name -or -not $c.run) { Stop-Plan 'every command needs a name and a run.' } }
if (($cmdNames | Select-Object -Unique).Count -ne $cmdNames.Count) { Stop-Plan 'command names must be unique.' }

function Get-RelPath([string]$file) {
  if ([IO.Path]::IsPathRooted($file)) { Stop-Plan "use a path relative to the repository: $file" }
  $full = [IO.Path]::GetFullPath((Join-Path $Root $file))
  if (-not $full.StartsWith($Root + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { Stop-Plan "outside the repository: $file" }
  $rel = $full.Substring($Root.Length + 1)
  if ($rel -match '^\.git([\\/]|$)') { Stop-Plan "won't plant in .git: $file" }
  return $rel
}

# Simulated contents: rel path -> @{ text; bom; nl; exists }, so every edit is checked before any write.
function New-Sim { @{} }
function Get-SimFile($sim, [string]$rel) {
  if (-not $sim.ContainsKey($rel)) {
    $full = Join-Path $Root $rel
    if (Test-Path -LiteralPath $full -PathType Leaf) {
      $bytes = [IO.File]::ReadAllBytes($full)
      $bom = $bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF
      $text = [Text.UTF8Encoding]::new($false).GetString($bytes, ($bom ? 3 : 0), $bytes.Length - ($bom ? 3 : 0))
      $sim[$rel] = @{ text = $text; bom = $bom; nl = ($text.Contains("`r`n") ? "`r`n" : "`n"); exists = $true; changed = $false }
    } else {
      $sim[$rel] = @{ text = ''; bom = $false; nl = "`n"; exists = $false; changed = $false }
    }
  }
  return $sim[$rel]
}
function Add-Edit($sim, $plant, $edit) {
  $rel = Get-RelPath $edit.file
  $f = Get-SimFile $sim $rel
  $fix = { param($s) ($s -replace "`r`n", "`n") -replace "`n", $f.nl }
  $kinds = @('create', 'find', 'append' | Where-Object { $null -ne $edit.$_ })
  if ($kinds.Count -ne 1) { Stop-Plan "plant '$($plant.name)', $($edit.file): give exactly one of create, find (+ replace) or append." }
  switch ($kinds[0]) {
    'create' {
      if ($f.exists -or $f.changed) { Stop-Plan "plant '$($plant.name)': $($edit.file) already exists; use find + replace or append." }
      $f.text = & $fix $edit.create
    }
    'find' {
      if ($null -eq $edit.replace) { Stop-Plan "plant '$($plant.name)', $($edit.file): find needs a replace." }
      $find = & $fix $edit.find
      $n = ([regex]::Matches($f.text, [regex]::Escape($find))).Count
      if ($n -ne 1) { Stop-Plan "plant '$($plant.name)', $($edit.file): the find text occurs $n times at that point (needs exactly 1)." }
      $i = $f.text.IndexOf($find, [StringComparison]::Ordinal)
      $f.text = $f.text.Substring(0, $i) + (& $fix $edit.replace) + $f.text.Substring($i + $find.Length)
    }
    'append' { $f.text += & $fix $edit.append }
  }
  $f.changed = $true
  return $rel
}

$plantFiles = @{}
$all = New-Sim
foreach ($pl in $plants) {
  if (-not $pl.name) { Stop-Plan 'every plant needs a name.' }
  if (-not @($pl.edits).Count) { Stop-Plan "plant '$($pl.name)' has no edits." }
  if (-not @($pl.expect).Count) { Stop-Plan "plant '$($pl.name)' expects no command to fail." }
  foreach ($x in @($pl.expect)) { if ($x -notin $cmdNames) { Stop-Plan "plant '$($pl.name)' expects '$x', which isn't a command." } }
  $one = New-Sim
  $plantFiles[$pl.name] = @($pl.edits | ForEach-Object { Add-Edit $one $pl $_ }) | Select-Object -Unique
  if ($Mode -eq 'Batch') { foreach ($e in @($pl.edits)) { [void](Add-Edit $all $pl $e) } }
}
Write-Host "Plan checked: $($plants.Count) plant(s), $($commands.Count) command(s), mode $Mode."
if ($ValidateOnly) { exit 0 }

# --- Running commands --------------------------------------------------------------------------
$pwshPath = (Get-Process -Id $PID).Path
function Invoke-Step($c) {
  $psi = [Diagnostics.ProcessStartInfo]::new($pwshPath)
  foreach ($a in '-NoProfile', '-NonInteractive', '-Command', $c.run) { $psi.ArgumentList.Add($a) }
  $psi.WorkingDirectory = $Root
  $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true; $psi.UseShellExecute = $false
  if ($c.env) { foreach ($k in $c.env.PSObject.Properties) { $psi.Environment[$k.Name] = [string]$k.Value } }
  $proc = [Diagnostics.Process]::Start($psi)
  $out = $proc.StandardOutput.ReadToEndAsync(); $err = $proc.StandardError.ReadToEndAsync()
  $limit = ($c.timeoutSeconds ? [int]$c.timeoutSeconds : 900) * 1000
  $timedOut = -not $proc.WaitForExit($limit)
  if ($timedOut) { $proc.Kill($true); $proc.WaitForExit() }
  $text = $out.Result + "`n" + $err.Result
  return [pscustomobject]@{ name = $c.name; failed = ($timedOut -or $proc.ExitCode -ne 0); exit = ($timedOut ? 'timeout' : $proc.ExitCode); output = $text }
}
$secrets = @($plants | ForEach-Object { @($_.mustNotPrint) } | Where-Object { $_ })
function Show-Tail($r) {
  if (-not $ShowOutput) { return }
  $t = $r.output
  foreach ($s in $secrets) { $t = $t.Replace([string]$s, '<planted value>') }
  Write-Host "----- $($r.name) (exit $($r.exit)), last $TailLines lines -----" -ForegroundColor DarkGray
  ($t -split "`r?`n" | Where-Object { $_ -ne '' } | Select-Object -Last $TailLines) | ForEach-Object { Write-Host "  $_" }
}
function Invoke-All([string]$label) {
  $results = @()
  foreach ($c in $commands) {
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $r = Invoke-Step $c
    $state = $r.exit -eq 'timeout' ? 'TIMEOUT' : ($r.failed ? 'FAIL' : 'pass')
    Write-Host ("  {0,-8} {1,-20} {2,-7} {3,6:n0}s" -f $label, $c.name, $state, $sw.Elapsed.TotalSeconds)
    Show-Tail $r
    $results += $r
  }
  return $results
}

# --- Planting and restoring --------------------------------------------------------------------
function Write-Sim($sim) {
  New-Item -ItemType Directory -Force -Path $journal | Out-Null
  $files = @(); $dirs = @(); $i = 0
  foreach ($rel in $sim.Keys) {
    if (-not $sim[$rel].changed) { continue }
    $full = Join-Path $Root $rel
    $entry = @{ file = $rel; existed = $sim[$rel].exists; hash = (Get-FileHashOrNull $full); blob = $null }
    if ($entry.existed) { $entry.blob = "$i.bin"; Copy-Item -LiteralPath $full -Destination (Join-Path $journal "$i.bin") }
    $files += $entry; $i++
    $d = Split-Path $rel -Parent
    while ($d -and -not (Test-Path -LiteralPath (Join-Path $Root $d))) { $dirs += $d; $d = Split-Path $d -Parent }
  }
  @{ root = $Root; files = $files; dirs = @($dirs | Select-Object -Unique) } | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $manifestPath -Encoding utf8
  foreach ($rel in $sim.Keys) {
    $f = $sim[$rel]
    if (-not $f.changed) { continue }
    $full = Join-Path $Root $rel
    New-Item -ItemType Directory -Force -Path (Split-Path $full -Parent) | Out-Null
    [IO.File]::WriteAllText($full, $f.text, [Text.UTF8Encoding]::new($f.bom))
  }
}

function Get-GitStatus { (& git -C $Root status --porcelain=v1 --untracked-files=all) -join "`n" }

function Test-Plant($pl, $results) {
  $files = $plantFiles[$pl.name]
  $pattern = $pl.match ? $pl.match : (($files | ForEach-Object { [regex]::Escape($_) -replace '\\\\', '[\\/]' }) -join '|')
  # A command that timed out hasn't stopped anything: a hang is a miss, not a catch.
  $stopped = @($results | Where-Object { $_.failed -and $_.exit -ne 'timeout' -and $_.output -match $pattern } | ForEach-Object { $_.name })
  $missed = @($pl.expect | Where-Object { $_ -notin $stopped })
  $unmatched = @($results | Where-Object { $_.failed -and $_.exit -ne 'timeout' -and $_.name -in $missed } | ForEach-Object { $_.name })
  $hung = @($results | Where-Object { $_.exit -eq 'timeout' -and $_.name -in $missed } | ForEach-Object { $_.name })
  $leaks = @()
  foreach ($s in @($pl.mustNotPrint | Where-Object { $_ })) {
    foreach ($r in $results) { if ($r.output.Contains([string]$s)) { $leaks += $r.name } }
  }
  $verdict = $missed.Count ? 'MISSED' : 'CAUGHT'
  if ($unmatched.Count) { $verdict = "MISSED ($($unmatched -join ', ') failed, output didn't match)" }
  if ($hung.Count) { $verdict = "MISSED ($($hung -join ', ') timed out)" }
  if ($leaks.Count) { $verdict = "$verdict, LEAK" }
  return [pscustomobject]@{
    Plant = $pl.name; Expected = ($pl.expect -join ', '); 'Stopped by' = ($stopped ? ($stopped -join ', ') : '-')
    Verdict = $verdict; 'Printed by' = (($leaks | Select-Object -Unique) -join ', ')
  }
}

if (-not $SkipBaseline) {
  Write-Host 'Baseline (clean tree):'
  $base = Invoke-All 'clean'
  $red = @($base | Where-Object failed)
  if ($red.Count) { Write-Host "Baseline is red ($($red.name -join ', ')): fix that first, or pass -SkipBaseline." -ForegroundColor Red; exit 2 }
}

$statusBefore = Get-GitStatus
$report = @(); $restoredOk = $true
try {
  if ($Mode -eq 'Batch') {
    Write-Host 'Every plant at once:'
    Write-Sim $all
    $results = Invoke-All 'planted'
    $restoredOk = (Restore-Journal) -and $restoredOk
    foreach ($pl in $plants) { $report += Test-Plant $pl $results }
  } else {
    foreach ($pl in $plants) {
      Write-Host "Plant: $($pl.name)"
      $one = New-Sim
      foreach ($e in @($pl.edits)) { [void](Add-Edit $one $pl $e) }
      Write-Sim $one
      $results = Invoke-All 'planted'
      $restoredOk = (Restore-Journal) -and $restoredOk
      $report += Test-Plant $pl $results
    }
  }
} finally {
  if (Test-Path -LiteralPath $manifestPath) { $restoredOk = (Restore-Journal) -and $restoredOk }
}

$statusAfter = Get-GitStatus
if ($statusAfter -ne $statusBefore) { Write-Host 'git status differs from before the run: check the working tree.' -ForegroundColor Red; $restoredOk = $false }

$report | Format-Table -AutoSize -Wrap | Out-String -Width 160 | Write-Host
$bad = @($report | Where-Object { $_.Verdict -ne 'CAUGHT' })
Write-Host ($restoredOk ? 'Restored: every file matches its hash from before the run, and git status is unchanged.' : 'Restore FAILED: see above.')
if ($bad.Count -or -not $restoredOk) { exit 1 }
Write-Host "All $($plants.Count) plant(s) caught; no planted value printed."
exit 0

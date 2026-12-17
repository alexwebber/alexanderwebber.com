<#
.SYNOPSIS
  Tick tasks in a Spec Kit tasks.md, and optionally add a note under a task, keeping the file's
  line endings, encoding and every other byte as they were.

.DESCRIPTION
  Ticking `- [ ] T017` by hand, or with sed or a one-off node script, kept going wrong on Windows
  checkouts (CRLF files gaining LF lines, a byte-order mark appearing). This flips `- [ ]` to
  `- [X]` on each task named, and with -Note adds an indented `  - <note>` line under the first
  task named, after any note lines already there. It refuses an id it can't find, and says which
  were already ticked. Nothing else in the file changes.

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/tick-tasks.ps1 `
    -File specs/001-example/tasks.md -Tasks T011,T012,T013

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/tick-tasks.ps1 `
    -File specs/001-example/tasks.md -Tasks T043 -NoTick -Note "Slice A (2026-12-09): gate.yml written; tests.yml moves to slice C"
#>
#Requires -Version 7.0
param(
  [Parameter(Mandatory)][string]$File,
  [Parameter(Mandatory)][string[]]$Tasks,
  [string]$Note,
  [switch]$NoTick
)
$ErrorActionPreference = 'Stop'

# `pwsh -File x.ps1 -Tasks a,b` passes "a,b" as one string: split it.
$Tasks = @($Tasks | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim().ToUpperInvariant() } | Where-Object { $_ })
foreach ($t in $Tasks) { if ($t -notmatch '^T\d{3,}$') { throw "Not a task id: '$t' (expected e.g. T017)." } }

$path = (Resolve-Path $File).Path
$bytes = [IO.File]::ReadAllBytes($path)
$bom = $bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF
$text = [Text.UTF8Encoding]::new($false).GetString($bytes, ($bom ? 3 : 0), $bytes.Length - ($bom ? 3 : 0))
$nl = $text.Contains("`r`n") ? "`r`n" : "`n"
$endsWithNl = $text.EndsWith("`n")
$lines = [System.Collections.Generic.List[string]]::new([string[]]($text -split "`r?`n"))
if ($endsWithNl) { $lines.RemoveAt($lines.Count - 1) }

$ticked = @(); $already = @()
foreach ($t in $Tasks) {
  $i = -1
  for ($k = 0; $k -lt $lines.Count; $k++) { if ($lines[$k] -match "^\s*- \[[ xX]\] $t\b") { $i = $k; break } }
  if ($i -lt 0) { throw "No task $t in $File. Nothing changed." }
  if (-not $NoTick) {
    if ($lines[$i] -match '^\s*- \[[xX]\]') { $already += $t }
    else { $lines[$i] = $lines[$i] -replace '^(\s*)- \[ \]', '$1- [X]'; $ticked += $t }
  }
}

if ($Note) {
  $first = $Tasks[0]
  for ($k = 0; $k -lt $lines.Count; $k++) { if ($lines[$k] -match "^\s*- \[[ xX]\] $first\b") { $i = $k; break } }
  $indent = ([regex]::Match($lines[$i], '^\s*')).Value + '  '
  $at = $i + 1
  while ($at -lt $lines.Count -and $lines[$at].StartsWith("$indent- ")) { $at++ }
  $lines.Insert($at, "$indent- $($Note.Trim())")
}

$out = ($lines -join $nl) + ($endsWithNl ? $nl : '')
$enc = [Text.UTF8Encoding]::new($bom)
[IO.File]::WriteAllText($path, $out, $enc)

if ($ticked.Count) { Write-Host "Ticked: $($ticked -join ', ')" }
if ($already.Count) { Write-Host "Already ticked: $($already -join ', ')" }
if ($Note) { Write-Host "Note added under $($Tasks[0])." }
Write-Host "Line endings kept: $(if ($nl -eq "`r`n") { 'CRLF' } else { 'LF' })$(if ($bom) { ', with BOM' })."

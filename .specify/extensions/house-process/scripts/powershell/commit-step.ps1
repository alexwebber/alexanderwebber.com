<#
.SYNOPSIS
  Commit a Spec Kit step's output: only the paths named, with the Co-Authored-By trailer.

.DESCRIPTION
  The git extension's auto-commit is off by default, and when on it stages everything
  (git add .), which in a checkout shared with the main conversation would sweep in unrelated
  edits. This stages only the paths given, refuses if anything else is already staged, and
  appends the trailer.

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/commit-step.ps1 `
    -Message "plan(001): research and design" `
    -Paths specs/001-example-feature `
    -CoAuthor "Claude Opus 5.5 <noreply@anthropic.com>"
#>
param(
  [Parameter(Mandatory)][string]$Message,
  [Parameter(Mandatory)][string[]]$Paths,
  [Parameter(Mandatory)][string]$CoAuthor
)
$ErrorActionPreference = 'Stop'

if ($CoAuthor -notmatch '^.+ <[^<>@\s]+@[^<>\s]+>$') {
  throw "CoAuthor must look like 'Name <email>', e.g. 'Claude Opus 5.5 <noreply@anthropic.com>'."
}

# Called as `pwsh file.ps1 -Paths a,b`, the list arrives as one string "a,b": split it.
$Paths = @($Paths | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })

$root = (git rev-parse --show-toplevel).Trim()
Push-Location $root
try {
  $already = @(git diff --cached --name-only)
  if ($already.Count -gt 0) {
    throw "Something is already staged ($($already.Count) file(s)): unstage it or name it in -Paths. Nothing committed."
  }
  foreach ($p in $Paths) {
    if (-not (Test-Path $p) -and -not (git ls-files -- $p)) { throw "No such path: $p. Nothing committed." }
  }
  git add -A -- @Paths
  $staged = @(git diff --cached --name-only)
  if ($staged.Count -eq 0) { Write-Host "Nothing to commit under: $($Paths -join ', ')"; exit 0 }

  $body = "$Message`n`nCo-Authored-By: $CoAuthor`n"
  $tmp = New-TemporaryFile
  try {
    [IO.File]::WriteAllText($tmp, $body, (New-Object Text.UTF8Encoding $false))
    git commit -q -F $tmp
  } finally { Remove-Item $tmp -Force }
  Write-Host "Committed $($staged.Count) file(s):"
  $staged | ForEach-Object { Write-Host "  $_" }
  git log -1 --format='%h %s'
} finally { Pop-Location }

<#
.SYNOPSIS
  Resolve solutions-catalogue entries' `lives:` lines to the exact files at a pinned commit of
  the project they live in: for copy and port tasks, and for the `reused-by` record.

.DESCRIPTION
  A catalogue entry's `lives:` line says where its code is today, in prose:
    lives: <project>: <path>, <dir>/ (A, B), <path> (a note); <path>, Principle VII
  This script reads the entries named, finds each project's checkout beside software-factory,
  and resolves every path against a commit (default origin/main), never the working tree, so a
  stale or dirty sibling checkout can't leak into a copy. Directories expand to their tracked
  files; a parenthetical list of names narrows a directory to those files. Items that aren't
  paths ("Principle VII", "the R2 run-ID map") are shown as notes. A path missing at that commit
  means the `lives:` line is out of date: it is reported and the script exits 2.

  Modes (combinable):
    (default)  a readable listing per entry, with a provenance line for the PR body
    -Tasks     Markdown task lines, one per item, for a tasks.md copy-and-port group
    -Export    writes the resolved files, at the pinned commit, under <dir>/<project>/<path>,
               for a port to read from (read-only source; nothing is written to the sibling)
    -Json      the resolution as JSON, for scripts

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/resolve-lives.ps1 -Entry build-gate,privacy-scan -Fetch

.EXAMPLE
  pwsh .specify/extensions/house-process/scripts/powershell/resolve-lives.ps1 `
    -Entry page-shell-and-tokens -Export "$env:TEMP\lives"
#>
#Requires -Version 7.0
param(
  [Parameter(Mandatory)][string[]]$Entry,
  [string]$FactoryDir,
  [string]$SourceRoot,
  [string]$Ref = 'origin/main',
  [switch]$Fetch,
  [string]$Export,
  [switch]$Tasks,
  [switch]$Json
)
$ErrorActionPreference = 'Stop'

# `pwsh -File x.ps1 -Entry a,b` passes "a,b" as one string: split it.
$Entry = @($Entry | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })

function Get-Root {
  $r = git rev-parse --show-toplevel 2>$null
  if ($LASTEXITCODE -eq 0 -and $r) { return (Resolve-Path $r.Trim()).Path }
  return (Get-Location).Path
}

if (-not $FactoryDir) {
  if ($env:SOFTWARE_FACTORY_DIR) { $FactoryDir = $env:SOFTWARE_FACTORY_DIR }
  else {
    $here = Get-Root
    if (Test-Path (Join-Path $here 'solutions/README.md')) { $FactoryDir = $here }
    else { $FactoryDir = Join-Path (Split-Path $here -Parent) 'software-factory' }
  }
}
$solutions = Join-Path $FactoryDir 'solutions'
if (-not (Test-Path $solutions)) { throw "No solutions/ under '$FactoryDir'. Pass -FactoryDir or set SOFTWARE_FACTORY_DIR." }
if (-not $SourceRoot) {
  # Sibling checkouts sit beside the main software-factory checkout, also when run from a worktree.
  $common = git -C $FactoryDir rev-parse --path-format=absolute --git-common-dir 2>$null
  $main = if ($LASTEXITCODE -eq 0 -and $common) { Split-Path $common.Trim() -Parent } else { $FactoryDir }
  $SourceRoot = Split-Path $main -Parent
}

# Split on , and ; outside parentheses.
function Split-Items([string]$text) {
  $items = @(); $depth = 0; $cur = ''
  foreach ($ch in $text.ToCharArray()) {
    if ($ch -eq '(') { $depth++ } elseif ($ch -eq ')' -and $depth -gt 0) { $depth-- }
    if (($ch -eq ',' -or $ch -eq ';') -and $depth -eq 0) { $items += $cur.Trim(); $cur = '' } else { $cur += $ch }
  }
  if ($cur.Trim()) { $items += $cur.Trim() }
  return @($items | Where-Object { $_ })
}

function Read-Lives([string]$id) {
  $file = Join-Path $solutions "$id.md"
  if (-not (Test-Path $file)) { throw "No catalogue entry '$id' ($file)." }
  $line = Get-Content $file | Where-Object { $_ -match '^lives:\s*' } | Select-Object -First 1
  if (-not $line) { throw "Entry '$id' has no lives: line." }
  $rest = ($line -replace '^lives:\s*', '').Trim()
  if ($rest -match '^(?<proj>[^\s:()]+)\s*:\s*(?<items>.*)$') {
    return [pscustomobject]@{ Entry = $id; Project = $Matches.proj; Items = Split-Items $Matches.items; Note = $null }
  }
  if ($rest -match '^(?<proj>[^\s:()]+)\s*(\((?<note>[^)]*)\))?\s*$') {
    return [pscustomobject]@{ Entry = $id; Project = $Matches.proj; Items = @(); Note = $Matches.note }
  }
  throw "Entry '$id': can't read its lives: line ('$rest')."
}

$repos = @{}
function Get-Repo([string]$project) {
  if ($repos.ContainsKey($project)) { return $repos[$project] }
  $dir = Join-Path $SourceRoot $project
  if (-not (Test-Path (Join-Path $dir '.git'))) { throw "No checkout of '$project' at $dir. Clone it there or pass -SourceRoot." }
  if ($Fetch) { git -C $dir fetch --quiet --prune origin; if ($LASTEXITCODE) { throw "git fetch failed in $dir." } }
  $sha = git -C $dir rev-parse --verify --quiet "$Ref^{commit}"
  if (-not $sha) { throw "'$Ref' doesn't name a commit in $dir." }
  $head = (git -C $dir rev-parse HEAD).Trim()
  $branch = (git -C $dir rev-parse --abbrev-ref HEAD).Trim()
  $dirty = @(git -C $dir status --porcelain).Count
  $behind = [int](git -C $dir rev-list --count "HEAD..$($sha.Trim())")
  $files = @(git -C $dir ls-tree -r --name-only $sha.Trim())
  $r = [pscustomobject]@{
    Project = $project; Dir = $dir; Ref = $Ref; Sha = $sha.Trim(); Short = $sha.Trim().Substring(0, 7)
    CommitDate = (git -C $dir show -s --format=%cs $sha.Trim()).Trim()
    Branch = $branch; HeadIsRef = ($head -eq $sha.Trim()); Dirty = $dirty; Behind = $behind; Files = $files
  }
  $repos[$project] = $r
  return $r
}

function Resolve-Item($repo, [string]$item) {
  $hint = $null; $path = $item
  if ($item -match '^(?<p>\S+)\s*\((?<h>.*)\)\s*$') { $path = $Matches.p; $hint = $Matches.h.Trim() }
  $isPath = ($path -notmatch '\s') -and ($path -match '[/.]')
  if (-not $isPath) { return [pscustomobject]@{ Item = $item; Kind = 'note'; Path = $null; Hint = $null; Files = @() } }
  if ($path.EndsWith('/') -or -not ($repo.Files -contains $path)) {
    $prefix = $path.TrimEnd('/') + '/'
    $under = @($repo.Files | Where-Object { $_.StartsWith($prefix) })
    if ($under.Count -eq 0) { return [pscustomobject]@{ Item = $item; Kind = 'missing'; Path = $path; Hint = $hint; Files = @() } }
    $kind = 'dir'
    if ($hint) {
      # A hint that is a list of names narrows the directory to them (Base -> Base.astro).
      $names = @($hint -split ',' | ForEach-Object { $_.Trim() })
      if (@($names | Where-Object { $_ -notmatch '^[\w.\-]+$' }).Count -eq 0) {
        $picked = @(); $unmatched = @()
        foreach ($n in $names) {
          $m = @($under | Where-Object { $leaf = Split-Path $_ -Leaf; $leaf -eq $n -or [IO.Path]::GetFileNameWithoutExtension($leaf) -eq $n })
          if ($m.Count) { $picked += $m } else { $unmatched += $n }
        }
        # Names that aren't all files (an export like "ogEndpoint") leave the whole directory, the hint as a note.
        if ($unmatched.Count -eq 0) { $under = @($picked | Select-Object -Unique); $kind = 'dir (named)' }
      }
    }
    return [pscustomobject]@{ Item = $item; Kind = $kind; Path = $path; Hint = $hint; Files = $under }
  }
  return [pscustomobject]@{ Item = $item; Kind = 'file'; Path = $path; Hint = $hint; Files = @($path) }
}

# Relative imports of a code file that resolve to a file in the repository ("./lib/walk.ts" etc.).
function Get-LocalImports($repo, [string]$file) {
  if ($file -notmatch '\.(ts|mts|js|mjs|cjs|svelte|astro|tsx|jsx)$') { return @() }
  $text = (git -C $repo.Dir show "$($repo.Sha):$file") -join "`n"
  $found = @()
  foreach ($m in [regex]::Matches($text, '(?:\bfrom\s*|\bimport\s*\(?\s*)[''"](\.{1,2}/[^''"]+)[''"]')) {
    $joined = ((Split-Path $file -Parent) -replace '\\', '/') + '/' + $m.Groups[1].Value
    $parts = [System.Collections.Generic.List[string]]::new()
    foreach ($seg in ($joined -split '/')) {
      if ($seg -eq '' -or $seg -eq '.') { continue }
      if ($seg -eq '..') { if ($parts.Count) { $parts.RemoveAt($parts.Count - 1) } } else { $parts.Add($seg) }
    }
    $base = $parts -join '/'
    $hit = @($base, "$base.ts", "$base.js", "$base.mjs", "$base/index.ts", "$base/index.js") | Where-Object { $repo.Files -contains $_ } | Select-Object -First 1
    if ($hit) { $found += $hit }
  }
  return @($found | Select-Object -Unique)
}

$results = foreach ($id in $Entry) {
  $l = Read-Lives $id
  $repo = Get-Repo $l.Project
  $items = if ($l.Items.Count) { @($l.Items | ForEach-Object { Resolve-Item $repo $_ }) } else {
    @([pscustomobject]@{ Item = ($l.Note ?? 'the whole repository'); Kind = 'whole repo'; Path = ''; Hint = $null; Files = $repo.Files }) }
  # Files the entry's own files import that its lives: line doesn't list: a copy would break without them.
  $unlisted = @()
  if ($l.Items.Count) {
    $listed = @($items | ForEach-Object { $_.Files })
    $unlisted = @($listed | ForEach-Object { Get-LocalImports $repo $_ } | Where-Object { $listed -notcontains $_ } | Select-Object -Unique)
  }
  [pscustomobject]@{ Entry = $id; Project = $l.Project; Sha = $repo.Sha; Short = $repo.Short; CommitDate = $repo.CommitDate; Items = $items; Unlisted = $unlisted }
}
$missing = @($results | ForEach-Object { $_.Items } | Where-Object { $_.Kind -eq 'missing' })

if ($Export) {
  foreach ($res in $results) {
    $repo = $repos[$res.Project]
    foreach ($f in (@($res.Items | ForEach-Object { $_.Files }) + $res.Unlisted | Select-Object -Unique)) {
      $dest = Join-Path $Export (Join-Path $res.Project $f)
      New-Item -ItemType Directory -Force -Path (Split-Path $dest -Parent) | Out-Null
      # Bytes, not text: keep line endings and encodings exactly as committed.
      $p = Start-Process git -ArgumentList @('-C', $repo.Dir, 'show', "$($repo.Sha):$f") -NoNewWindow -Wait -PassThru -RedirectStandardOutput $dest
      if ($p.ExitCode) { throw "git show failed for $f in $($res.Project)." }
    }
  }
}

if ($Json) {
  $out = [pscustomobject]@{
    ref = $Ref
    projects = @($repos.Values | ForEach-Object { [pscustomobject]@{ project = $_.Project; dir = $_.Dir; sha = $_.Sha; commitDate = $_.CommitDate; branch = $_.Branch; headIsRef = $_.HeadIsRef; dirty = $_.Dirty; behind = $_.Behind } })
    entries = @($results | ForEach-Object { [pscustomobject]@{ entry = $_.Entry; project = $_.Project; sha = $_.Sha
          items = @($_.Items | ForEach-Object { [pscustomobject]@{ item = $_.Item; kind = $_.Kind; path = $_.Path; hint = $_.Hint; files = @($_.Files) } })
          unlistedImports = @($_.Unlisted) } })
    missing = $missing.Count
  }
  $out | ConvertTo-Json -Depth 6
} elseif ($Tasks) {
  foreach ($res in $results) {
    foreach ($it in $res.Items) {
      switch -Wildcard ($it.Kind) {
        'note' { "- [ ] Follow ``$($res.Entry)``: $($it.Item) (no file to copy)" }
        'missing' { "- [ ] ``$($res.Entry)``: $($it.Path) is missing at $($res.Project)@$($res.Short): fix the entry's lives: line first" }
        default {
          $what = if ($it.Kind -eq 'file') { "``$($it.Path)``" } else { "``$($it.Path)`` ($($it.Files.Count) file$(if ($it.Files.Count -ne 1) { 's' }): $((@($it.Files | ForEach-Object { Split-Path $_ -Leaf }) | Select-Object -First 6) -join ', ')$(if ($it.Files.Count -gt 6) { ', ...' }))" }
          "- [ ] Copy or port $what from $($res.Project)@$($res.Short) (``$($res.Entry)``)"
        }
      }
    }
    foreach ($u in $res.Unlisted) { "- [ ] Copy or port ``$u`` from $($res.Project)@$($res.Short) (imported by ``$($res.Entry)``'s files; not in its lives: line)" }
  }
} else {
  foreach ($repo in $repos.Values) {
    Write-Host "$($repo.Project): $Ref = $($repo.Short) ($($repo.CommitDate)), checkout on $($repo.Branch)$(if (-not $repo.HeadIsRef) { ", HEAD differs from $Ref ($($repo.Behind) behind)" })$(if ($repo.Dirty) { ", $($repo.Dirty) uncommitted change(s)" })"
    if (-not $Fetch) { Write-Host "  (not fetched: pass -Fetch to resolve against the latest $Ref)" }
  }
  foreach ($res in $results) {
    Write-Host ""
    Write-Host "$($res.Entry)  [$($res.Project)@$($res.Short)]"
    foreach ($it in $res.Items) {
      switch -Wildcard ($it.Kind) {
        'note' { Write-Host "  note     $($it.Item)" }
        'missing' { Write-Host "  MISSING  $($it.Path)$(if ($it.Hint) { "  ($($it.Hint))" })" }
        'file' { Write-Host "  file     $($it.Path)$(if ($it.Hint) { "  ($($it.Hint))" })" }
        default { Write-Host "  $($it.Kind.PadRight(8)) $($it.Path)  $($it.Files.Count) file(s)$(if ($it.Hint -and $it.Kind -eq 'dir') { "  ($($it.Hint))" })";$it.Files | ForEach-Object { Write-Host "             $_" } }
      }
    }
    foreach ($u in $res.Unlisted) { Write-Host "  IMPORTED $u  (imported by these files, not in lives:: a helper to copy too, or project code the port replaces)" }
  }
  Write-Host ""
  Write-Host "Provenance for the PR body (the harvest's reused-by lines come from it):"
  foreach ($res in $results) { Write-Host "  - $($res.Entry): from $($res.Project)@$($res.Short) ($($res.CommitDate))" }
  if ($Export) { Write-Host ""; Write-Host "Exported to $Export (read-only copies at the pinned commit)." }
}

$unlistedCount = @($results | ForEach-Object { $_.Unlisted }).Count
if ($unlistedCount -and -not $Json) {
  [Console]::Error.WriteLine("$unlistedCount imported file(s) not in a lives: line (shown as IMPORTED$(if ($Export) { '; exported too' })). Copy each helper too (and add it to the entry), or replace project code in the port.")
}
if ($missing.Count) {
  [Console]::Error.WriteLine("$($missing.Count) lives: path(s) missing at ${Ref}: the entry is out of date. Fix its lives: line in software-factory.")
  exit 2
}

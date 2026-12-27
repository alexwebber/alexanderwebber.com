<#
.SYNOPSIS
  Runs one command with the site's keys as environment variables, for that command only.

  The keys are one file each, C:\keys\site\<NAME>.txt, holding the value and nothing else
  (set-secrets.ps1 writes them). Nothing is printed, and this session's environment is put back
  afterwards, so no other program sees a key.

.EXAMPLE
  cd ingest; ..\scripts\setup\with-keys.ps1 uv run awingest fetch --archive r2
#>
# No param block: every argument, dashes included, belongs to the command.
$ErrorActionPreference = 'Stop'
$folder = 'C:\keys\site'

if (-not $args) { throw 'Name the command to run, e.g. with-keys.ps1 uv run awingest fetch --archive r2' }
$files = @(Get-ChildItem $folder -Filter *.txt -File -ErrorAction SilentlyContinue)
if (-not $files) { throw "No keys in $folder (set-secrets.ps1 writes them)." }

$command, $rest = $args
$before = @{}
$code = 1
try {
    foreach ($file in $files) {
        $before[$file.BaseName] = [Environment]::GetEnvironmentVariable($file.BaseName, 'Process')
        $value = [IO.File]::ReadAllText($file.FullName).Trim()
        [Environment]::SetEnvironmentVariable($file.BaseName, $value, 'Process')
    }
    $value = $null
    & $command @rest
    $code = $LASTEXITCODE
} finally {
    foreach ($name in $before.Keys) { [Environment]::SetEnvironmentVariable($name, $before[$name], 'Process') }
}
exit $code

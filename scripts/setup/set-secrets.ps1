<#
.SYNOPSIS
  Prompts once for each named secret and stores it as a GitHub Actions secret on this repo and,
  unless -NoLocal is given, as a file in C:\keys\site on this PC (for local spike/backfill runs,
  through with-keys.ps1). Values are never echoed or logged.

.EXAMPLE
  .\scripts\setup\set-secrets.ps1 R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET

.EXAMPLE
  .\scripts\setup\set-secrets.ps1 -NoLocal GARMIN_EMAIL GARMIN_PASSWORD
#>
param(
    [switch] $NoLocal,
    [Parameter(Mandatory, ValueFromRemainingArguments)] [string[]] $Names
)
$ErrorActionPreference = 'Stop'
$folder = 'C:\keys\site'
# The folder above it is the one locked to the owner's account, so it is never made here.
if (-not $NoLocal -and -not (Test-Path (Split-Path $folder))) { throw "$(Split-Path $folder) doesn't exist; use -NoLocal, or make it readable by your account only first." }

foreach ($name in $Names) {
    $secure = Read-Host "Paste $name (input hidden)" -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr).Trim()
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
    if (-not $plain) { throw "$name is empty; nothing stored." }

    # --body rather than stdin: Windows PowerShell 5.1 adds a BOM/newline when piping to a native exe.
    gh secret set $name --body $plain
    if ($LASTEXITCODE -ne 0) { throw "gh secret set $name failed." }

    if (-not $NoLocal) {
        New-Item -ItemType Directory -Force $folder | Out-Null
        # WriteAllText writes UTF-8 with no BOM and no line end.
        [IO.File]::WriteAllText((Join-Path $folder "$name.txt"), $plain)
    }
    $plain = $null
    $where = if ($NoLocal) { 'GitHub secret' } else { "GitHub secret + $folder" }
    Write-Host "$name stored ($where)."
}

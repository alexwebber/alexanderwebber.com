`commit-step.ps1` refuses a path with brackets (`tests/fixtures/home-preview/[state].astro`): git and
`Test-Path` read `[...]` as a glob. Pass the folder for now; the fix is `-LiteralPath` and git's
`:(literal)` pathspec in the script. (spec 006, 2026-12-16)

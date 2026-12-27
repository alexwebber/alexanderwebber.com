# 2026-12-27: the site's local keys are files, not environment variables

**Decision (owner, in a question round).** On the owner's PC the site's keys (`INTERVALS_API_KEY`,
`JUSTGIVING_SUBSCRIPTION_KEY`, `R2_*`) move from his Windows user environment to one file each,
`C:\keys\site\<NAME>.txt`, in a folder only his account can read. A local run gets them for that one
command through `scripts/setup/with-keys.ps1`; `scripts/setup/set-secrets.ps1` writes them there. The
GitHub Actions secrets, which every scheduled run uses, don't change.

**Why.** A user environment variable is readable by every program he starts. `R2_*` is also a common
set of names: another project's run on the same PC would have picked up this site's bucket and key
without a word.

This replaces the "user environment variable" in the prerequisites of specs 001 and 002's quickstarts,
which stay as the record of how those features were set up.

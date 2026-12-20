---
name: after-merge
description: After one of this project's PRs merges, check its boxes and checks, follow main's Gate run for the merge commit to the end (deploy included), check the live site, and tidy the local branch. Use whenever a PR is found merged, before pointing the owner at anything live.
---

# After a merge

Follow the house skill `speckit-house-process-after-merge` (read its `SKILL.md`): it runs
`node .specify/extensions/house-process/scripts/node/process/after-merge.mjs <pr> --live=<path>[=<text>] ...`
**in the background**. The site follows `gate.yml` to the end of its deploy job and checks `/` and
`/running/` when no `--live` is given (`process/hooks.ts`).

What is the site's own:

- From Git Bash, prefix `MSYS_NO_PATHCONV=1` (or use PowerShell): Git Bash rewrites `/running/` into
  a Windows path.
- A failed deploy after a green Gate (Cloudflare's upload error 10013, say) heals with the next
  deploy, which the next Refresh makes: say so, and check that it deployed.
- The outcome goes in a file in `decisions/` (its `README.md` says how), carried by the next PR.
  When none is due soon, the record alone is its own PR, which merges itself
  (`/speckit-house-process-self-merge`) once its checks are green.

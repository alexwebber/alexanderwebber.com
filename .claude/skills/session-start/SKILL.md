---
name: session-start
description: Run this project's session-start checks (git, main's commits and workflows, Refresh runs, worktrees, issues, security alerts, PRs with unticked boxes, live freshness, versions, dated triggers, skill candidates) in one report, then act on what it flags. Use at the start of every session, before other work.
---

# Session start

Follow the house skill `speckit-house-process-session-start` (read its `SKILL.md`): it runs
`node .specify/extensions/house-process/scripts/node/process/session-start.mjs` (about 20 s) and
says what to do with each flag. This site's settings and extra sections are in `process/hooks.ts`.

The site's own flags, beside the house ones:

- **Writing on main** (`MAIN CHECK`): a Refresh commit touched `data/writing/`, which only the
  owner's merge may change (spec 005, FR-016). Tell the owner first, as for any main check.
- **Refresh runs** (fewer than 8 in 24 h, or one not green), and a `refresh-trigger-failing` or
  `ingest-failing` issue: as red as a failed workflow on `main`. Open the run
  (`gh run view <id> --log-failed`) and fix it first.
- **Live freshness** (over 6 h): check the latest Refresh run's fetch step.
- **Peers and overrides**: the TypeScript hold stays while `@astrojs/check`'s peer range refuses 7.x;
  the `fflate` override goes once the latest satori pins a fixed one.

A hold, a settled PR (unticked boxes answered elsewhere) or an allowed commit is added or removed in
`process/hooks.ts` (`holds`, `settled`, `mainCommits`), with the decision in `decisions/`.

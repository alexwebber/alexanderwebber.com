---
name: pr-ready
description: The PR routine's checks for the current branch in this project — a private-term search of the diff, commit messages and PR body, the tests for the touched files, a dist/ comparison against the branch's base on main, and the PR's own checks. Use before raising a PR, and again before telling the owner it's ready.
---

# PR ready

Follow the house skill `speckit-house-process-pr-ready` (read its `SKILL.md`): it runs
`node .specify/extensions/house-process/scripts/node/process/pr-ready.mjs` **in the background**. The
site's tests, suites, deploy build and term list are in `process/hooks.ts`.

What is the site's own:

- **The touched files' tests** are `vitest related` (through `scripts/process/vitest.ts`, for the
  drive letter) and ingest's pytest for changed test files and the tests of changed modules, after
  `gen-types`. GitHub runs the full suites on the PR (`tests.yml`, `gate.yml`), so the laptop doesn't
  (owner, 2026-11-24).
- **`--no-build-diff`** for a PR that changes no site code or data (docs, process, ingest-only);
  **`--reuse-build`** if `dist/` is already a deploy build of this commit. The comparison leaves
  `dist/` as a deploy build: rebuild with `SHELL_PREVIEW=1` before screenshots of previews.
- **`--suites` only for what CI can't cover:** a suite the change needs that `tests.yml`'s path
  filters skip, or a red PR check to reproduce here before fixing it (about ten minutes with
  Playwright); `--suites=all` runs every one.
- **Private terms** are in `C:\temp\private-terms.txt` (one per line, outside the repo). Add a term
  whenever the owner shares a private name, place or detail. A subagent barred from `C:\temp` gets
  "Skipped": the main conversation reruns `pr-ready` with the real file before raising the PR, and
  never counts a hand search as the check. In a cloud session the Gate's privacy scan, which has the
  `PRIVATE_TERMS` secret, decides.
- **dist/**: every changed file should be explained by the PR (*How to view it* or a *dist/ against
  main* line). An unexplained change, such as reordered CSS or a new stylesheet file, is checked in
  the built pages before the PR is called ready.

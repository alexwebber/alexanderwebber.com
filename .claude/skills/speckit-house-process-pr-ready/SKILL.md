---
name: speckit-house-process-pr-ready
description: 'Run the PR routine''s checks for the current branch: a private-term search of the diff, file names, commit messages and PR body, the lockfile against main''s, the tests for the touched files (or the whole suites), a comparison of the build output with the branch''s base on main, the project''s own sections, and the PR''s own checks. Use before raising a PR, and again before telling the owner it''s ready.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.pr-ready.md
  version: 0.32.0
user-invocable: true
disable-model-invocation: false
---

# PR ready

The script is the house one; the project's tests, suites, build and term list are set in its
`process/hooks.ts`.

1. Commit everything first: uncommitted changes aren't checked.
2. Run `node .specify/extensions/house-process/scripts/node/process/pr-ready.mjs` **in the
   background**: the build comparison builds the base and the branch (a minute or more). By
   default it runs only the touched files' tests (the hooks' `touchedTests`, else `vitest related`)
   after the hooks' `prepare` steps, and names the suites it leaves to the PR's checks, since the
   PR's checks run the full suites on GitHub. A failing test prints its output's tail: fix it and
   run again.
   - `--no-build-diff` for a PR that changes no built code (docs, process), `--reuse-build` if the
     build output is already this commit's.
   - `--suites` only for what CI can't cover: a suite the change needs that the workflows' path
     filters skip, or a red PR check to reproduce here. It runs the hooks' `suites` that the
     branch's changes call for; `--suites=all` runs every one.
3. **Private terms**: the list is outside the repo (the hooks' `privateTerms.file`, or
   `PRIVATE_TERMS_FILE`, or the `PRIVATE_TERMS` variable). A match prints its place and the term's
   number, never the term. Remove every match before pushing, rewording a commit message too if it
   matched. Add a term to the list whenever the owner shares a private name, place or detail.
   A missing list fails the run, except in a cloud session (no secrets there, by design), where the
   CI check the hooks name (`privateTerms.ciCheck`) decides once the PR is open. A subagent without
   the list says so in its report, and the main conversation reruns this with it before pushing.
4. **Lockfile**: an entry removed or changed, not only added, is flagged. Say why in the PR (an
   upgrade), or rebuild from main's lockfile.
5. **Build output**: say what changed in the PR body. Every changed file should be explained by
   the PR; an unexplained change is looked into before the PR is called ready.
6. After the PR is open, run it again with `--no-build-diff` until the **PR checks** section is
   green (every check, not just the required ones), then tell the owner the PR is ready. With no
   PR yet it says "no PR checks yet", never "checks green".
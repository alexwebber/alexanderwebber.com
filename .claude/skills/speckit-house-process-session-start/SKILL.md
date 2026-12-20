---
name: speckit-house-process-session-start
description: Run the project's session-start checks in one report (git, main's commits and workflows, worktrees, issues, security alerts, PRs with unticked boxes, versions, dated triggers, skill candidates, and the project's own sections), then act on what it flags. Use at the start of every session, before other work, on a laptop or in a cloud session.
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.session-start.md
  version: 0.31.0
user-invocable: true
disable-model-invocation: false
---

# Session start

The script is the house one, the same in every project; what belongs to one project (its core
packages, holds, settled PRs, extra sections) is in its `process/hooks.ts` (the template is
`.specify/extensions/house-process/templates/process/hooks.ts`).

1. Run `node .specify/extensions/house-process/scripts/node/process/session-start.mjs` (about
   20 s). It needs Node 22.18 or later, `git` and `gh`, and nothing else: GitHub is read over REST,
   so it works in a cloud session too. Lines starting with `!` need action. If it says main was
   fast-forwarded and `PROJECT_MEMORY.md` changed, re-read its *Next session* block first.
   If it fails at once with `ERR_MODULE_NOT_FOUND`, the hooks import something `node_modules`
   lacks: run `npm ci` once and rerun.
2. Act on the flags, in this order:
   - **MAIN CHECK**: a commit reached `main` without a PR. Tell the owner first; any wanted change
     goes through a PR (nothing is rewritten on `main`).
   - **A red workflow on `main`**: open the run and fix it first.
   - **A secret-scanning alert**: raise it with the owner at once. Other alerts: fix what affects
     the project in a PR, and dismiss the rest with a reason.
   - **A merged PR with unticked boxes**: if a file in `decisions/` already records the owner's
     answer, add the PR to `settled` in the hooks so it stops flagging. Otherwise ask the owner
     before building on it.
   - **A merged worktree**: remove it (`git worktree remove`) once `git cherry origin/main
     <branch>` shows no `+`; look first if it has uncommitted changes. A worktree with no commits
     of its own is new: a side-by-side session may be using it.
   - **Versions**: adopt new core releases and security fixes in a PR, and skip routine bumps (say
     so in one line). A hold shown with its reason stays until the reason ends; then remove it
     from `holds` in the hooks.
   - **Due triggers**: do them in this session if small, or tell the owner they're next. Remove a
     done trigger from `process/triggers.yaml` in the same PR, and record the outcome in
     `decisions/`.
   - **Skill candidates with a `next`**: if this session's work is that `next`, build the skill
     first (or say it's next).
   - **The project's own sections**: as their lines say.
3. Read the follow-ups in *Next session* and fold them into what you tell the owner.
4. Report to the owner in a few lines: what was flagged and what you did, then the session's
   planned work. Don't paste the whole report.

In a cloud session, the security alerts say "not available in a cloud session" and the version
check says "not available here" until it is in Node: mention it in one line, and leave those
checks to the next laptop session.
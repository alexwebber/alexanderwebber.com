---
name: speckit-house-process-scaffold-memory
description: Create PROJECT_MEMORY.md, BACKLOG.md, CLAUDE.md, decisions/README.md, upstream-candidates/README.md and process/hooks.ts from the house templates if they do not already exist
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.scaffold-memory.md
  version: 0.30.0
user-invocable: true
disable-model-invocation: false
---

# Scaffold House Process Files

Create the house-style process files at the repository root, if they don't already exist.

## Behavior

1. **`PROJECT_MEMORY.md`** — the in-repo handoff, working norms and lessons, which survive
   conversation compaction/resets. If it does not already exist at the repository root, copy
   `.specify/extensions/house-process/templates/PROJECT_MEMORY.md` there, then replace its
   `[PROJECT_NAME]`-style placeholders with real content derived from the constitution you just
   ratified (and from the surrounding conversation, if it has more context than the constitution
   alone captures). Keep the file's section structure (Vision, Phasing, Working norms, Decisions
   log, Upstream candidates, Open questions) intact — delete a section only if it genuinely doesn't apply, per the
   template's own inline guidance.

2. **`BACKLOG.md`** — a flat list of deferred/future work, kept separate from the decisions log
   so historical decisions and forward-looking todos don't get mixed together. If it does not
   already exist, copy `.specify/extensions/house-process/templates/BACKLOG.md` there as-is.

3. **`decisions/README.md`** — the decisions log is one file per decision in `decisions/`, so
   no session loads the whole history and parallel PRs don't conflict over it. If the folder has
   no `README.md`, copy `.specify/extensions/house-process/templates/decisions/README.md` there.
   A project that already keeps a log (a `DECISIONS.md`, or a *Decisions log* section with
   entries) keeps it as a frozen archive: new decisions go to `decisions/` from then on, and the
   old log gets one line at its top saying so.

   **`upstream-candidates/README.md`** works the same way: lessons are one file each, so
   parallel PRs don't conflict over an appended list. If the folder has no `README.md`, copy
   `.specify/extensions/house-process/templates/upstream-candidates/README.md` there. A project
   whose *Upstream candidates* section still holds entries moves each to a file of its own once
   (named by the entry's date), and the section becomes the template's pointer.

4. **`CLAUDE.md`** — the file Claude Code loads automatically at the start of every session
   (`PROJECT_MEMORY.md` is *not* auto-loaded on its own). If it does not already exist, copy
   `.specify/extensions/house-process/templates/CLAUDE.md` there and replace `[PROJECT_NAME]`.
   If it already exists but does not import `@PROJECT_MEMORY.md`, do not rewrite it — offer to
   append the import lines from the template instead, and only append if the user agrees.

5. **`process/hooks.ts`** — the project's settings for the house process scripts (session-start,
   pr-ready, after-merge: the commands of the same names). If it does not already exist, copy
   `.specify/extensions/house-process/templates/process/hooks.ts` there, then fill in what is
   known now (the core packages, the build and its output folder, the test suites, the live
   address) and delete the keys that don't apply. Its `satisfies Hooks` types every function from
   the extension's `hooks.d.ts`: make sure the project's type check covers `process/` (the
   `include` of the tsconfig its scripts use). A project with its own copies of these scripts
   (`.specify/extensions/house-process/scripts/process/`) moves what is its own into the hooks and removes the copies in one PR.

6. If any file **already exists**, do not overwrite it (beyond the opt-in `CLAUDE.md` import
   append above) — report that it was left untouched
   and skip that file. This command must be safe to invoke on an existing project.

7. This command does not require Git and does not touch any other file. After running, tell the
   user which file(s) were created (or already existed), and remind them these are plain project
   files, not a Spec Kit artifact — they (or their coding agent) update them by hand as decisions
   get made, the same way `github.com/alexwebber/agents` does it. The Working norms section carries
   house defaults — prompt the user to keep, adapt or delete each one for this project.
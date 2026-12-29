---
name: speckit-house-process-self-merge
description: 'Merge a record PR without the owner''s click: one that only adds a decision file or adds or removes lessons in upstream-candidates/, once all its checks are green, labelled self-merged. Refuses anything else, which waits for the owner. Use when the session raised such a PR (an after-merge record, a lesson, a harvest''s removals), instead of leaving it in the owner''s queue.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.self-merge.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Merge a record PR

Rung 1 of the autonomy ladder, for records only: a PR that changes nothing but the project's
records merges itself, so the owner's queue holds only what needs their judgement. The script checks
the category and the checks. It isn't a judgement the agent makes.

1. **Raise records as their own PR when nothing else is going.** One after-merge record, one lesson,
   or a harvest's removals: on a branch from `origin/main`, with `/pr-ready` run as usual. Records
   that ride in a code PR wait with it.
2. **Run** `node .specify/extensions/house-process/scripts/node/process/self-merge.mjs <pr>`, in the
   background if its checks have just started: it waits up to 20 minutes (`--wait=<minutes>`) for
   them. `--check` says what it would do and changes nothing.
3. **Act on what it prints:**
   - `SELF-MERGED`: done. session-start lists it for a week, so the owner sees it in their next review.
     Tidy the local branch and worktree as after a merge (a worktree's `node_modules` junction is
     removed first: tips-windows-cloud). A record PR needs no after-merge record
     of its own: session-start's check of main's workflows catches a red Gate.
   - `NOT A RECORD PR`: it waits for the owner like any PR. Each line says why: a file outside the
     records, an unticked box, a check not green, a label. Don't reshape a PR to get it through: a
     box or a check that keeps it is the owner's to see.
   - `SELF-MERGE FAILED`: leave it for the owner, and say so in the hand-off.

What counts as a record is in `lib.mjs` (`RECORD_PATHS`): a new file in `decisions/` (never an edit
to another's), and a lesson added to or removed from `upstream-candidates/`. The folders'
`README.md` files are rules, so they never count. A project widens or narrows this with
`selfMerge.paths` in `process/hooks.ts`, or turns it off with `selfMerge: { off: true }`. Each change
to those rules is the owner's, in a PR they merge.

Never self-merge a background run's PR (labelled `background`): a start gate counts the owner's
acceptance of those as raised, and the script refuses them. A draft slice (`draft-slice`) is refused
too.
---
name: speckit-house-process-after-merge
description: 'After one of the project''s PRs merges: check its boxes and its checks, follow the workflows run for the merge commit on main to the end (the Gate, and a deploy after it), check the live pages, run the project''s own sections, and tidy the merged local branches. Use whenever a PR is found merged, before pointing the owner at anything live.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.after-merge.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# After a merge

The script is the house one; the workflows to follow, the live address and the project's own live
checks are set in its `process/hooks.ts`.

1. Run `node .specify/extensions/house-process/scripts/node/process/after-merge.mjs <pr>
   --live=<path>[=<text>] ...` **in the background**: it waits for main's workflows for the merge
   commit, which takes several minutes.
   - Give a `--live` for each page the PR changed (from its *How to view it* section), with
     `=<text>` a phrase the change put on the page. Without `--live` it checks the hooks'
     `live.paths`.
   - `--timeout=<minutes>` (default 30) limits the wait.
   - From Git Bash, prefix `MSYS_NO_PATHCONV=1` (or use PowerShell): Git Bash rewrites `/path/`
     into a Windows path, and the script refuses it.
2. When it finishes, act on each `!` line:
   - **Unticked boxes**: ask the owner now, as one quick question with the recommended option
     first (an unticked box has usually meant "as recommended"), or record that they answered
     elsewhere; the record settles it for the next session-start.
   - **A worktree to remove**: one whose `node_modules` is a junction to the main checkout's has
     the junction removed first (tips-windows-cloud).
   - **The PR's checks or a workflow weren't green**: find out why from the run's failed log. A
     failed deploy after a green Gate may heal with the next deploy: say so, and check that it did.
   - **A live page doesn't answer as expected**: a real fault until shown otherwise. Check the
     deploy's log and the page itself.
   - **Kept local branches** (new, or with commits not on main): look at each; delete one only if
     its work is abandoned or merged another way, and ask the owner if unsure.
3. Record the outcome as a file in `decisions/` (merged, boxes, workflows green, live checks), and
   update *Next session* in `PROJECT_MEMORY.md` if the PR changed what's next. Those edits go in
   the next PR. When none is due soon, the record alone is its own PR, which merges itself
   (`/speckit-house-process-self-merge`) once its checks are green.
4. Only then tell the owner it's live, with the *How to view it* URLs.
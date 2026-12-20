A worktree made for a records-only PR spent over 10 minutes in `npm ci` before pr-ready could run. A
junction to the main checkout's `node_modules` (same base commit, no lockfile change) let pr-ready
finish in 2 s. Meanwhile a parallel session emptied the worktree: it had reused the path of the
just-merged #219 worktree, which that session's start report had flagged as merged. Give each worktree
a name of its own, never a merged one's, and link `node_modules` when the lockfile is unchanged.
(#219's after-merge record, 2026-12-20)

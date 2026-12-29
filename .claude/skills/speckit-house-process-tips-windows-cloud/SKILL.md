---
name: speckit-house-process-tips-windows-cloud
description: 'Agent tips for Windows and cloud test environments: symlinks and junctions, running bins with node not npx, Playwright''s webServer from Git Bash, sharp''s file cache, MSYS_NO_PATHCONV paths, removing worktrees and junctions, watchers that outlive the editor, the Node version and shell a local test run needs, ln -s in Git Bash, and cloud sessions (set-up hooks, no pwsh, browser builds, pushing only to their own branch), Vitest failing on a lower-case drive letter or with Git Bash''s ''config'' error, and npm ci''s ENOTEMPTY from an install still running; and removing a worktree from the main checkout, Vitest caches after a worker crash, claude.exe left running by closed sessions. Read before writing cross-platform scripts or test helpers, or running suites on Windows or in a cloud session.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-windows-cloud.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Windows and cloud test environments

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **Symlinks need a privilege on Windows** (WinError 1314). Test helpers should fall back to a
  directory junction (`_winapi.CreateJunction`; Node `symlinkSync(..., 'junction')`). When a
  project alternates between cloud and local sessions, run the full suites locally on return.
- **Run a package's bin with `node`, not `npx`,** in cross-platform Node scripts.
  `spawn('npx', ...)` fails with ENOENT on Windows, and `shell: true` splits quoted arguments
  and makes `child.kill()` stop the shell rather than the server.
- **Playwright's `webServer` from the agent's Git Bash tool is unreliable.** It once failed to
  start from Git Bash (exit code 3221226505) where PowerShell worked, and later started fine from
  Bash (Playwright 1.64.1, 174 passed). If it exits early from Bash, run it from PowerShell.
- **Call `sharp.cache(false)` in tests that write images to temp folders.** sharp's file cache
  keeps the files open on Windows, so the temp folder can't be deleted (EPERM). For a read-only
  check in a process that later deletes the file, pass `readFileSync(path)`, not the path: the
  cache (up to 20 files) holds a path open until the process exits, and retries don't help.
- **With `MSYS_NO_PATHCONV=1`, pass Windows-style `C:/...` paths.** Turning conversion off (to
  pass URL paths like `/running/...` to node) also stops `/c/Users/...` being converted, so node
  resolved it to `C:\c\Users\...` and a script wrote into a stray `C:\c\` tree.
- **`git worktree remove --force` can fail with "Permission denied" yet unregister the
  worktree.** PowerShell's `Remove-Item -Recurse -Force` on the literal path, alone in its call,
  removes the rest. Remove a worktree from the main checkout, never from a shell inside it:
  Windows refuses with "Permission denied".
- **To remove a scratch folder holding a junction, delete the junction first** with
  `cmd /c rmdir`: a recursive delete could reach the junction's target. The same holds for a
  worktree whose `node_modules` is a junction to the main checkout's: `cmd /c rmdir
  <worktree>\node_modules` before `git worktree remove`, and leave the folder first, or the delete
  fails with "Permission denied" after git has already unregistered the worktree.
- **A watcher that must outlive the editor starts through WMI** (`Invoke-CimMethod Win32_Process
  Create`). `Start-Process` from the agent's shell sits in VS Code's process tree and may be
  killed with it. A watcher waiting for VS Code to close can wait forever: its `Code` processes
  had run for weeks, through window closes and reopens. Ask the owner to quit with File > Exit,
  and check that no `Code` process remains.
- **Set up cloud sessions with a SessionStart hook committed to the repo** (gated on
  `CLAUDE_CODE_REMOTE`, installs gated on lockfile hashes) rather than the environment's setup
  script: it's versioned and reviewed in a PR, and needs no settings screen. Only the network
  allowlist still needs the owner.
- **A cloud image may have no `pwsh`,** so a project on Spec Kit's `ps` scripts can't run its
  prerequisite checks there. Move it to the `sh` ones (software-factory's `upgrade-speckit.mjs
  --script sh`), which also run on Windows through Git Bash; until then, take the feature folder from
  `.specify/feature.json`. Not the `py` ones for a project used on both: `specify init` writes the
  Python command it finds on that machine (`python` on one, `python3` on another) into the skills.
- **A `.sh` file made on Windows needs two things to run elsewhere:** LF line endings (`*.sh text
  eol=lf` in `.gitattributes`, since `core.autocrlf` checks it out with CRLF) and its executable bit
  (`git update-index --chmod=+x`, since git on Windows records none).
- **Name a temp folder uniquely, never by the time.** Two upgrades started in the same second shared
  a backup folder named to the second, and one project was given the other's constitution. Use
  `mkdtemp`.
- **A cloud image's preinstalled Chromium may not match the project's Playwright.** Build 1243
  was installed where Playwright 1.64.1 wanted 1248; symlinking `/opt/pw-browsers/chromium*-1248`
  to the 1243 folders ran the whole suite without `playwright install`.
- **A cloud session may push only to its own branch,** so PR screenshots can't use a side branch:
  add them in one commit, link them by that SHA, and remove them in the next. Convert to WebP
  first (1.6 MB of PNG became 420 KB).
- **A local test run is only evidence under the project's Node and a shell that works.** vitest
  failed at load in every suite under a newer Node than `.nvmrc`'s, on unmodified `main` too (a
  week later it loaded again), and from Git Bash ("failed to find the runner") where PowerShell
  passed. Without a version manager, `npx -y -p node@<major> node node_modules/vitest/vitest.mjs
  run` runs `.nvmrc`'s major; either way, the PR's check on `.nvmrc`'s Node decides. On a slow
  machine a full parallel run can trip the default test timeout in slow tests: rerun the failed
  files with `--no-file-parallelism --testTimeout=60000` before calling a failure real
  (alexanderwebber.com).
- **Git Bash's `ln -s` copies a directory instead of linking it,** so don't link `node_modules`
  into a worktree that way: run `npm ci` there, or make a junction (`cmd /c mklink /J`).
- **Vitest's "failed to find the runner" on every file comes from a lower-case drive letter** in
  the working directory (`c:\Projects\...`, which Git Bash's `cd /c/...` gives). Run from
  `C:\Projects\...` (`cd C:/Projects/...` in Git Bash, or PowerShell) (alexanderwebber.com).
- **From Git Bash, a Node-pool Vitest project failed at load with "Cannot read properties of
  undefined (reading 'config')"** while the Workers-pool projects ran. PowerShell ran all of
  them: treat it like "failed to find the runner" above (family-admin).
- **`npm ci` failing with ENOTEMPTY on a different folder each try means an earlier npm is
  still running,** and each retry races it. List `node` processes with their command lines
  (`Get-CimInstance Win32_Process`), wait for that one to exit, then install once. A shared
  checkout left behind several merges needs `npm ci` before its scripts run (they fail with
  `ERR_MODULE_NOT_FOUND`) (family-admin).
- **After a Vitest worker crash (exit code 3221226505), every later run can fail in every file**
  with "Cannot read properties of undefined (reading 'config')" at the first `describe`, with no
  code changed: the crash left `node_modules/.vitest-cache`, `.vite` and `.vite-temp` corrupt.
  Delete the three folders before reading the code (Vitest 5.1.2).
- **Closing or archiving a Claude Code session in VS Code leaves its `claude.exe` running**
  (Claude Code #90712, closed as not planned). With one session per concern, two dozen held about
  2.4 GB after four days. Have session start count them and give the owner the command to end the
  idle ones: auto mode won't let the agent end them.
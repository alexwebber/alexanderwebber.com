---
name: speckit-house-process-tips-shell
description: 'Agent tips for shell commands and processes: stopping servers safely (stop-dev-server.ps1 for wrangler, vite and astro), workspace members'' bins, heredocs and backslashes, reading test output, Git Bash path rewriting, sed and node -e on Windows, generator reruns under autocrlf, User-Agents and re-reading settings, PowerShell 5.1''s trailing backslashes, byte-order marks and CRLF splices, wait loops without jq, lists passed through pwsh -File, $ patterns in String.replace, Node 24 reading stdin as TypeScript, commands that background themselves, Node''s floor for running .ts files, and backslash-f in Windows paths; and Write or Edit in place of heredocs, execFileSync''s maxBuffer, .NET file calls ignoring Set-Location. Read before starting or stopping a long-running process, writing files from a shell, or scripting gh.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-shell.md
  version: 0.31.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Shell and processes

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **Never `pkill -f` from an agent shell.** The pattern is part of the agent's own command line,
  so it can match and kill the agent's shell (exit 144), even with a specific pattern like
  `'astro preview --port 4321'` (alexanderwebber.com). Keep the PID from when the process was
  started, or find it by port (`ss -ltnp`, `Get-NetTCPConnection`), and kill that.
- **Always give `cat >` a heredoc or a source file.** With no input it waits on stdin until the
  call times out.
- **Filter a test run's output for its summary lines** (`passed|failed|flaky|skipped`), never a
  bare `tail`. `tail -12` once showed the end of a failure list plus the "passed" count, and 28
  failures were read as passes.
- **One preview or dev server at a time.** Stop your own before running end-to-end tests, or
  Playwright's `webServer` can fail to start.
- **Stop a dev server with `stop-dev-server.ps1 -Port <port>`** (`pwsh
  .specify/extensions/house-process/scripts/powershell/stop-dev-server.ps1`). `wrangler dev` is
  two `node` processes over two `workerd` processes and an `esbuild` service; stopping only the
  one holding the port leaves the rest running or restarting it. The script finds the
  listener, checks it is a dev server, and stops it with its `node` parents and everything
  under them, never a shell or its own ancestors, and it refuses a port something else holds.
  Done by hand five times in one project before it existed.
- **An npm workspace member's bins can stay in its own folder.** A member's own dev
  dependencies `vite` and `svelte-kit` landed in its `node_modules/.bin`, not the root's
  (npm 11.12.1). Run them from the member (`npm run -w <member> <script>`, or `node` on the
  member's bin path).
- **Check the branch before committing** (`git rev-parse --abbrev-ref HEAD`), especially after a
  session handoff: another session may have switched the shared checkout.
- **Send a descriptive User-Agent from scripts and ingest clients.** Cloudflare-fronted APIs
  answered Python `urllib`'s default with a 403 HTML challenge. A 403 with an HTML body is a bot
  block, not an auth failure.
- **Write anything holding backslashes with the Write or Edit tool**, not a heredoc. The Bash
  tool turned `\\n` inside a quoted heredoc into `\n`, so Python string edits written that way
  put real newlines into a test file and broke it, and `C:\\temp` in a small inline script
  became a tab (alexanderwebber.com).
- **`sed -i` across a glob marks untouched files as modified on Windows with autocrlf.** It
  rewrites their line endings, so target only the files that match.
- **Git Bash rewrites a leading `/`:** `gh api /repos/...` becomes
  `C:/Program Files/Git/repos/...`. Write `gh api repos/...`, and pass native tools Windows-style
  paths (`cygpath -m`). The same happens to an argument like `--path=/some/page/`: prefix the
  command with `MSYS_NO_PATHCONV=1`.
- **Git Bash doesn't pass an IANA `TZ` through to Node** on Windows (`TZ=Pacific/Kiritimati node
  ...` runs in local time). To run tests in another time zone, set `$env:TZ` in PowerShell
  (alexanderwebber.com).
- **Re-read a setting after setting it.** `gh api -X PUT
  .../actions/permissions/fork-pr-contributor-approval -f approval_policy=...` answered 204 and
  changed nothing; the same body sent as JSON with `--input -` worked.
- **`python -I` also ignores user site-packages.** Isolated mode drops modules installed with
  `pip install --user` (PyYAML here). A script in a folder you created yourself doesn't need it.
- **PowerShell 5.1 mangles quotes in native arguments.** It strips embedded double quotes, so
  `python -c` with quotes fails, and a `gh --jq` expression containing `\(...)` loses its quotes
  (`gh` reports "unknown command"). Run those through Bash, or use a script file.
- **Write long Python scripts to a file, not `python - <<'EOF'`.** A long heredoc through the Bash
  tool failed with "unexpected EOF while looking for matching quote".
- **Keep `Remove-Item` out of chained PowerShell commands.** On a variable-built scratchpad path
  it was refused as a "system path", which rejected the whole call.
- **`sed -i` with `$(` or `|` in its pattern can silently not match** in Git Bash, while the file
  shows as modified with an empty diff (line endings). Use the Edit tool or a script file.
- **On a `core.autocrlf` checkout, normalise line endings before a scripted edit,** and expect a
  generator's LF output to show as modified until `git add`. After rerunning a generator, check
  `git diff --ignore-cr-at-eol --stat` first: it lists only the files whose content changed.
- **`node -e` scripts with nested quotes and backticks fail under Git Bash.** Write the script to a
  file in the scratchpad and run that.
- **PowerShell 5.1's `Invoke-WebRequest` shows a UTF-8 `£` as `Â£`,** so a text pattern misses it
  and looks like a site bug. Check bytes, or use `curl`.
- **Retry a live-site check before calling the site down.** Node's `fetch` failed twice ("fetch
  failed") right after a long `gh` wait, while curl, and Node moments later, got 200. Retry a few
  times, about 10 s apart, and print the cause's code if all fail.
- **In Windows PowerShell 5.1 a native argument that ends in a backslash eats its closing
  quote:** `gh issue create --title '...\'` failed. Don't end a title or path argument with `\`.
- **Do text surgery on repo files in a small node script that detects the line ending.** In
  PowerShell 5.1, ``String.IndexOf("`n`n")`` on a CRLF file returns -1 and the splice then fails.
  Through Git Bash, a quoted heredoc fed to `python -` still turned `\\n` into real newlines, and
  `node -e "..."` broke on backticks and `$`. Write the script to a scratch file with the editor
  and run that file.
- **PowerShell 5.1 and UTF-8.** `Set-Content -Encoding utf8` writes a byte-order mark, which
  became the first character of a commit subject: write message files with
  `[IO.File]::WriteAllText($f, $text, (New-Object Text.UTF8Encoding $false))`. `Get-Content`
  reads UTF-8 without a BOM as ANSI, so a correct file shows `Â£` or `Â·`. Check for mojibake
  with node or `git grep -P 'Â'`, not PowerShell's display, before text is marked approved.
- **`gh ... | node` in PowerShell 5.1 puts a byte-order mark in front of the JSON.** Call `gh`
  from the node script (`execFileSync`) instead.
- **`jq` may not be installed in Git Bash,** and a wait loop built on it failed silently on every
  poll. Use `gh ... --json ... --jq`, and make a wait loop fail loudly when its command errors
  (alexanderwebber.com).
- **`pwsh file.ps1 -Paths a,b` passes the list as one string, `"a,b"`.** `-File` doesn't parse
  PowerShell arrays, so a `[string[]]` parameter gets a single item and a path check fails on it.
  A script taking a list splits each item on commas (`$_ -split ','`) so both call styles work.
- **`String.prototype.replace` with a string replacement expands `` $` ``, `$'` and `$&`.** A
  scripted edit whose new text held a template literal ending in `$` spliced half a file into
  itself. Pass a function as the replacement (alexanderwebber.com).
- **Node 24 evaluates `node -` (stdin) as TypeScript,** and a RegExp built there from a template
  literal with `\[` matched nothing. Write a scripted edit to a `.cjs` file with the Write tool,
  and prefer `indexOf` to a regex built from a string (alexanderwebber.com).
- **A background command that wraps its own `&` returns at once,** so the task looks finished
  while the work runs on. Watch its log, not the task (alexanderwebber.com).
- **`node .specify/extensions/house-process/scripts/x.ts` with no flag needs Node 22.18+,** above SvelteKit 3's 22.17 floor. Set
  `engines` to match (family-admin).
- **`\f` in a Windows path becomes a form feed.** A path with a backslash before `f`, written
  inside a non-raw Python string or a sed replacement, silently became a form feed. Write such
  paths with `chr(92)` or a raw string, then grep the file for them (family-admin).
- **Parse every YAML file after a scripted edit.** A splice script that trimmed its markers doubled the indentation of the lines it replaced, and only a parse (`yaml.safe_load`) caught it. Run the parse as the last step of the script.
- **Some Windows upgrade commands wait on a UAC prompt and print nothing** (`winget upgrade --silent`, `git update-git-for-windows -y`), and the agent can't see the prompt. Run them in the background and tell the owner to approve the prompt as they start, not after the tool times out.
- **Write and append files with the Write or Edit tool, one file per call,** not heredocs in
  Bash. Several files written by one call, a heredoc each, were cut off part-way with only a
  warning, and a `cat >> file <<'EOF'` append was refused by Claude Code's safety check with
  nobody there to approve it. Check line counts after any scripted write.
- **`execFileSync` stops at 1 MB of output by default,** and one page of 100 PRs from `gh api` is
  several MB: it fails with `spawnSync gh ENOBUFS`, which reads like a network fault. Give scripts
  that read `gh api` a `maxBuffer` of 64 MB, or narrow the output with `--jq`.
- **PowerShell's .NET file calls ignore `Set-Location`.** `[IO.File]::WriteAllText` resolves a
  relative path against the process's folder, so a write meant for a worktree landed in the main
  checkout. Use the Edit tool or an absolute path (`Join-Path (Get-Location) $p`), and check
  `git status` in every checkout the session touched.
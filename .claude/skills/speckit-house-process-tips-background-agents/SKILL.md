---
name: speckit-house-process-tips-background-agents
description: 'Agent tips for background agents (scheduled or event-fired cloud runs nobody is present for): what a cloud session loads, the owner''s rights a run holds, the procedure read from main, a log line per run, notifications of the owner''s own activity, markers on process comments, standing jobs, the lesson harvest through a pick issue, claims, webhook triggers, --bare and OAuth, claude-code-action''s token, Linux tool sets, and drift checks that check only what drifts; and the trigger-context message, bursts racing a shared cap, timing rules in scripts, reading a task''s stored config, one-off cloud runs. Read before designing, changing or reviewing a scheduled or background agent.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-background-agents.md
  version: 0.32.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Background agents

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here. These come from a private
control-tower project that has run a daily and an event-fired cloud task since 2026-11-16.

- **A cloud session loads the repository's `CLAUDE.md`, not the owner's global one,** so a repo
  meant for cloud or scheduled agents carries its working norms itself. There, `gh pr` and
  `gh issue` fail (use `gh api` or the built-in GitHub tools), and `gh auth status` reports an
  invalid token while `gh api` works: never use it as a check.
- **A run acts as the owner, with their rights on every attached repository.** A task's
  allowed-tools list doesn't remove the built-in GitHub tools, merge and push among them, so "read
  only" and "never merge" are prompt rules. The check that catches a breach matters more than the
  wording: a script, run at every start, that every commit on `main` is a PR merge.
- **Keep the procedure in the repository and only the hard rules in the task's prompt.** Each run
  reads its steps from protected `main`, so a merged PR changes what runs do with no task update,
  and an unmerged branch can't.
- **Every run ends with one fixed-format line on a log issue** (`RESULT done: ...`,
  `RESULT nothing-unblocked`, `RESULT cap: ...`). Scheduled tasks have no daily cap, and a run
  refused at the plan's limit leaves no other trace, so a script reading these lines can count
  cap stops and spot a slot with no run. Test such a script at its window's edges.
- **GitHub doesn't notify a user of their own activity,** and a run acts under the owner's
  account: its PRs and issues arrive silently unless the owner's "Your own updates" email setting
  is on. Decide how the owner hears about output before going live.
- **Give process comments a fixed first word** (`Chase`, `RESULT`). Everything a run does carries
  the owner's login, so the agent's comments and the owner's replies can't be told apart by
  author. Base a "don't repeat it" check on the act (any comment starting `Chase`), not on who did
  it: a rule keyed on the run's own marker would have repeated a local session's chase hours
  later.
- **Give runs standing jobs that don't depend on a workstream being active:** chasing the owner's
  overdue issues, a weekly lesson harvest, a weekly version check. A week of runs keyed on stream
  status found nothing to do while issues went overdue and lessons piled up. Review the first week
  for work *not* picked up, not only for wrong picks, and rank the weekly jobs above routine stream
  work so they can't starve.
- **The lesson harvest runs in two halves.** First an issue listing each candidate with its
  destination and the exact text, written for any project; the owner replies with picks and closes
  it, so nothing reaches the shared repo that they haven't read word for word. The close fires the
  second half: the PR with the approved text, and one clearing the settled candidates.
- **A claim on work is a branch holding commits not on `main`.** "A branch named for the stream
  exists" broke as soon as merged branches stayed on the remote, and a branch can hold a commit
  that reached `main` as a copy. Count only branches where `git cherry origin/main <branch>` shows
  a `+`, delete head branches on merge, and have the start script print the claims.
- **Attaching a GitHub event to a scheduled task:** the task API's `create_webhook_trigger` takes
  `routine_trigger_id`, `source: github`, `hook_type: app`, `scope_id: <owner>/<repo>` and
  `events: ["issues.closed"]`. The body isn't documented and was found from the validation errors.
  A run fired by an event gets a second message, `<github-trigger-context>`, naming the event and
  the issue: read what the trigger hands a run before assuming it can't know what started it.
- **Runs started by one burst of events race a shared cap.** Several issues closed at once start
  their runs together; each counts the day's outputs before the others have produced anything,
  and all pass. Let them pick one of themselves by a rule each applies alike: the run for the
  burst's first event works, the rest log and stop.
- **A rule that turns on times, counts or windows is a script, not a judgement.** Five of six
  runs applied "closes within 2 minutes of each other are one burst" correctly; one called a
  114-second gap "more than 2 minutes" and worked. Give such a rule a small script that prints the
  verdict, and have the steps say to run it.
- **Read a task's stored configuration back before planning around it,** not the notes made when
  it was set up: a cron the notes called UTC was stored with `CRON_TZ=Europe/London`, so a planned
  shift for the clock change would have moved the run an hour early.
- **A one-off cloud run** (an audit, a check) is a scheduled task created with a far-off cron,
  fired with `run`, then disabled; `run` still fires a disabled task, so a second run is an
  `update` of the message and another `run`. Its output can't be read back in full: `get_run_log`
  cuts every message at about 1,000 characters, and the cloud-session reader doesn't open a
  task's sessions. Have the run write its report to a PR or an issue.
- **Claude Code's `--bare` never reads OAuth credentials,** so a locked-down CI run on a
  subscription token can't use it. Isolate the run instead (a fresh working folder, an empty
  `HOME`) and check the session's init event for its tools and MCP servers (alexanderwebber.com).
- **`anthropics/claude-code-action` always arms the agent with a GitHub token and git tooling.**
  For an agent that must hold no token, call the CLI directly in a job with `permissions: {}`
  (alexanderwebber.com).
- **On Linux, Claude Code's default tool set left out Glob and Grep** (found in a plan's
  research): name them in `--tools`, or a file-only agent has no search (alexanderwebber.com).
- **When a schedule is added to catch drift, ask what actually drifts and check only that.** A
  costing put a weekly AI eval run on the owner's plan to catch changes to rules that need no AI
  to check (alexanderwebber.com).
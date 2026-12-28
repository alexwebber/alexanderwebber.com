# Contract: the pipeline

The private repository's workflows. Every job with no AI is a fixed script; the one job with an agent in it has
no token, no shell and no web (research.md R10, R11). Actions are pinned by commit SHA.

## Workflows

| Workflow | When | Jobs |
|---|---|---|
| `fetch.yml` | Daily 05:17 UTC; by hand | `fetch` (contents: write; issues: write; `store-writes`): fetch, commit to `main`, update *Fetch health* (research.md R12), then the daily audit of open Writing PRs in the site repository (below) |
| `draft.yml` | Friday 04:40 UTC, again 06:40 UTC (skips if this week's draft exists); by hand with an optional `date` and `exclude` | `fetch`, `prepare`, `draft`, `open` (below) |
| `watchdog.yml` | Daily 08:10 UTC; by hand | `check` (contents: read; issues: write): *The watchdog's issues*, below (FR-019, SC-008, SC-009) |
| `hand-in.yml` | An issue opened with the `hand-in` label | `store` (contents: write; issues: write; `store-writes`) |
| `review.yml` (slice 3) | First Monday of the month, 05:30 UTC (day guard, below); by hand | `discover`, `prepare`, `draft`, `open` (a PR in this repository) |
| `apply-review.yml` (slice 3) | A review PR merged | `apply` (contents: write; `store-writes`): the ticked boxes into the allowlist, committed to `main`; then a `sources.yaml` PR in the site repository |
| `living.yml` (slice 3) | First Friday of the month, 07:10 UTC, after `draft.yml` (day guard, below); by hand | `prepare`, `draft`, `open` (a PR in the site repository) |
| `eval.yml` | A PR changing `prompts/`, the drafting scripts or the Claude Code pin; by hand; weekly, Wednesday 03:20 UTC, for `rules` only | `eval` (as `draft`, per case; a failing case is rerun once and fails only if it fails both times); `rules` (no AI: `check-draft.ts` over every case's stored `draft.yaml` and `approved.yaml` against the site's current `checkBrief`; a failure raises an issue) |
| `tests.yml` | Every PR; pushes to `main` | `test` (contents: read): Vitest |

UK time: 04:40 UTC is 04:40 in winter and 05:40 in summer, so the draft lands before 09:00 UK either way
(SC-002); the second slot covers a late or dropped schedule (GitHub Actions tips).

**Day guards.** When a cron line restricts both the day of the month and the day of the week, it fires when
either matches: `1-7 * 5` fires on days 1 to 7 and on every Friday. So `living.yml`, `review.yml` and the
watchdog's monthly checks work out "the first Friday" or "the first Monday" in their scripts (day 1 to 7 and
that weekday) and stop quietly on any other day.

**Commits to `main`** (owner, 5 Dec). The jobs with no AI commit their data straight to `main` as
`github-actions[bot]`, as the site's Refresh commits running data: `fetch` (stored items, state, logs), `open`
(the run record and the eval case), `store` (a hand-in) and `apply` (the allowlist). Each of these jobs is in
the shared concurrency group `store-writes` (`cancel-in-progress: false`), and if its push is refused because
`main` has moved, it rebases and retries, up to three times. A session never commits to `main`: its work is a
PR. The watchdog's main check raises an issue for any other commit on `main`.

## `draft.yml`, job by job

### `fetch` (contents: write; `store-writes`)

As `fetch.yml`, committed to `main`, so the week's last items are in.

### `prepare` (permissions: contents: read; no secrets)

1. Window: the seven days to the brief date (Friday, UK), or since the last published brief's `week.to` if
   that is longer (a week with no items rolls into the next: spec edge case), **capped at 14 days** (`from` at
   most 13 days before the brief date). Older items that are still relevant reach the draft only through
   carry-over (FR-018). A by-hand run's `exclude` leaves one source's items out (*What happens on a denial*).
2. Read, through the GitHub API with the job's own `GITHUB_TOKEN` (the site repository is public; the token only
   raises the rate limit): the site repository's published briefs, any open draft PR's brief file (for
   carry-over: FR-018), `VOICE.md`, and `sources.yaml`.
3. **The weekly audit** (research.md R4, R5): every published brief and open draft against the store: manifest
   entries match stored items; no 12-word overlap outside declared quotes; and `sources.yaml` against the
   allowlist's projection. `prepare` holds no write permission, so it only writes the findings (file, item,
   rule; never words) into its record artifact; the `open` job raises one issue per finding and, if
   `sources.yaml` differs from the projection, opens a one-file PR to fix it (US5 scenario 2). The daily audit
   in `fetch.yml` covers the open Writing PRs only, so the audit runs daily over open PRs and weekly over
   published briefs.
4. If the window has no stored items: write `outcome: no-items` into the record artifact; `draft` is skipped and
   `open` opens no PR (the watchdog reports the week).
5. Write the working folder and upload it as an artifact (1-day retention), and the record artifact (the
   outcome, the window's stored-item ids, the audit's findings) for `open`:

```text
work/
├── INSTRUCTIONS.md          # prompts/brief.md, with the window's dates filled in
├── VOICE.md                 # from the site repository
├── template.yaml            # the brief's shape, take by: agent
├── index.md                 # one line per stored item: id, source, date, title, words, first 60 words
├── items/<id>.md            # the window's stored items
├── carry-over.yaml          # last week's open draft's items and manifest, if any
├── unreadable.md            # sources that failed this week (named in the PR: spec edge case)
└── out/                     # the only folder copied back
```

### `draft` (permissions: {}; secret: `CLAUDE_CODE_OAUTH_TOKEN` only)

1. Download the `work` artifact into a fresh folder; set `HOME` to an empty temporary folder, and run with
   `--safe-mode`, so no `CLAUDE.md` in a parent folder loads (R10).
2. Install the pinned Claude Code.
3. Run, in `work/`, the command in research.md R10, with `--model` and `--max-turns` from the repository's
   variables.
4. **Check the run with no AI**: the stream's `system/init` lists exactly `Read`, `Write`, `Edit`, `Glob`,
   `Grep` (and `EndConversation`) and no MCP server; the result isn't an error; and it has **no permission
   denial of any kind** (owner, 5 Dec). If any of these fails: discard `out/` and fail the job (*What happens on
   a denial*).
5. Upload `out/brief.yaml`, `out/pr-notes.md` (when written) and `usage.json` (`num_turns`, `usage`,
   `total_cost_usd`, the init check's result, the CLI's version).

### `open` (`if: always()`; permissions: contents: write, issues: write on this repository; `store-writes`; the App's token for the site)

It runs whatever happened before it, so the audit's findings are raised in a week with no items and the
lock-down issue after a failed draft.

1. Raise one issue per audit finding (file, item, rule), and open the `sources.yaml` PR if the audit found a
   difference.
2. If `prepare` recorded `no-items`: record the run, open no PR, stop. If `draft` failed or its check failed:
   raise the lock-down issue (*What happens on a denial*), record `outcome: failed`, stop. If `fetch` or
   `prepare` failed: record `outcome: failed` and stop (the watchdog reports the week).
3. Validate `out/brief.yaml` with the site's brief schema and Gate rules (a copy of the site's
   `schemas/writing/brief.schema.json`, read from the site repository at run time), plus: `take.by` is `agent`;
   every manifest entry matches a stored item; no 12-word overlap with stored text outside declared quotes;
   every cited stored item is in the window or carry-over. `out/pr-notes.md`, when present: at most one sentence
   and 200 characters, the prose rules (no URL, no HTML), no 12-word overlap. Any failure: no PR; an issue naming
   file, item and rule; `outcome: refused`.
4. Mint the App's token (`repositories:` the repository named by the `SITE_REPO` variable, contents and pull
   requests: write).
5. In a fresh clone of that repository: branch `writing/brief-<date>` from `main`, write exactly
   `data/writing/agentic-perspectives/briefs/<date>.yaml`, check `git diff --name-only` is that one path, commit,
   push the branch.
6. If last week's draft PR is still open: close it with the comment `Closed: the draft for <date> replaces it
   and considered its items (FR-018).` (only after the new PR's branch is pushed, so a failed draft never closes
   the old one).
7. Open the PR (below) and assign the owner. Then commit to `main` here: `runs/draft/<date>.json`, and the eval
   case of any brief merged since the last run (`evals/briefs/<date>/`, research.md R16).

### What happens on a denial (owner, 5 Dec)

Any permission denial in the stream, for any tool or path, means the agent tried to do something outside its
lane, most likely because a stored item told it to. The draft is discarded whatever it holds, and no PR opens
that week from that run. The lock-down issue, `Lock-down: the draft for <d Mon> was discarded`, assigned to the
owner, names the check that failed and the window's stored-item ids (ids only, never titles or text), so the
item can be found in the store. A rerun by hand (*Run workflow* with the `date` and `exclude: <source-id>`)
leaves that source's items out of the window.

## The draft PR (in the site repository)

The PR is public from the moment it opens. Its title and the `draft` label mark it as a draft, and only the
owner's merge publishes it (constitution Principle VI, as amended to 1.1.0 on 5 Dec; Principle VIII).

**Title**: `Writing: Agentic Perspectives brief for <d Month YYYY> (draft)`

**Body**, in this order:

1. *To publish*: rewrite or confirm the take and change `by: agent` to `by: owner`; edit anything else; merge.
   The Gate stays red until the take is the owner's (FR-012).
2. Items: the count, and if fewer than three, the sentence the agent wrote in `out/pr-notes.md` saying why
   (FR-008, US2 scenario 5).
3. Carry-over: which items came from last week's closed draft, with its PR link (FR-018).
4. Unreadable this week: the sources that failed (spec edge case).
5. Checks run before opening: manifest against the store, overlap, quotes (each "passed").
6. Usage: turns, input and output tokens, the estimate (R13).
7. *How to view it*: the brief's address once merged and deployed, and to check it on a phone and a desktop.
8. `VOICE.md lessons pending from: <brief dates>`: the briefs merged since `VOICE.md`'s
   `writing-lessons-through` marker (`none` when there are none).
9. *Review time* (SC-003), two checkboxes, one ticked at the merge: `Review took 20 minutes or less` and
   `Review took more than 20 minutes`.

Labels: `writing`, `draft`. The branch holds that one file.

## The watchdog's issues

`watchdog.yml` runs daily at 08:10 UTC. It reads the site repository through the GitHub API with the job's own
`GITHUB_TOKEN` (public, read only) and this repository's records. Each issue is assigned to the owner; its body
says what the record says (`no-items`, `refused`, `failed`, or no run at all) and how to start the run by hand
(the workflow's *Run workflow* button, with the date). Each closes automatically when what was missing appears,
except the main check's, which the owner closes.

| Check | When | Raised if | Issue title |
|---|---|---|---|
| The fetch | Every day | The last fetch log line is 26 hours old or more | `No fetch since <d Mon HH:MM> UTC` |
| The week's draft | Fridays | Neither an open draft PR nor a published brief for this week | `No draft for the week to <d Mon>` |
| The living page (slice 3) | The first Friday of the month | Neither the month's living-page PR nor a run record | `No living-page revision for <Month YYYY>` |
| The source review (slice 3) | The first Monday of the month | Neither the month's review PR nor a run record | `No source review for <Month YYYY>` |
| The main check | Every day | A commit on `main` in the last day that is neither a PR's merge nor `github-actions[bot]`'s commit to its own paths (`items/`, `state/`, `logs/`, `runs/`, `evals/briefs/`, `discovery/`, `allowlist.yaml`) | `Main check: direct commit <short sha>` (author and paths, never content) |

## What the agent never has

No GitHub token, no other secret, no checkout of either repository, no shell, no web tool, no MCP server, no path
outside `work/`. Its only output is `out/`: only the brief file from it reaches the site repository's branch, and
`out/pr-notes.md` (one sentence) reaches only the PR body, each through the checks above (FR-020).

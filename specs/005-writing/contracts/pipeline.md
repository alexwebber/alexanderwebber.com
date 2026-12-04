# Contract: the pipeline

The private repository's workflows. Every job with no AI is a fixed script; the one job with an agent in it has
no token, no shell and no web (research.md R10, R11). Actions are pinned by commit SHA.

## Workflows

| Workflow | When | Jobs |
|---|---|---|
| `fetch.yml` | Daily 05:17 UTC; by hand | `fetch` (contents: write; issues: write): fetch, commit, update *Fetch health* (research.md R12) |
| `draft.yml` | Friday 04:40 UTC, again 06:40 UTC (skips if this week's draft exists); by hand with an optional `date` | `fetch`, `prepare`, `draft`, `open` (below) |
| `watchdog.yml` | Friday 08:10 UTC; also called at the end of `fetch.yml` | `check` (issues: write): this week's draft PR or brief exists, else an issue (FR-019, SC-009) |
| `hand-in.yml` | An issue opened with the `hand-in` label | `store` (contents: write; issues: write) |
| `review.yml` (slice 3) | First Monday of the month, 05:30 UTC; by hand | `discover`, `prepare`, `draft`, `open` (a PR in this repository) |
| `apply-review.yml` (slice 3) | A review PR merged | `apply` (contents: write): ticked boxes into the allowlist; then a `sources.yaml` PR in the site repository |
| `living.yml` (slice 3) | First Friday of the month, after `draft.yml`; by hand | `prepare`, `draft`, `open` (a PR in the site repository) |
| `eval.yml` | A PR changing `prompts/`, the drafting scripts or the Claude Code pin; by hand | `eval` (as `draft`, per case) |

UK time: 04:40 UTC is 04:40 in winter and 05:40 in summer, so the draft lands before 09:00 UK either way
(SC-002); the second slot covers a late or dropped schedule (GitHub Actions tips).

## `draft.yml`, job by job

### `fetch`

As `fetch.yml`, so the week's last items are in.

### `prepare` (permissions: contents: read; no secrets)

1. Window: the seven days to the brief date (Friday, UK), or since the last published brief's `week.to` if
   that is longer (a week with no items rolls into the next: spec edge case).
2. Read, over public HTTPS with no token: the site repository's published briefs, any open draft PR's brief
   file (for carry-over: FR-018), `VOICE.md`, and `sources.yaml`.
3. **Audit** (research.md R4, R5): every published brief and open draft against the store: manifest entries
   match stored items; no 12-word overlap outside declared quotes. Each finding: an issue (file, item, rule).
   If `sources.yaml` differs from the allowlist's projection, open a PR to fix it (US5 scenario 2).
4. If the window has no stored items: record `outcome: no-items`, open no PR, and stop (the watchdog reports the
   week).
5. Write the working folder and upload it as an artifact (1-day retention):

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

1. Download the artifact into a fresh folder; set `HOME` to an empty temporary folder.
2. Install the pinned Claude Code.
3. Run, in `work/`, the command in research.md R10, with `--max-turns` from the repository's variable.
4. **Check the run with no AI**: the stream's `system/init` lists exactly `Read`, `Write`, `Edit`, `Glob`,
   `Grep` (and `EndConversation`) and no MCP server; the result isn't an error. If not: discard `out/`, fail
   the job, and the `open` job opens a lock-down issue instead of a PR.
5. Upload `out/brief.yaml` and `usage.json` (`num_turns`, `usage`, `total_cost_usd`, the init check's result,
   the CLI's version).

### `open` (permissions: contents: write, issues: write on this repository; the App's token for the site)

1. Validate `out/brief.yaml` with the site's brief schema and Gate rules (a copy of the site's
   `schemas/writing/brief.schema.json`, read from the site repository at run time), plus: `take.by` is `agent`;
   every manifest entry matches a stored item; no 12-word overlap with stored text outside declared quotes;
   every cited stored item is in the window or carry-over. Any failure: no PR; an issue naming file, item and
   rule; `outcome: refused`.
2. Mint the App's token (`repositories: alexanderwebber.com`, contents and pull requests: write).
3. In a fresh clone of the site repository: branch `writing/brief-<date>` from `main`, write exactly
   `data/writing/agentic-perspectives/briefs/<date>.yaml`, check `git diff --name-only` is that one path, commit,
   push the branch.
4. If last week's draft PR is still open: close it with the comment `Closed: the draft for <date> replaces it
   and considered its items (FR-018).` (only after the new PR's branch is pushed, so a failed draft never closes
   the old one).
5. Open the PR (below), assign the owner, and record `runs/draft/<date>.json` in this repository.

## The draft PR (in the site repository)

**Title**: `Writing: Agentic Perspectives brief for <d Month YYYY> (draft)`

**Body**, in this order:

1. *To publish*: rewrite or confirm the take and change `by: agent` to `by: owner`; edit anything else; merge.
   The Gate stays red until the take is the owner's (FR-012).
2. Items: the count, and if fewer than three, the sentence the agent wrote saying why (FR-008, US2 scenario 5).
3. Carry-over: which items came from last week's closed draft, with its PR link (FR-018).
4. Unreadable this week: the sources that failed (spec edge case).
5. Checks run before opening: manifest against the store, overlap, quotes (each "passed").
6. Usage: turns, input and output tokens, the estimate (R13).
7. *How to view it*: the brief's address once merged and deployed, and to check it on a phone and a desktop.

Labels: `writing`, `draft`. The branch holds that one file.

## The watchdog's issue

Title `No draft for the week to <d Mon>`, assigned to the owner, body: what the record says (`no-items`,
`refused`, `failed`, or no run at all), and how to start a draft by hand (the workflow's *Run workflow* button,
with the date). Closed automatically when the week's PR or brief appears.

## What the agent never has

No GitHub token, no other secret, no checkout of either repository, no shell, no web tool, no MCP server, no path
outside `work/`. Its only output is `out/`, and only the brief file from it reaches the site repository, through
the checks above (FR-020).

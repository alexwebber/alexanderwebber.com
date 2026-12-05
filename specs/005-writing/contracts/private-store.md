# Contract: the private store

The private repository `alexwebber/writing-sources` (proposed name). This document fixes its formats so the
site's checks, the pipeline and the tests agree on them; it holds no content from the store. Nothing in the
store is copied into this repository except a brief's manifest entries (FR-025) and the followed sources'
public fields.

## Layout

```text
allowlist-seed.md                   # the owner's ticked list of 4 Dec, the terms check's starting point
allowlist.yaml                      # the owner-approved sources, with terms checks (FR-023, FR-026)
items/<source-id>/<YYYY>/<YYYY-MM-DD>-<slug>.md   # stored items, text as Markdown (FR-024)
items/hand-in/<YYYY>/<YYYY-MM-DD>-<slug>.md       # hand-ins (FR-023)
state/sources.json                  # per-source fetch state
logs/fetch/<YYYY-MM>.jsonl          # one line per source per run, no text (FR-027)
terms/<host>/<YYYY-MM-DD>.md        # terms pages as read, for sources and candidates (FR-026, FR-028)
discovery/leads.yaml, discovery/candidates/<host>.yaml   # slice 3
reviews/<YYYY-MM>.md                # the monthly source review (slice 3)
runs/draft/<YYYY-MM-DD>.json        # one record per weekly draft run (R13)
prompts/brief.md, prompts/living.md, prompts/review.md   # the agent's instructions
evals/briefs/<date>/                # the eval suite (FR-022): inputs.json, draft.yaml, approved.yaml, scores.json
evals/posts/<case>/                 # inputs.md (the owner's notes, anonymised), approved.md (the owner's approved text)
scripts/*.ts                        # TypeScript on Node 24, no AI
.github/workflows/fetch.yml, draft.yml, hand-in.yml, watchdog.yml, eval.yml, tests.yml
.github/workflows/review.yml, apply-review.yml, living.yml   # slice 3
.github/ISSUE_TEMPLATE/hand-in.yml  # the Hand in a piece form
```

## `allowlist.yaml` (made up)

```yaml
sources:
  - id: example-labs
    name: Example Labs news
    kind: lab-or-tool
    homepage: https://example.com/news/
    read: { kind: feed, url: https://example.com/news/rss.xml }
    terms: { url: https://example.com/terms, read_on: 2026-12-08, verdict: allows, reason: Made-up one-line reason in the agent's words. }
    robots: { checked_on: 2026-12-08, allowed: true }
    status: active
    added: 2026-12-08
  - id: example-engineering
    name: Example engineering blog
    kind: lab-or-tool
    homepage: https://example.com/engineering/
    read: { kind: page-list, url: https://example.com/engineering/, link_pattern: "^/engineering/[a-z0-9-]+$" }
    terms: { ... }
    robots: { ... }
    status: active
    added: 2026-12-08
```

`read.kind` is `feed`, `feed+page`, `page-list` or `releases` (research.md R9). `terms.verdict` is `allows`,
`feed-only` (read only the feed, never the page) or `excluded` (not read). `status` is `active`, `stale` or
`dropped`; a proposal to drop lives only in the review PR, and `apply-review.yml` moves a ticked source to
`dropped`. The public `sources.yaml` is projected from the entries with `status: active` or `stale` whose verdict
isn't `excluded`: `id`, `name`, `kind`, `homepage`, `read.kind` as `read`, `terms.read_on` as `checked`, under a
top-level `generated` date.

## A stored item (made up)

```markdown
---
id: example-labs/2026-12-08-review-loops
source: example-labs
title: A made-up release note
url: https://example.com/news/review-loops
author: Example Labs
date: 2026-12-08
fetched: 2026-12-09T05:21:07Z
via: feed
words: 812
sha256: <64 hex of the body>
---
The article's text as Markdown.
```

A hand-in adds `hand_in: <issue number>` and has `source: hand-in`; its `author` is the piece's author.

## `scripts/fetch.ts`

```text
node scripts/fetch.ts [--source=<id>] [--dry-run]
```

1. Read the allowlist and the state. For each source to fetch, in turn, with one request at a time per host:
   apply robots.txt (research.md R9), make a conditional request, parse (`feedsmith`), and for `feed+page` and
   `page-list` read each new item's page (`@mozilla/readability` on `jsdom`, then `turndown`).
2. Write each new item's file; update the state; append one log line per source.
3. A failure (HTTP error, timeout, parse error, robots refusal) makes that source's line `failed` or `skipped-*`
   and moves on (FR-027). The run exits 0 unless the allowlist or state can't be read.
4. Print counts only: sources read, new items, failures by kind. Never a title, item URL or text.

## `scripts/hand-in.ts`

Run by `hand-in.yml` on `issues: opened` with the `hand-in` label. Reads the issue through the API with the
workflow's `GITHUB_TOKEN`. If the body has text (pasted, or an attached `.md`, `.txt` or `.html` file), stores it;
otherwise, if the title's link passes the robots rule and isn't Medium, fetches and extracts it; otherwise
comments asking for the text and leaves the issue open. On success: commits the item to `main` (contracts/pipeline.md
*Commits to `main`*), adds the author's page to `discovery/leads.yaml`, comments `Stored as <item id>.` and closes the issue. Whether an attachment on a private
repository's issue can be downloaded with `GITHUB_TOKEN` is not checked: slice 2 tests it, and the fallback is
pasted text.

## Logs and messages

Logs and job output carry source ids, counts, HTTP statuses, error kinds and durations. Never item text, item
titles or item URLs: the repository is private, but a log is easier to share than a file.

# Data Model: Writing

Phase 1 of [plan.md](plan.md). The public files are in [contracts/content-files.md](contracts/content-files.md),
the private repository's in [contracts/private-store.md](contracts/private-store.md); this page describes the
entities, their rules and how they relate. Every example is made up.

Two places hold data:

- **This repository (public)**: what readers see, and only metadata FR-025 allows about the sources:
  `data/writing/`.
- **The private store** (`alexwebber/writing-sources`): the allowlist with its terms checks, every stored item's
  text, fetch state and logs, hand-ins, discovery leads, the prompts and the eval suite.

## Common fields

**Id**: lower-case letters, digits and hyphens. A brief's id is its date (`YYYY-MM-DD`); a source's id is chosen
when it is added and never changes; a stored item's id is `<source-id>/<YYYY-MM-DD>-<slug>`.

**Prose**: plain text in paragraphs (a blank line between), `*emphasis*`, and links only to the site's own pages
(`[words](/writing/...)`). No URLs, no other link forms, no HTML. A double-quoted span in prose is at most 12
words.

**Who wrote it** (`by`): `agent` or `owner`. Text the agent proposes for the owner's own view (a take, a living
page revision) arrives as `agent`; the Gate refuses to build it until the owner makes it `owner`.

## Public entities (`data/writing/`)

### Section (one: `section.yaml`)

| Field | Rules |
|---|---|
| `title`, `description` | `/writing/`'s title (<= 60 characters) and meta description (<= 160) |
| `intro` | Prose, one or two short paragraphs above the list |

Its existence switches the section on (R1).

### Strand (one: `agentic-perspectives/strand.yaml`)

| Field | Rules |
|---|---|
| `title`, `description` | The intro page's title and description |
| `intro` | Prose: what Agentic Perspectives is |
| `how_made` | Prose: how a brief is made (sources, the agent's draft, the owner's edit and approval) (FR-007) |
| `note` | The how-it-was-made note shown on every brief, its words approved with the first brief (FR-013). <= 200 characters |

### Followed source (`agentic-perspectives/sources.yaml`, list)

The public projection of the private allowlist, written by its script (never typed), so the intro page's list
matches the allowlist (US5 scenario 2). The file is `{ generated, sources: [...] }`: `generated` is the date the
projection was written, and `sources` the list below.

| Field | Rules |
|---|---|
| `id` | As the allowlist |
| `name` | As readers know it |
| `kind` | `lab-or-tool`, `writer` or `other` (FR-023) |
| `homepage` | `https:` address of the source's own page |
| `read` | `feed`, `feed+page`, `page-list` or `releases` |
| `checked` | Date the terms were last checked (FR-023) |

Sources with `status: active` or `stale` are projected (a source failing for a few days is still followed),
never `dropped` ones or those whose terms verdict is `excluded`.

### Brief (one file per brief: `agentic-perspectives/briefs/<YYYY-MM-DD>.yaml`)

| Field | Rules |
|---|---|
| `id` | The file's date: the Friday it was drafted for, the last day of the week it covers |
| `week` | `{ from, to }`: `to` is `id`, `from` is six days before, or 13 for a brief that covers two weeks after a week with no items (spec edge case). The drafting window is capped at 14 days, so 13 is the most; older items that are still relevant arrive through carry-over (FR-018) |
| `title` | <= 80 characters; default `Agentic Perspectives: the week to <d Month YYYY>` |
| `summary` | One line, <= 160 characters; the list's line, the meta description and the feed's summary |
| `items` | 1 to 5 Items, in reading order (FR-008: 3 to 5 normally; fewer only in a short week, a warning) |
| `take` | `{ by, text }`; `text` is prose, 1 to 1,200 characters; `by` must be `owner` to build (FR-012) |
| `trying` | Optional prose, <= 280 characters: the *What I'm trying* line (FR-014) |
| `sources` | The manifest: 1 or more Cited sources (R4) |
| `corrections` | Optional list of `{ date, text }`, prose <= 400 characters each, newest last (spec edge case) |

### Item (within a brief)

| Field | Rules |
|---|---|
| `id` | Unique within the brief; used for the anchor `#item-<id>` |
| `headline` | <= 100 characters |
| `happened` | Prose, <= 700 characters: what happened, in the brief's own words (FR-009) |
| `matters` | Prose, <= 700 characters: why it matters to engineers building with agents (FR-009) |
| `cites` | 1 or more manifest ids (FR-009, SC-004) |
| `quotes` | Optional list of `{ source: <manifest id>, text }`; across the brief, at most 30 words per source (FR-011) |

### Cited source (within a brief's `sources`)

| Field | Rules |
|---|---|
| `id` | Short id, unique within the brief, cited by items |
| `title`, `url`, `author`, `date` | The stored item's public metadata (FR-025); `url` is `https:` |
| `from` | The allowlist source's id, or `hand-in` |

Every entry is cited by at least one item. The private side proves each matches a stored item (R4).

### Living page (slice 3: `agentic-perspectives/where-its-heading.yaml`)

| Field | Rules |
|---|---|
| `revised` | Date of the current revision |
| `by` | `agent` or `owner`; must be `owner` to build |
| `trends` | 3 to 8 `{ id, title, view, briefs: [brief ids] }`; every brief id resolves (FR-029, US4 scenario 3) |
| `changes` | List of `{ date, note }`, newest first; the first is the current revision's (FR-029, FR-030) |

### Post (slice 4: `posts/<slug>.md`)

Front matter: `title`, `description`, `date`, `summary`, optional `made` (prose, the how-it-was-made note when
the agent helped: US6 scenario 2), optional `corrections`. Body: Markdown, links checked as the
build's other links; outbound links allowed (a post is the owner's own piece, not a summary of stored items).

## Private entities (the store)

### Allowlist entry (`allowlist.yaml`)

| Field | Rules |
|---|---|
| `id`, `name`, `kind`, `homepage` | As projected publicly |
| `read` | `{ kind: feed | feed+page | page-list | releases, url, link_pattern? }` |
| `terms` | `{ url, read_on, verdict: allows | feed-only | excluded, reason }` (FR-026); `reason` in the agent's own words |
| `robots` | `{ checked_on, allowed: true | false }` under R9's rule |
| `status` | `active`, `stale` (failing) or `dropped`. A proposal to drop is not a status: it lives only in the review PR |
| `added`, `dropped` | Dates |

A source is fetched only when `status` is `active` or `stale` and `terms.verdict` isn't `excluded`; a
`feed-only` source is never read past its feed.

### Stored item (`items/<source-id>/<YYYY>/<YYYY-MM-DD>-<slug>.md`)

Front matter: `id`, `source` (an allowlist id or `hand-in`), `title`, `url`, `author`, `date` (published),
`fetched` (time), `via` (`feed`, `page`, `hand-in`), `words`, `sha256` (of the text). Body: the text as
Markdown. Never printed in a log.

### Fetch state (`state/sources.json`)

Per source: `etag`, `last_modified`, `last_success`, `last_new_item`, `first_failure` (or null),
`consecutive_failed_days`, `seen` (the last 200 item URLs). Status follows from it: a source whose
`first_failure` is 28 or more days ago is proposed for removal at the next review (FR-028).

### Fetch log (`logs/fetch/<YYYY-MM>.jsonl`)

One line per source per run: `run`, `source`, `outcome` (`new`, `unchanged`, `failed`, `skipped-robots`,
`skipped-terms`), `new_items`, `http_status`, `error_kind`, `ms`. No titles, URLs of items or text (FR-027,
Principle II(c)).

### Hand-in (an issue in the store's repository)

Opened from the *Hand in a piece* issue form (label `hand-in`): the link as the title, and pasted text or an
attached file in the body. On opening, the script stores it as a Stored item with `source: hand-in`, credited to
its author and linked to its original, adds the author's page to the discovery leads, and closes the issue with
a note naming the stored item. A link to a host the robots rule (R9) allows may be fetched; Medium never is,
and the pasted text is used. A hand-in adds no source to the allowlist (FR-023).

### Discovery lead and candidate (`discovery/`)

`leads.yaml`: hosts and author pages found (from links in stored items, from hand-ins' authors), with counts
and where each came from. `candidates/<host>.yaml`: feed found, robots result, terms page stored
(`terms/<host>/<date>.md`), test fetch result.

### Source proposal (`reviews/<YYYY-MM>.md`, the review PR's body)

Each proposal: `add` or `drop`, the source, its evidence (count of citations, or last new item, briefs that used
it and failure weeks), a summary of the terms (for an `add`), and a checkbox the owner ticks.

### Draft run (`runs/draft/<YYYY-MM-DD>.json`)

`outcome` (`opened`, `no-items`, `refused`, `failed`), the PR's number, item and source counts, the window's
stored-item ids (ids only), sources that couldn't be read, `num_turns`, `usage`, `total_cost_usd`, the init check's result, the Claude Code version.

### Eval case (`evals/briefs/<date>/`)

`inputs.json` (stored item ids), `draft.yaml` (as opened), `approved.yaml` (as merged), `scores.json`.

A post's case (`evals/posts/<case>/`, slice 4): `inputs.md` (the owner's original notes, anonymised) and
`approved.md` (the text the owner approved). The first is the Martlets story.

## State transitions

**A brief**

```text
(drafted, private) --open job checks pass--> draft PR open, take by: agent (Gate red)
draft PR --owner edits, take by: owner--> Gate green --owner merges--> published
draft PR --next Friday's draft opens--> closed with a note; still-relevant items offered to the new draft (FR-018)
published --correction PR merged--> published with a dated correction note
```

**A source**

```text
candidate --terms checked, owner ticks add--> active
active --a failed day--> stale (Fetch health issue) --a successful fetch--> active
active or stale --proposed in the monthly review (stale for 28 days, or no new item / never cited in the
  review's period), owner ticks, apply-review--> dropped
```

## Rules across entities

- Every brief's `cites` resolve to its manifest; every manifest entry is cited; every manifest entry matches a
  stored item (private check at open, and in the audit: daily over open PRs, weekly over published briefs).
- Prev and next follow brief ids in date order; the intro lists every brief, newest first.
- A trend's `briefs` resolve to published briefs.
- Every outbound link on a Writing page is a manifest URL, a followed source's homepage, or a post's own link.
- No refusal message quotes prose; messages name file, item and field.

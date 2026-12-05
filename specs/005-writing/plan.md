# Implementation Plan: Writing

**Branch**: `005-writing-plan` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-writing/spec.md` (amended today: FR-023, FR-028, the runner
and store assumptions, the Hand-in entity)

## Summary

Add a professional section at `/writing/`. Its first strand, *Agentic Perspectives*, is a weekly brief of three
to five developments in agentic software engineering, each with its sources, ending with the owner's own take;
a monthly living page and the owner's own posts follow. The section is new and self-contained
(`src/sections/writing/`, `schemas/writing/`, `data/writing/`), injected by its own Astro integration only once
`data/writing/section.yaml` exists, as the CV is. Briefs are YAML files validated by JSON Schema in the Gate
(the house pattern), rendered at build, with an RSS feed (`@astrojs/rss`) and share images (the shared satori
renderer).

**The sources pipeline lives in a new private repository**, `alexwebber/writing-sources` (proposed name), so
no fetched text ever enters this public repository (FR-025). There, scripts with no AI fetch an allowlist of 30
sources (15 labs and tool makers, 15 engineering writers) into files with full history, take hand-ins from its
issues, and, from slice 3, discover candidate sources. Each Friday a GitHub Actions workflow there prepares the
week's stored items, runs Claude Code headless on the owner's Claude plan with **file tools only** (no shell, no
web, no MCP, no token, checked on every run from the session's own init event), validates the draft with no AI,
and opens a PR here with a GitHub App's short-lived token. The draft's take arrives marked as the agent's, and the
Gate and the build refuse it until the owner makes it theirs (FR-012).

**Links and copied text are checked on both sides.** Each brief carries a manifest of the stored items it cites
(title, address, author, date: public by FR-025). The Gate here checks that every outbound link is in a manifest
and that quotes stay within 30 words per source; the private side, which alone has the text, checks that every
manifest entry is a stored item and that no 12-word run of the brief copies a stored item, before the PR opens
and weekly after.

**The deadline**: SC-001 asks for Writing public with the intro and the first approved brief within 14 days of the
spec's merge (29 Nov), so by **Sunday 13 December 2026**. Slice 1 ships only what that needs; the first brief is
drafted in a local session by the same locked-down command the workflow will use, which also gives the first
usage figure.

New dependencies: `@astrojs/rss` here; `feedsmith`, `@mozilla/readability`, `jsdom`, `turndown`,
`robots-parser` and a pinned `@anthropic-ai/claude-code` in the private repository. Recurring cost: **$0**.

## Technical Context

**Language/Version**: site: TypeScript 6.0.3 (deliberate pin), Astro 7.4.13, Node per `.nvmrc` (engines
`>=22.23.4`). Private repository: TypeScript on Node 24 (type stripping, as the site's scripts run), Vitest.

**Primary Dependencies**: site: `@astrojs/rss` 4.0.20; reuses `yaml`, `ajv` (`SchemaSet`), `satori`/`sharp`
(`ogEndpoint`), `Base`, `Meta`, the CV's Fonts API entries, `check-links`, `scan-privacy`. Private:
`feedsmith` 3.1.0, `@mozilla/readability` 0.6.0 on `jsdom` 31.0.1, `turndown` 7.2.5, `robots-parser` 3.1.2,
`@anthropic-ai/claude-code` 2.1.336 (pinned), `actions/create-github-app-token` v3.4.0. ([research.md](research.md)
R6, R9, R10, R11, R18.)

**Storage**: published text in `data/writing/` (YAML; posts Markdown with front matter), read through a new
`WritingStore` on `src/shared/storage` ([data-model.md](data-model.md)). Fetched text in the private repository's
files ([contracts/private-store.md](contracts/private-store.md)).

**Testing**: Vitest (schemas, store, every Gate refusal over planted cases, the feed, the token test, the
sentinel test); Playwright and axe over `/writing-preview/<state>/` at 320, 375, 768, 1024 and 1440 px, light and
dark; Lighthouse on the previews. Private: Vitest over fixture feeds and pages, failure handling, the checks, the
init-event check; a dry run of the pipeline against a scratch site repository ([quickstart.md](quickstart.md)).

**Target Platform**: static pages on Cloudflare Workers static assets, as the rest of the site; GitHub Actions
(Linux runners) in the private repository.

**Project Type**: a new section of the existing web application (Principle VII), and a small private ingest
repository beside it.

**Performance Goals**: mobile Lighthouse performance >= 90, accessibility 100, LCP <= 2.5 s on every Writing page
type (the page budget, below). A merged brief live and in the feed within an hour (SC-007: the Gate's deploy
takes minutes). A draft by 09:00 UK on Fridays (SC-002).

**Constraints**: **the page budget for Writing**: no client JavaScript at all; HTML+CSS <= 60 KB gzip per page
(the site's ceiling is 150 KB); fonts as the CV's (Space Grotesk 700, Inter Tight 400 and 600, about 58 KB of
WOFF2, the display font preloaded); no third-party request. WCAG 2.2 AA in light and dark. Readable at 320 px
with no sideways scrolling, including long titles and many sources. Text budgets: brief title 80 characters,
summary 160, item headline 100, take 1,200, *What I'm trying* 280, note 200. Quotes <= 30 words per source per
brief. No fetched text in this repository (SC-006). The agent step: no token, no shell, no web (FR-020).

**Scale/Scope**: 30 sources; about 60 stored items a week; one brief a week of 3 to 5 items; tested with a
first, a typical (eight briefs; a post joins in slice 4), a stress (long titles, many sources) and a short (one item) preview.

**Recurring costs**: **$0**. Pages are static on the existing hosting. The private repository's Actions use
about 357 minutes a month against GitHub Free's $12 allowance for private repositories (about 2,000 minutes at
$0.006 a minute, read 4 Dec): about 18% ([research.md](research.md) R13; the eval grows with its cases but runs only when the drafting changes). Claude usage comes from the owner's
existing Pro plan; a week's figure is measured on the first brief and logged on every run.

**Unknowns**: none left as NEEDS CLARIFICATION. Three facts are checked in their slice's first task, each with a
fallback: that `CLAUDE_CODE_OAUTH_TOKEN` authenticates the locked-down non-bare `-p` run on a runner (R10;
fallback: the API key route, which would cost money and goes to the owner first); that a private repository's
issue attachment can be read with `GITHUB_TOKEN` (fallback: pasted text); and a week's usage on the Pro plan
(the first brief gives it).

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 design.*

| Principle or bar | Assessment | Evidence in design |
|---|---|---|
| I. Move fast, spike first | PASS | The first brief is made by hand (slice 1) before the schedule is built (slice 2), as the spec's delivery order says |
| II(a) Contract tests at graduation | PASS | Schemas and fixtures, every Gate refusal planted, the feed, the store; the fetcher's read kinds and failures; the pipeline's checks |
| II(b) Eval suite for AI decisions | PASS | The weekly drafting graduates in slice 2 and ships with the suite: frozen weeks paired with owner-approved briefs, rules, selection and edit-distance scores, run on every change to the prompts, scripts or CLI pin (R16). Slice 1's brief is drafted once, by hand, and approved word for word |
| II(c) Error handling and logging | PASS | One log line per source per run, no text (FR-027); refusals name file, item, field and rule; failures become issues (R12) |
| III. Own your data | PASS, one deliberate split | Pages render only from `data/writing/` at build. Fetched text is stored with full history, incrementally, in files in git, but in a private repository, because FR-025 forbids it here; the constitution's "site's own store" is read as "a store the owner owns", justified below |
| IV. Pluggable providers and storage | PASS | Each read kind (feed, feed+page, page-list, releases, hand-in) is an adapter writing one normalised stored-item format; the site reads its files through `WritingStore` on the shared storage layer; a failed source only goes stale (FR-027) |
| V. Serverless, gracefully degrading | PASS | Static pages; scheduled jobs in Actions, with a by-hand trigger (FR-019). Every brief shows its week; `/writing/` and the intro show the latest brief's date, so a missed week shows as an older date, never as an error |
| VI. Privacy by default | PASS, one new category | The owner's writing and summaries of others' work are new; each piece is approved by the owner's merge. A draft is public as an open PR, marked as a draft, before he reviews it; the merge is publication (Principle VI as amended to 1.1.0 on 5 Dec, after `/speckit-analyze`). No fetched text here (two-sided checks, SC-006); no reader data (FR-006); the fetcher's user agent carries no personal details |
| VII. Modular sections | PASS | Everything in `src/sections/writing/`, `schemas/writing/`, `data/writing/`. The CV's look is copied, not imported, and kept in step by a test (R7). Shared code gains nothing; `astro.config.mjs` gains the integration and previews; the home page gains one link |
| VIII. Authentic voice | PASS | Nothing publishes without the merge (FR-016); the take can't build until it is the owner's (FR-012); facts come from stored items, each item cited; every brief says how it was made (FR-013); edits feed `VOICE.md` (FR-021) |
| Mobile-first and fast | PASS (budget set) | No client JS; 60 KB HTML+CSS; fonts shared with the CV |
| Accessible | PASS (verification planned) | Real headings per item, `<blockquote>` with its source, `<time>` for dates, link text that names the source; axe in light and dark at five widths |
| SEO and social previews | PASS | Unique titles and descriptions from each brief's own; a share image per brief; the feed |
| Graceful degradation | PASS | No source can break the site: the site reads only approved files |
| Visualisations first | N/A, noted | Writing is text by nature; the living page's trends may gain a visual later |
| Tech constraints | PASS | Astro on Cloudflare; jobs in GitHub Actions; $0 recurring |
| Build gate from day one | PASS | Writing's checks run in `validate-data`, the build's first hook and `check-links` |
| Broader CI deferred | PASS | `tests.yml`'s path filters gain the section's paths |

**Gate result: PASS.** Principle III's split is the one judgement call; it is in Complexity Tracking.

### Post-design re-check (after Phase 1)

Re-checked against [data-model.md](data-model.md) and [contracts/](contracts/): every row still passes. The design
tightened five points. Outbound links come only from a brief's structured manifest, never prose, so FR-010 is a
check on data. Quotes are structured too, so the 30-word limit is counted, and a long quoted span in prose is
refused as an undeclared quote. The PR opener writes exactly one file and refuses any other path in its diff, so
nothing else from the store can cross. The agent step's lock-down is checked from the session's own init event on
every run, not assumed from its flags. And the take's refusal runs in the build as well as the Gate, so a merged
red PR still can't publish it.

## Design answers

Each has the decision and its reason; the fuller reasoning is in [research.md](research.md).

1. **A new section** (R1), switched on by `data/writing/section.yaml`; previews at `/writing-preview/<state>/`.
2. **Content model** (R2): YAML and JSON Schema, one file per brief; prose in a tiny syntax with links only to the
   site's own pages; posts in Markdown later.
3. **Approval** (R3): the merge. The take has `by: agent | owner`; the Gate and the build refuse `agent`.
4. **Links and the manifest** (R4): items cite a manifest of stored items' public metadata; the Gate and
   `check-links` refuse anything else; the private side proves the manifest at PR open and in the audit (daily over
   open PRs, weekly over published briefs).
5. **Quotes and copied text** (R5): structured quotes, 30 words per source; undeclared quoted spans over 12 words
   refused; a 12-word overlap check against stored text in the private repository.
6. **Addresses, feed, share images** (R6): `/writing/`, `/writing/agentic-perspectives/`,
   `/writing/agentic-perspectives/<YYYY-MM-DD>/` (the Friday), `/writing/feed.xml` via `@astrojs/rss`, share
   images through `ogEndpoint`.
7. **Look** (R7): the CV's base tokens and fonts, copied under `.theme-writing`, pinned by a test.
8. **The store** (R8): `alexwebber/writing-sources`, TypeScript on Node 24.
9. **Fetching** (R9): `feedsmith`, Readability on `jsdom`, `turndown`, `robots-parser`; four read kinds; polite,
   conditional, rate-limited; a page barred to Anthropic's agents in robots.txt is never read (so never Medium).
10. **The runner** (R10): the CLI directly, `--tools "Read,Write,Edit,Glob,Grep"`, `--disallowedTools "mcp__*"`,
    `--strict-mcp-config`, `--permission-mode dontAsk`, `--max-turns`, in a job with `permissions: {}` and only
    the OAuth token; the init event checked every run. Not `claude-code-action`, which always arms the agent with
    a GitHub token.
11. **The PR's credential** (R11): a GitHub App installed on the site repository only, its one-hour token minted
    in the `open` job alone.
12. **Notifications** (R12): issues in the private repository: *Fetch health*, the daily watchdog (with the main
    check), audit and lock-down findings.
13. **Cost** (R13): usage measured on the first brief and logged per run; `--max-turns` 30 to start; about 357
    Actions minutes a month.
14. **Discovery and review** (R14), **terms before the first fetch** (R15), **the eval suite** (R16): as
    researched.

## Project Structure

### Documentation (this feature)

```text
specs/005-writing/
├── spec.md              # amended at the plan (FR-023, FR-028, the runner and store, Hand-in)
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/           # Phase 1: content-files, routes, gate, private-store, pipeline
└── tasks.md             # Phase 2 (/speckit-tasks), not created here
```

### Source Code (this repository)

```text
schemas/writing/
├── section.schema.json, strand.schema.json, sources.schema.json, brief.schema.json   # slice 1
├── living.schema.json                       # slice 3
└── post.schema.json                         # slice 4
schemas/fixtures/writing/<schema>/{valid,invalid}/   # made up
src/sections/writing/
├── README.md                                # the graduation design note
├── integration.ts                           # routes only when data/writing/section.yaml exists; checks in astro:build:start
├── validate.ts                              # the take, the note, manifest, prose links, quotes, week
├── data/store/                              # WritingStore on src/shared/storage
├── domain/
│   ├── prose.ts                             # the tiny syntax: parse, render, refuse
│   ├── quotes.ts                            # word counts per source, quoted spans
│   ├── weeks.ts                             # "5 to 11 December 2026", prev and next
│   ├── check-brief.ts                       # checkBrief: the brief's rules, also run by writing-sources
│   └── feed.ts                              # items for @astrojs/rss
├── components/
│   ├── WritingList.astro, BriefPage.astro, BriefItem.astro, SourceList.astro, Take.astro, Note.astro
│   ├── StrandIntro.astro, FollowedSources.astro, BriefNav.astro
│   └── (slice 3) LivingPage.astro; (slice 4) PostPage.astro
├── pages/
│   ├── writing.astro, agentic-perspectives.astro, brief.astro, feed.xml.ts
│   └── (slice 3) where-its-heading.astro; (slice 4) post.astro
├── og/writing.png.ts, og/brief.png.ts
└── styles/writing.css                       # .theme-writing, .writing- prefix
data/writing/                                # the content PR (slice 1b) onwards
src/pages/index.astro                        # one line linking /writing/ (slice 1b)
scripts/
├── validate-data.ts                         # Writing joins SECTIONS
├── check-links.ts                           # outbound links on /writing/ against manifests and sources
├── scan-privacy.ts                          # covers data/writing/, dist/writing/; phone rule; redacted findings
├── lighthouse-budget.mjs                    # Writing's page types
└── process/session-start.ts                 # main check: a Refresh commit touching data/writing/ is an incident
astro.config.mjs                             # writing(), previews
.github/workflows/tests.yml                  # path filters
tests/
├── fixtures/writing-preview/<state>/        # made-up briefs: first, typical, stress, short
├── e2e/writing.spec.ts
├── a11y/writing.spec.ts
└── unit/writing/                            # schemas, store, validate, prose, quotes, weeks, feed, tokens, sentinel
```

### Source Code (the private repository, `alexwebber/writing-sources`)

```text
allowlist.yaml, items/, state/, logs/, terms/, runs/, prompts/, evals/   # contracts/private-store.md
scripts/
├── fetch.ts                                 # slice 1: four read kinds, robots, politeness, state, logs
├── project-sources.ts                       # slice 1: allowlist -> the site's sources.yaml
├── prepare.ts, check-init.ts, check-draft.ts   # slice 1 (used by hand), slice 2 (in the workflow)
├── open-pr.ts, watchdog.ts, health.ts, hand-in.ts, audit.ts   # slice 2
├── main-check.ts, eval-capture.ts           # slice 2
├── eval.ts                                  # slice 2
└── discover.ts, apply-review.ts             # slice 3
.github/workflows/                           # contracts/pipeline.md
.github/ISSUE_TEMPLATE/hand-in.yml           # slice 2
tests/                                       # Vitest, fixture feeds and pages
```

**Structure Decision**: a new section beside Running and the CV, with the same split between store, domain,
components and pages. Shared code (`src/shared/`) gains nothing. The pipeline lives entirely in the private
repository; this repository only receives PRs and checks them.

### Graduation plan (Principle I and II)

| Unit | Graduation bar delivered with it |
|---|---|
| Writing's files and checks | [contracts/content-files.md](contracts/content-files.md), [contracts/gate.md](contracts/gate.md), schema fixtures, every refusal planted, the sentinel test |
| The pages and feed | [contracts/routes.md](contracts/routes.md), Playwright and axe on every preview and width, the feed test, Lighthouse, the section README, an adversarial self-review |
| The fetcher | [contracts/private-store.md](contracts/private-store.md), tests over fixture feeds and pages and every failure kind, structured logs |
| The weekly drafting | [contracts/pipeline.md](contracts/pipeline.md), the lock-down test with a planted instruction, the init check, the eval suite and its baseline (R16) |

### Delivery order (input to /speckit-tasks)

Each slice can be its own PR (in this repository, or in the private one). Slice 1 is sized to the deadline.

1. **Slice 1, Writing public (by Sun 13 Dec; US1, US3, SC-001)**:
   - **1a, the section on made-up text** (this repository; Sun 6 to Tue 8 Dec): schemas, `WritingStore`,
     validation (FR-010, FR-011, FR-012, FR-013, SC-006's public half), the Gate wiring (`validate-data`,
     `check-links`, `scan-privacy`, the main check), the pages `/writing/`, the intro and the brief with prev and
     next, the feed, share images, the theme and its token test, previews, e2e, axe and Lighthouse. Nothing a
     visitor sees changes: the routes need `data/writing/section.yaml`.
   - **1-store, the private repository** (Mon 7 to Thu 10 Dec, beside 1a): created with the owner's OK; the
     terms and robots check of all 30 sources in a local session the owner can watch, recorded in
     `allowlist.yaml` (R15); `fetch.ts` with its tests; `project-sources.ts`; `prepare.ts`, `check-init.ts`,
     `check-draft.ts`; a rehearsal of the locked-down command over one made-up stored item (Wed 9 or Thu 10 Dec);
     the first fetch run locally on Thu 10 Dec and again on the morning of Fri 11 Dec.
   - **1b, the content PR** (Fri 11 to Sun 13 Dec): the first brief (week 5 to 11 Dec) drafted in a local session
     by the locked-down command over the prepared week (quickstart §5), giving the first usage figure; the owner
     edits it and writes the take; the intro's words and the note's exact words approved (FR-013); `section.yaml`,
     `strand.yaml`, `sources.yaml`, the brief and the home page's link; `VOICE.md` from the edits; the full gate
     locally; after the merge, the live checks and *How to view it*.
2. **Slice 2, the weekly brief (US2; from Mon 14 Dec, first scheduled Friday once proven)**: the checks of R10
   first (OAuth in a non-bare run, `dontAsk`, the planted instruction); `draft.yml` with its four jobs, the GitHub
   App and its token, the PR contract, carry-over (FR-018), short weeks, no-items weeks; `fetch.yml` daily with
   *Fetch health*; the daily watchdog and the main check (FR-019, SC-009); hand-ins and the issue form (FR-023);
   the audit (R4, R5); the eval suite with the first brief as its first case (FR-022). Proven against a public
   scratch copy of the site repository before the real one.
3. **Slice 3, the longer view (US4, US5; the living page's first edition within the first month, by about
   11 Jan)**: the living page's schema, page and Gate checks here; `living.yml` monthly; discovery, the monthly
   source review and its apply step (FR-028), with the site's `sources.yaml` PR.
4. **Slice 4, posts (US6)**: the post schema, page, list and feed entries, share image; the eval suite's first
   post case, the Martlets story anonymised (prepared outside this repository, kept in the private one).
5. **Later (FR-031)**: the LinkedIn post with each weekly draft, once the owner's LinkedIn profile exists; it joins
   the draft's template and PR body without changing anything else.

## Owner steps

Each one-off action becomes a GitHub issue when its slice starts (house rule); approvals fold into sessions the
owner is already in.

| When | Step |
|---|---|
| This plan's PR | Review and merge (the questions below are settled) |
| Slice 1a | Review and merge the slice 1a PR, by Thu 10 Dec (slice 1b builds on `main`) |
| Slice 1-store | OK to create the private repository `alexwebber/writing-sources` (the agent creates it); watch the terms-check session, by Wed 9 Dec |
| Slice 1-store | Run `claude setup-token` and put the token in the local secrets file, by Thu 10 Dec (the first brief's local run and its rehearsal use it; the agent later sets the repository secret from it, printing nothing) |
| Slice 1-store | Review and merge the store's PR in writing-sources, by Mon 14 Dec (not on the critical path: the first brief is prepared from its branch) |
| Slice 1b | Edit the first brief and write the take; approve the intro's words and the note's exact words; merge the content PR; guided review of the live pages |
| Slice 2 | Create the GitHub App (name, two permissions, no webhook), install it on the site repository only, and save its private key to the local secrets file; OK a public scratch copy of the site to prove the pipeline on |
| Each Friday from slice 2 | Review and merge the draft (SC-003: about 20 minutes) |
| Slice 3 | Tick the first monthly source review; approve the first living page |
| Slice 4 | Approve the anonymised Martlets story as the post eval's first case |
| Later | The LinkedIn profile, for FR-031 |

## Settled at the plan (4 Dec)

Asked in the session's second question round (the owner's picks) or settled as the agent's call (said in the PR,
for the owner to overturn at review). Recorded in `DECISIONS.md`.

1. **The PR's credential is a GitHub App** installed on the site repository only, its token minted per run and
   never in the agent step (R11); a fine-grained PAT limited to the site repository stays the fallback. *Owner's
   pick, as recommended.*
2. **robots.txt**: a page is read only if robots.txt allows both the fetcher and Anthropic's own agents, since
   Claude reads the text. This rules out Medium and any site that bars Claude. *Owner's pick, as recommended.*
3. **The weekly draft's model is Opus**, set by a repository variable; the first brief is drafted with the same
   model, so the eval baseline matches. Its usage is logged on every run and reviewed with the owner after the
   first three. *Owner's pick; the recommendation was Sonnet, lighter on the Pro plan's limits.*
4. **The owner's time for the first brief is Saturday 12 December** (about 45 minutes: edits, the take, the
   intro's and the note's exact words), leaving Sunday for the merge, the deploy and a guided look. *Owner's
   pick, as recommended.*
5. **The private repository is `alexwebber/writing-sources`.** *The agent's call.*
6. **The fetcher's user agent** is `AgenticPerspectivesFetcher/1.0 (+https://alexanderwebber.com/writing/agentic-perspectives/)`:
   no personal details, and the intro page explains what it is. *The agent's call.*
7. **A brief's address is the Friday it was drafted for**: `/writing/agentic-perspectives/2026-12-11/`. *The
   agent's call.*
8. **Confirming the take**: the owner rewrites or keeps it and changes `by: agent` to `by: owner` in the PR; until
   then its Gate is red and the build refuses it. **Fewer than three items** is a warning, not a refusal (the
   spec's edge case). *The agent's calls.*

## Complexity Tracking

> No unjustified constitution violations. Items below are deliberate choices the owner may want to review.

| Item | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| A second, private repository as the store (Principle III's "site's own store") | FR-025: fetched text can't be in this public repository or on the site | This repository (public); Cloudflare R2 (no history, a second place to reach); HQ's repository (its background runs would sit next to web text) |
| The agent in its own job with no token, checked from its init event | FR-020 must be enforced by the setup (owner, 4 Dec) | `claude-code-action` (arms the agent with a GitHub token); a claude.ai scheduled task (can't remove merge and push tools) |
| A GitHub App for one PR a week | Short-lived, repository-scoped tokens; PRs visibly from the pipeline; no renewal to chase | A PAT (acts as the owner, expires); `GITHUB_TOKEN` (can't reach another repository) |
| A manifest in every brief, and checks on both sides | The Gate can't see the store; the store can't see the owner's edits until merged | Checking only at PR open (misses edits); a public index of every stored item (needless exposure) |
| The take's refusal in the build as well as the Gate | `main` has no required checks, so a red PR can be merged | A Gate-only refusal (a merge would publish the agent's take) |
| Copying the CV's tokens instead of sharing them | Principle VII forbids importing the CV; lifting tokens to shared touches a live section in a deadline slice | Sharing now (backlog item instead); a different look (FR-003) |

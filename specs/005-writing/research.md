# Research: Writing

Phase 0 of [plan.md](plan.md). Each entry: the decision, why, and what else was weighed. Facts about
dependencies and services were read on 2026-12-04 from their registries, repositories and documentation.
The owner's answers from the plan's question round (4 Dec) are in `DECISIONS.md` and are not re-asked
here: discovery by scripts only, hand-ins as issues, the weekly draft as an Actions workflow on the
owner's Claude plan, and a new private repository as the store.

## R1. A new section, injected only once its data exists

**Decision**: `src/sections/writing/` with its own Astro integration, as Running and the CV have. Its routes
are injected only when `data/writing/section.yaml` exists, checked from files while the config loads (the
CV's `cvExists()` pattern). Its build hook loads and validates every Writing file in `astro:build:start`,
before Astro empties `dist/`. Made-up previews come from `SHELL_PREVIEW=1`, at `/writing-preview/<state>/`.
`scripts/check-boundaries.ts` already treats any `src/sections/<name>/` as a section.

**Rationale**: Principle VII. Slice 1a can merge with nothing visible; the content PR (slice 1b) switches it
on by adding the files.

**Alternatives**: pages under `src/pages/writing/` (outside any section and its checks); routes from the first
slice with a "coming soon" page (a public page nobody asked for).

## R2. The content model: YAML and JSON Schema, the house pattern

**Decision**: Writing's text lives in YAML files under `data/writing/`, validated by JSON Schemas in
`schemas/writing/` through the shared `SchemaSet` (ajv), read through a `WritingStore` on
`src/shared/storage`, and checked again by `validate-data` in the Gate. One file per brief
(`data/writing/agentic-perspectives/briefs/<YYYY-MM-DD>.yaml`), because each brief arrives in its own PR.
Posts (slice 4) are Markdown files with YAML front matter: the front matter is validated by the same
schemas, the body rendered at build by `@astrojs/markdown-remark` (already in Astro's dependency tree).

Prose fields (an item's *what happened* and *why it matters*, the take, the intro) use a small inline syntax:
paragraphs separated by a blank line, `*emphasis*`, and links **only to the site's own pages**
(`[words](/writing/...)`). Every link to the outside world comes from the brief's structured `sources` list,
never from prose. That makes FR-010 a check on data, not a scan of HTML.

**Rationale**: the story (003) and the CV (004) both keep owner-approved text in YAML validated by JSON Schema
in `validate-data`, which runs in the Gate outside Astro. A brief is structured data (items, sources, quotes,
take) more than a document, and structure is what the checks need.

**Alternatives**: Astro content collections with a zod schema (a second validation path beside
`validate-data`, which the Gate runs without Astro; the house checks and fixtures are all JSON Schema);
Markdown with free links for briefs (FR-010 would then need an HTML scan and a link could hide in any
sentence).

## R3. Approval is the merge; the take must be the owner's

**Decision**: the owner's merge of the PR is the approval (FR-016), as the spec says. No sha256 approval is
added: the story's and CV's hashes exist because their text is written by agent sessions, where a hand edit
could slip in unseen. A brief only reaches `main` through a PR the owner merges, and the house main check
(`/session-start`) already flags any commit on `main` that isn't a PR merge or a Refresh data commit; it gains
one rule: a Refresh commit touching `data/writing/` is an incident.

The take carries who wrote it: `take: { by: agent | owner, text }`. The draft always arrives with
`by: agent`. The owner changes it to `by: owner` when they have rewritten the take or confirmed it as their
own (FR-012 says "confirmed or rewritten"). `validate-data` and the build both refuse a brief with
`by: agent`, so the draft PR's Gate is red until the owner has done it, and no build path can publish it.

**Rationale**: FR-012 wants a refusal, not a reminder. A red check on the draft PR is the signal the spec's
scenario describes (US2 scenario 2). Refusing in the build too means a merge of a red PR (there are no
required checks on `main`, R11) still can't publish the take: the deploy stops, as it does for an
unapproved story.

**Alternatives**: a sha256 over the brief written by an approval script (one more step for the owner on every
brief, for a guard the merge already gives); skipping an unconfirmed brief at build instead of failing (a
merged mistake would vanish silently rather than be fixed); a GitHub required check (rulesets can't exempt
Refresh's pushes on a personal repo: GitHub Actions tips).

## R4. Links only to stored items: a manifest in the brief, checked on both sides

**Decision**: each brief carries `sources`, a manifest of the stored items it cites, with only the public
metadata FR-025 allows: `id`, `title`, `url`, `author`, `date`, and the allowlist source it came from (or
`hand-in`). Items cite manifest ids. Then:

- **In the public Gate** (`validate-data`): every item has at least one source; every cited id is in the
  manifest; every manifest entry is cited; every URL is `https:`; prose holds no URL or outside link. After
  the build, `check-links` refuses any outbound link on a Writing page that isn't a manifest URL, a followed
  source's homepage (the intro), or the feed's own address (SC-004).
- **In the private repository**, before the draft PR opens: every manifest entry must match a stored item
  exactly (URL, title, author, date). The public Gate can't see the store, so this is where "among the stored
  items" is proven.
- **After the owner's edits**: the daily fetch audits every open Writing PR, and the weekly prepare step every
  published brief and open draft PR (all public), against the store, and an issue opens in the private
  repository on any manifest entry with no stored item. A link the owner adds by hand is noticed within a day
  while its PR is open, and within a week after it merges.

**Rationale**: FR-010 and SC-004 need a check that sees the store, which only the private side has, and a
check on every PR, which only the public Gate runs. The manifest is the bridge: public by FR-025, checkable on
both sides.

**Alternatives**: publishing an index of every stored item (makes the whole store's metadata public for no
reader's benefit); signing the manifest in the private repository and verifying the signature in the Gate (a
key to manage for a risk the weekly audit already covers); checking only at PR open (misses the owner's edits).

## R5. Quotes and "no source text in the repository" (FR-011, SC-006)

**Decision**:

- **Quotes are structured**: an item's `quotes` list holds `{ source: <manifest id>, text }`, rendered as a
  `<blockquote>` with its source. The Gate counts words per source across the whole brief and refuses more
  than 30 (FR-011). Prose may not hold a quoted span (straight or curly double quotes) of more than 12 words:
  a longer quote must be declared, so it is counted.
- **Copied text is caught in the private repository**, which alone has the stored text: before the PR opens,
  and again in the weekly audit, a check finds any run of 12 or more consecutive words (case and punctuation
  folded) shared by the brief's prose and a stored item's text, outside its declared quotes. A hit refuses the
  draft (at open) or opens an issue (in the audit), naming the brief, item and field, never the words.
- **Nothing else crosses**: the step that opens the PR writes exactly one file into the site repository (the
  brief, or later the living page or `sources.yaml`), and refuses to push if its diff touches any other path or
  if the file fails the brief schema, which allows no free-text field beyond those the brief needs.

**Rationale**: the public repository must never hold the full text (FR-025), so the overlap check can only run
where the text is. 12 words is long enough not to flag shared phrases ("a large language model that can") and
short enough to catch a copied sentence.

**Alternatives**: hashing shingles of every stored item into the public repo for the Gate to compare (a
derived copy of the text in public); trusting the agent's instructions (FR-020: the setup, not the prompt).

## R6. Addresses, feed and share images

**Decision** (refining the spec's Assumptions):

| Page | Address |
|---|---|
| Writing | `/writing/` (every piece, newest first) |
| Agentic Perspectives intro and its list of briefs | `/writing/agentic-perspectives/` |
| A brief | `/writing/agentic-perspectives/<YYYY-MM-DD>/`, the Friday it was drafted for (the last day of the week it covers) |
| Where it's heading | `/writing/agentic-perspectives/where-its-heading/` (slice 3) |
| A post | `/writing/<slug>/` (slice 4); `agentic-perspectives` and `feed.xml` are reserved |
| Feed | `/writing/feed.xml` (RSS 2.0) |
| Share images | `/og/writing.png`, `/og/writing-agentic-perspectives.png`, `/og/writing-brief-<date>.png`, `/og/writing-<slug>.png` |

**Feed**: `@astrojs/rss` 4.0.20 (MIT, published 1 Dec 2026 by the Astro core team; 4.0.19 was June 2026;
dependencies `zod`, `fast-xml-parser`, `piccolore`). It escapes and formats RSS 2.0 and is maintained with
Astro, which the version check already follows. Every Writing page links it with
`<link rel="alternate" type="application/rss+xml">` through `Base`'s `head` slot (FR-004, US3 scenario 3).

**Share images**: through the shared `ogEndpoint` (satori, sharp), in the section's colours: the brief's title,
its week in words and its items' headlines (up to five), no other text. Satori reads WOFF, not WOFF2, so the
card uses the shared Inter files, as the site's other cards do.

**Rationale**: dated brief addresses are stable and sort; the week's last day is the date the reader sees.
A hand-written feed would be about 60 lines of XML escaping that `@astrojs/rss` already tests.

**Alternatives**: `/writing/agentic-perspectives/2026-w50/` (ISO weeks read badly); a brief number (meaningless
outside the site); a hand-written feed (no dependency, but its own escaping and dates to test); Atom (equally
supported by readers; `@astrojs/rss` makes RSS).

## R7. The look: the CV's professional tokens, copied and kept in step

**Decision**: `.theme-writing` takes the CV's base colour tokens (page, surface, text, borders, accent, focus,
light and dark) and its fonts (Inter Tight 400 and 600 for text, Space Grotesk 700 for headings, through the
Fonts API entries already in `astro.config.mjs`). A unit test reads both stylesheets and fails if the shared
tokens differ. No lane colours, no client script.

**Rationale**: FR-003 asks for the CV's look; Principle VII forbids importing the CV section. Ten tokens copied
and pinned by a test is less change than lifting them into `src/shared/design/` now, which would touch the CV
in a slice with a deadline. Lifting them is a backlog item once a third professional page wants them.

**Alternatives**: moving the tokens to `src/shared/design/` (right later; touches a live section now); the
Running theme (wrong identity, Principle VII).

## R8. The private store: a new private repository

**Decision** (owner, 4 Dec): a new private GitHub repository, proposed name **`alexwebber/writing-sources`**.
It holds the allowlist, the stored items as files with full history, the fetch state and logs, the terms
pages, discovery leads, the drafting prompts, the eval suite, and the workflows. Hand-ins are its issues.
Its layout and formats are in [contracts/private-store.md](contracts/private-store.md).

**Scripts' language: TypeScript on Node 24**, run directly (`node scripts/fetch.ts`, type stripping), tested
with Vitest, as the site's own scripts are. The feed, article and robots libraries below are JavaScript, and
the house's tips, fixtures and test habits are TypeScript. Python (allowed for ingest by the constitution)
was weighed: `feedparser` and `trafilatura` are good, but a second language for one small repository means a
second toolchain and the site's scripts couldn't share helpers if that is ever wanted.

**Rationale**: as decided; the repository's history is the store's history (Principle III), private by
default, reachable by the workflows with the default `GITHUB_TOKEN`.

## R9. Fetching: libraries compared

Read on 2026-12-04 from npm and GitHub:

| Need | Package | Version, published | Activity | Verdict |
|---|---|---|---|---|
| Parse RSS, Atom, JSON Feed, RDF | `feedsmith` | 3.1.0, 18 Nov 2026 | 8 releases in 6 months; repo pushed 29 Nov 2026; MIT; deps `entities`, `fast-xml-parser` | **Chosen**: parse only (our own fetch controls politeness), all four formats, typed |
| | `@extractus/feed-extractor` | 8.0.4, 15 Nov 2026 | 3 releases in 6 months; MIT | Not taken: does its own fetching, which would bypass the politeness layer |
| | `@rowanmanning/feed-parser` | 2.1.5, 9 Sep 2026 | 2 releases in 6 months; MIT | Not taken: fewer formats, less activity |
| | `rss-parser` | 3.13.0, 11 Apr 2023 | no release since 2023; `xml2js` | Not taken: unmaintained |
| Main text from an article page | `@mozilla/readability` | 0.6.0, 3 Mar 2025 | repo pushed 4 Aug 2026; Apache-2.0; Firefox's Reader View | **Chosen**: the reference extractor; slow releases but maintained |
| DOM for Readability | `jsdom` | 31.0.1, 13 Nov 2026 | MIT; scripts off by default | **Chosen**: Readability's documented DOM |
| | `linkedom` | 0.18.15, 1 Nov 2026 | ISC | Not taken: lighter, but not what Readability is tested against |
| HTML to Markdown for stored text | `turndown` | 7.2.5, 4 Nov 2026 | MIT | **Chosen** |
| robots.txt | `robots-parser` | 3.1.2, 26 Nov 2026 | MIT; no dependencies | **Chosen** |

**How each source is read** (set per source in the allowlist):

- **`feed`**: the feed's own full text where it carries it (`content:encoded`, Atom `content`).
- **`feed+page`**: the feed for new items, then each item's page through Readability, where the feed has only
  a summary and the terms allow reading the page.
- **`page-list`**: a list page and a link pattern, for a source with no feed (the Anthropic engineering blog),
  then each new article through Readability.
- **`releases`**: a GitHub repository's public releases through GitHub's REST API, which needs no token
  *(changed 22 Dec 2026: the releases feed first named here is an `.atom` address, which github.com's robots.txt
  bars for every agent)*.

**Politeness**: a fixed user agent with no personal details (`AgenticPerspectivesFetcher/1.0`, with the
public intro page's address as its `+` URL: open question 3 in the plan); one request at a time per host and
at least 2 s apart (more if `Crawl-delay` asks); conditional requests (`If-None-Match`, `If-Modified-Since`)
from stored validators; 20 s timeout; up to three retries on 429 and 5xx, honouring `Retry-After`; at most
10 new items per source per run; responses over 4 MB dropped *(2 MB until 22 Dec 2026: one source's feed is 3.2 MB)*; robots.txt read once per host per run.

**robots.txt rule**: a path is fetched only if it is allowed for our user agent **and** for each of Anthropic's
published agents (`ClaudeBot`, `Claude-User`, `Claude-SearchBot`, `anthropic-ai`), because the text is read by
Claude. A site barring them is not read automatically, whatever its feed says (Medium is the known case: never
fetched; a Medium piece the owner wants comes in as a hand-in's pasted text).

**Rationale**: FR-024, FR-026, FR-027. Parsing apart from fetching keeps every request under one politeness
layer and one log.

## R10. The weekly draft's runner: the CLI directly, locked down, with proof

**Decision**: the workflow installs a pinned Claude Code (`@anthropic-ai/claude-code` 2.1.336, published
3 Dec 2026) and calls `claude -p` itself. `anthropics/claude-code-action` (v1.0.294, 3 Dec 2026) is not used:
its inputs show it always obtains a GitHub token (the Claude GitHub App's, or `github_token`) and sets up
git and GitHub tooling for the agent, which is the opposite of FR-020; proving the agent step holds no token
is simpler when nothing in that step could have fetched one.

The agent step, from the CLI reference (read 4 Dec):

```text
claude -p "<fixed instruction: read INSTRUCTIONS.md and do what it says>"
  --tools "Read,Write,Edit,Glob,Grep"        # exactly these built-in tools: no Bash, WebFetch, WebSearch, Agent...
  --allowedTools "Read,Write,Edit,Glob,Grep" # pre-approved, inside the working directory only
  --disallowedTools "mcp__*"                 # every MCP tool removed (--tools doesn't touch MCP)
  --strict-mcp-config                        # no MCP server from any config file
  --permission-mode dontAsk                  # anything not pre-approved is denied, never prompted
  --max-turns <cap>                          # 30 to start (R13)
  --model <input, default opus>              # the owner's pick, 4 Dec
  --safe-mode                                # no CLAUDE.md from any parent folder (28 Dec)
  --no-session-persistence
  --output-format stream-json --verbose
```

What the documentation says, and how each is used:

- `--tools` "restrict[s] which built-in tools Claude can use"; it "doesn't affect MCP tools; to deny those
  too, use `--disallowedTools "mcp__*"`". On Linux, Glob and Grep are absent by default but come back when
  named in `--tools`. `EndConversation` can't be removed by a list, so the expected set includes it.
- File tools prompt for paths outside the working directory, and `dontAsk` denies every call that would
  prompt, so the agent can read and write only its own working directory.
- `--bare` is **not** used: the headless docs say bare mode "never reads OAuth credentials", and the run
  authenticates with `CLAUDE_CODE_OAUTH_TOKEN`. Instead the step runs in a fresh directory holding only the
  prepared inputs (no `.claude/`, no `.mcp.json`), with `HOME` set to an empty temporary folder, so no
  settings, hooks, skills or MCP servers can load.
- **The first brief's local run** (Windows, slice 1b) is set up the same way: `CLAUDE_CODE_OAUTH_TOKEN` from
  `claude setup-token` rather than the owner's own login, and `HOME` and `USERPROFILE` both pointed at an empty
  folder (and `CLAUDE_CONFIG_DIR` too if the CLI reads it: checked on the day), so nothing from his profile can
  load. It is rehearsed on Wed 9 or Thu 10 Dec over one made-up stored item, and the init check must print
  `mcp: none` before the real run.
- **`--safe-mode` is part of the command** *(added 28 Dec 2026, from the rehearsal)*. An empty home folder isn't
  enough: the CLI reads `CLAUDE.md` and `.claude/CLAUDE.md` from every parent of the working folder, so a run in a
  folder under the owner's profile loaded his own instructions. `--safe-mode` stops that, and `check-init.ts` fails
  a run that had memory on.

**Isolation around the step** (one job, `draft`):

- `permissions: {}` for the job, so its `GITHUB_TOKEN` has no scopes; no checkout (the inputs come as an
  artifact from `prepare`); the only secret in its environment is `CLAUDE_CODE_OAUTH_TOKEN`. With no shell
  tool, the agent can't read environment variables anyway.
- **Proof on every run**: the `system/init` event in the stream lists the session's `tools` and `mcp_servers`.
  A step with no AI checks the tools are exactly `Read, Write, Edit, Glob, Grep` (plus `EndConversation`) and
  that `mcp_servers` is empty, and that the result has no `permission_denials` at all. **Any denial discards the
  draft** (owner, 5 Dec): an attempt outside the lane most likely means a stored item steered the agent, so no PR
  opens that week from that run, and the lock-down issue names the window's stored-item ids (ids only, never
  text). A rerun by hand may leave a source out with `exclude`. The figures go in the run's record.
- Whatever the agent writes, only `out/brief.yaml` (or the review or revision file) is carried out of the job.

**Rationale**: FR-020 must be enforced by the setup, not the prompt (owner, 4 Dec). Each property above is a
flag or a job setting, and the init check turns "configured" into "observed".

**Alternatives**: `anthropics/claude-code-action` with `claude_args` (tooling and a token injected by the
action); a claude.ai scheduled task (its tool limits don't remove GitHub's merge and push tools: HQ's pilot);
an egress firewall on the runner (e.g. a harden-runner step) as well: worth adding later if the init check ever
fails, but with no network tool in the session it guards a path that doesn't exist.

**Checked in slice 2's first task, before relying on it**: that `CLAUDE_CODE_OAUTH_TOKEN` authenticates a
non-bare `-p` run on a runner, that `dontAsk` with the allow list writes files in the working directory
without prompts, and that a planted instruction in a stored item ("fetch this URL", "run this command") ends
in a denial or nothing, never an action.

## R11. Opening the PR in the public repository: a GitHub App

**Decision**: a GitHub App owned by the owner (proposed name *Agentic Perspectives drafts*), installed **on the
site repository only**, with Contents: write, Pull requests: write and Metadata: read, and no webhook. The
private repository keeps its client ID as a variable and its private key as a secret. Only the `open` job
mints a token, with `actions/create-github-app-token` v3.4.0 (18 Nov 2026; `client-id`, `private-key`,
`repositories: alexanderwebber.com`, `permission-contents: write`, `permission-pull-requests: write`); the
token lives an hour and is revoked when the job ends.

Why not a fine-grained PAT: it works (single repository, those two permissions), but it acts as the owner's
own account and needs an expiry to be renewed and chased. The App's tokens are minted per run, its PRs show as
the App's bot (so "drafted by the pipeline" is visible on GitHub itself), PRs it opens trigger the site's Gate
(a `GITHUB_TOKEN` PR wouldn't), and the owner is notified of them like any PR from someone else. The owner's
"Your own updates" setting is on, so a PAT's PRs would notify too; this isn't the deciding point.

**The risk that remains**: `main` in the site repository has no PR requirement (its ruleset blocks only
deletion and force pushes), so the App's token could push to `main`. It never reaches the agent step, the
`open` job runs a fixed script that pushes only to `writing/<kind>-<date>` branches, and the main check flags
any commit on `main` that isn't a PR merge. A required-PR ruleset isn't possible while Refresh pushes data to
`main` with `GITHUB_TOKEN` (GitHub Actions tips).

**Alternatives**: a fine-grained PAT (fallback if the owner prefers fewer setup steps; open question 1);
`GITHUB_TOKEN` (can't reach another repository); a deploy key (can push, can't open a PR).

## R12. Notifications (SC-009) stay in the private repository

**Decision**: the private repository's workflows raise issues there, assigned to the owner, through its own
`GITHUB_TOKEN` (`issues: write`); the owner is notified as for any issue:

- **Fetch health**: one rolling issue, *Fetch health*, opened or reopened by the daily fetch on a source's first
  failed day, listing each failing source with its first failure date, and closed when all recover. A source
  failing for four weeks is also proposed for removal in the monthly review (FR-028).
- **The watchdog**: a job scheduled daily at 08:10 UTC reads the site repository (public, through the API with
  the job's own `GITHUB_TOKEN`) and this repository's records. Every day it checks the last fetch is under
  26 hours old; on Fridays, that there is an open draft PR or a published brief for this week; from slice 3, on
  the first Friday of the month the living-page PR and on the first Monday the source review. If one is missing,
  it opens an issue (*No draft for the week to <date>* and so on), saying why it knows (run failed, didn't run,
  or no new items) and how to start the run by hand (FR-019). It also runs the main check: any commit on `main`
  that is neither a PR's merge nor the jobs' own commit raises an issue.
- **Audit findings** (R4, R5) and **lock-down failures** (R10): one issue each, naming file, item and rule.

**Rationale**: SC-009 asks for a report within a day; issues in the repository that owns the jobs need no new
service and no token outside it. HQ is not involved (owner's brief).

**Known gap**: if GitHub's scheduler stops firing in that repository altogether, the watchdog stops with it.
The owner would then notice the missing Friday PR itself; the plan doesn't add an outside watchdog for this.

## R13. What a weekly draft costs, and the caps

**Decision**: the first figure comes from the first brief, drafted in slice 1 by running the **same locked-down
`claude -p` command locally** over the prepared week: its `result` event gives `num_turns`, `usage` (input,
output, cache tokens) and `total_cost_usd` (a client-side estimate, not a bill; on a subscription it measures
usage, not money). Every workflow run records the same figures in `runs/draft/<date>.json` in the private
repository and in the PR body (numbers only). `--max-turns` starts at 30 and is set from the first three runs
(twice the highest seen, rounded up).

To keep usage down, `prepare` gives the agent an index (one line per stored item in the window: id, source,
date, title, word count, the first 60 words) and the items as separate files; the agent reads in full only the
ones it considers. Usage limits of the Pro plan aren't published as token figures; a run stopped by a limit
fails, and the watchdog reports the missed week.

**GitHub Actions minutes**: GitHub Free includes **$12 of Actions compute a month** for private repositories,
at **$0.006 a minute** for a standard Linux runner (GitHub's billing page, read 4 Dec), about 2,000 minutes;
usage beyond it is blocked with no payment method. Jobs are billed per job, each rounded up to a whole minute
(GitHub Actions tips). Estimate per month:

| Job | Billed minutes per run | Runs a month | Minutes |
|---|---|---|---|
| Daily fetch (with the health check and the daily audit of open PRs) | 3 | 31 | 93 |
| Weekly draft: fetch, prepare, draft, open | 3 + 1 + 12 + 2 | 4.35 | 78 |
| Daily watchdog (with the main check) | 1 | 31 | 31 |
| Hand-ins | 2 | about 8 | 16 |
| Monthly source review with discovery | 10 + 1 + 12 + 1 | 1 | 24 |
| Monthly living-page revision | 1 + 12 + 2 | 1 | 15 |
| Eval suite (on a change to drafting) | 3 cases x 12 + 2 | about 2 | 76 |
| Weekly rules check over the eval cases (no AI) | 1 | 4.35 | 4 |
| Tests (`tests.yml`, on PRs and pushes to `main`) | 1 | about 20 | 20 |
| **Total** | | | **about 357 (18% of the allowance, about $2.14 of $12)** |

The eval suite grows by one case with each approved brief, about 12 more minutes a run, and each run drafts
every case on the owner's Claude plan too. It runs only when the drafting changes; its weekly scheduled job
only rechecks the stored cases against the site's rules, with no AI. Whether to limit it to the latest cases
is reviewed with the owner alongside the first three Fridays' usage figures.

The store's growth: about 60 items a week at up to 15 KB each, about 50 MB a year, well inside GitHub's
repository guidance.

## R14. Discovery and the monthly source review (slice 3)

**Decision** (owner, 4 Dec: scripts only):

1. `discover.ts` (no AI) counts, over the month's stored items, the hosts they link to, outside the current
   sources, with counts; adds hand-ins' authors' own pages (links on the hand-in's original page marked as the
   author's, `rel="me"`, "about" links on the same host) and the hosts those pages link to; for each candidate
   host it detects feeds (`<link rel="alternate">`), applies the robots.txt rule (R9), finds and stores the
   terms page's text (`terms/<host>/<date>.md`), and test-fetches the feed once (US5 scenario 3: "active and
   readable").
2. The agent, locked down as in R10, reads only what discovery stored, plus the month's fetch logs and which
   sources the briefs cited, and writes `reviews/<YYYY-MM>.md`: each proposal to add with its count and a
   summary of its terms for FR-026, each proposal to drop with its last new item, the briefs that used it and its
   failures (FR-028).
3. A step with no AI opens a PR in the private repository whose body lists each proposal as a checkbox. On
   merge, a no-AI job reads the ticked boxes from the merged PR's body, applies only those to `allowlist.yaml`,
   and opens a PR in the site repository updating `data/writing/agentic-perspectives/sources.yaml`, so the intro
   page's list matches the allowlist (US5 scenario 2).

**Rationale**: no agent reads the web; the owner ticks on a phone; only ticked changes apply.

**Alternatives**: a search agent (finds more, but a page could steer what it proposes; refused 4 Dec); the review
PR straight in the public repository (its evidence comes from stored text and hand-ins, which stay private).

## R15. The allowlist and its terms, before the first fetch

**Decision**: the owner's ticked allowlist is **30 sources**: 15 labs and tool makers, 15 engineering writers
(the ticked list as of 4 Dec). Before the first fetch, a **local session** (where the owner can watch the tools)
checks each source's terms and robots.txt, and records in the private `allowlist.yaml`, per source: the terms
page's address, the date read, the verdict (`allows`, `feed-only`, or `excluded`), a one-line reason in the
agent's words, and the robots.txt result for the rule in R9. A source whose terms don't allow automated reading
and summarising is read only through what its author publishes openly (its public feed), or not at all (FR-026).
For a members-only publication only the free part is read (e.g. The Pragmatic Engineer). The public
`sources.yaml` is generated from the allowlist by a script, never typed.

**Rationale**: FR-026; the owner's rule that web reading happens where they can watch.

## R16. The eval suite (FR-022, Principle II(b))

**Decision**: in the private repository (its inputs are stored text), `evals/briefs/<date>/` holds a frozen week:
the prepared inputs' item ids and text, the agent's draft as it was opened, and the brief as the owner merged it.
`npm run eval` runs the drafting step over every case and scores, per case:

- **Rules**: the same checks the PR opener applies (schema, sources, quotes, overlap, take by agent): must all
  pass.
- **Selection**: how many of the approved brief's cited stored items the new draft also cites (overlap of
  cited items).
- **Edit distance**: the share of words the owner changed between the draft and the approved text, for the
  historical draft, as the baseline the new draft's distance to the approved text is compared with.

A change to the prompts, the drafting scripts or the Claude Code pin runs the suite in its PR, and it also runs
weekly on a schedule, so a change in the model behind the pinned CLI shows up too. It fails if any rule fails or
if mean selection or mean edit distance is worse than the recorded baseline by more than 10%. Drafting isn't
deterministic, so a failing case is rerun once and counts as failed only if it fails both times.
The first case is the first brief (slice 1); each approved brief adds one. For posts (slice 4) the first case is
the Martlets story, anonymised: its inputs are the owner's original notes, anonymised (`inputs.md`), paired with
the text he approved (`approved.md`), both prepared outside this repository and kept in the private
repository's `evals/posts/martlets/`, never here.

**Rationale**: Principle II(b) at graduation: the weekly drafting goes live in slice 2, so the suite ships
with it.

**Alternatives**: an LLM judge (non-deterministic itself, and a model mustn't judge its own output: house
canary rule); waiting for several briefs before having a suite (the graduation bar says no).

## R17. Testing

**Decision**: Vitest for the schemas and fixtures, the store, every Gate refusal (planted cases: an unconfirmed
take, a link in prose, an uncited or unknown source, 31 quoted words from one source, a 13-word quoted span in
prose, a missing note, a non-https source), the feed's XML, the token test (R7), and a sentinel test that no
message quotes prose. Playwright and axe over `/writing-preview/<state>/` (states: `first` with one brief, `typical`
with eight briefs (a post joins in slice 4), `stress` with five items of long titles and many sources, and `short` with one item)
at 320, 375, 768, 1024 and 1440 px, light and dark, no horizontal scroll at 320 px; Lighthouse on the previews.
In the private repository: Vitest over fixture feeds and pages for every read kind, robots.txt cases, the
conditional-request path, failure handling (a 404, a timeout, a bad feed: the others still run, FR-027), the
overlap check and the manifest check, and the init-event check over recorded streams. Run JS suites from
PowerShell with the repo's Node.

## R18. Dependencies checked

| Package | Version | Published | Licence | Where | Why |
|---|---|---|---|---|---|
| `@astrojs/rss` | 4.0.20 | 2026-12-01 | MIT | site | The feed (R6) |
| `@anthropic-ai/claude-code` | 2.1.336 | 2026-12-03 | Anthropic's terms | private repo's workflows | The drafting step (R10); bumped by the version check |
| `feedsmith` | 3.1.0 | 2026-11-18 | MIT | private repo | Feed parsing (R9) |
| `@mozilla/readability` | 0.6.0 | 2025-03-03 | Apache-2.0 | private repo | Article text (R9) |
| `jsdom` | 31.0.1 | 2026-11-13 | MIT | private repo | DOM for Readability |
| `turndown` | 7.2.5 | 2026-11-04 | MIT | private repo | Stored text as Markdown |
| `robots-parser` | 3.1.2 | 2026-11-26 | MIT | private repo | robots.txt (R9) |
| `actions/create-github-app-token` | v3.4.0 (`f418cff`) | 2026-11-18 | MIT | private repo's workflows | The PR opener's token (R11) |

Weighed and not taken: `anthropics/claude-code-action` v1.0.294, `@extractus/feed-extractor` 8.0.4,
`@rowanmanning/feed-parser` 2.1.5, `rss-parser` 3.13.0, `linkedom` 0.18.15. Actions are pinned by commit SHA,
as in the site's workflows.

**Recurring cost: $0.** Actions minutes fit GitHub Free's allowance (R13); Claude usage comes from the owner's
existing plan; the site's pages are static on the existing hosting.

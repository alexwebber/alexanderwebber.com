# Backlog

Deferred or future work, tracked here so it doesn't get lost or buried in the decisions log.
Each item: what it is, and why it's deferred. When something is picked up, move its entry to
the decisions log in `DECISIONS.md` and remove it from here.

- **Broader CI: full lint on every change.** Path-filtered PR test jobs were adopted on
  2026-10-04 (see the decisions log). Lint and the remaining full-suite runs are still deferred
  per the house default. Revisit once the shared surface area grows.
- **Alert on publish failures, not only fetch staleness.** The `ingest-failing` alert only
  watches `last_success_at` from fetch, so a gate or processor failure on the bot path that keeps
  recurring opens no issue, and `/running/api/freshness` still reads as fresh. Plan: record the
  publish outcome in R2 (e.g. `state/publish-status.json`) and have `alert` include it.
  Owner agreed on 2026-10-17 (PR #23); deferred because it's a separate slice from Phase 2g.
  It happened on 2026-10-24: a zone backfill's publish failed the gate (a `name` key, fixed
  in #53), and no issue opened. The agent was watching that run, so it was caught.
  Spec 003 adds a way in (graduation review, 2026-11-06): a journey chapter's stored figure or link
  names a run or health point, so if the bot later unpublishes it (a run's type changed in
  intervals.icu, a weigh-in deleted), every refresh stops at `validate-data` (or `check-links`)
  until the chapter is edited and re-approved, drilled on a scratch copy. Worth doing before more
  owner text cites bot records.
- **The Running menu wraps on a phone** (2026-11-01). With a sixth item, "Fundraising" sits on a
  second line at 360 px on every Running page, about 36 px taller, and the landing card's Donate
  clears a 360 x 780 first screen by only 3 px. The owner accepted this for now. The menu is shared
  code (`src/shared`), so look at it when CV & Blog add a site-wide nav, which changes it anyway
  (for example, a single scrolling row).
- **Running gear (shoe rotation).** The owner rotates shoes for different kinds of run and
  thinks per-shoe mileage and which shoe each run used could be interesting. intervals.icu syncs
  Garmin gear, so the adapter could carry it. It's a new published category, so it needs the
  owner's approval (Principle VI) and a small spec amendment. Raised 2026-10-18, deferred by the
  owner ("don't worry about that for now").
- **Deploy ordering across workflows** (T086 review, 2026-10-18). Deploys share the `deploy`
  concurrency group, but nothing stops an older build deploying after a newer one. Example: a
  PR merge's Gate deploy (commit A) finishes after a refresh deploy (A plus new data, pushed as
  B). The live pages then lag the data until the next refresh that changes something (usually
  within a day, since wellness changes daily), while "Last updated" still reads fresh. Plan:
  each deploy job skips itself when `main` has moved past the commit it built. Refresh compares
  against the commit it pushed. Rare, and the impact is bounded, so it's deferred to a pipeline
  slice.
- **Privacy scan: Garmin activity IDs** (T086 review). `scan-privacy --provider-ids` checks the
  intervals.icu IDs from `state/run-ids.json`, but not the Garmin `external_id`s, which no file
  in R2 lists. The sanitiser never reads `external_id`, and the log scrubber removes long
  numeric IDs, so this is defence in depth only. Option: record the external IDs in a private
  state file the gate also checks.
- **Faster FIT zone reading on a full reprocess** (2026-10-24). Reading Garmin's zones decodes
  each whole original FIT file with `garmin-fit-sdk` (pure Python), about 3.4 s a run on CI, so a
  `PROCESSOR_VERSION` bump reprocesses ~200 runs in about 11 minutes (and grows with history).
  Normal refreshes only touch new runs, so it's cheap day to day. Options: cache the zones by the
  FIT file's hash in R2, or stop decoding after the session's `time_in_zone` message. Deferred:
  it costs minutes only on a processor bump.
- **Why do archived runs get re-fetched in full?** (2026-10-24). The zone backfill
  (`missing_only`) re-fetched 44 of 201 activities in full, because their list row's hash had
  changed, and rewrote 356 of 383 wellness days. Something in intervals.icu's rows (probably
  recomputed fields) changes after the fact. Check which fields change, and leave volatile ones
  out of the row hash if they don't affect what's published. Deferred: correct, just slower.
- **"Couch to runner" videos (Running)** — educational videos that join the story's chapters. Spec
  003 (`specs/003-journey-story/`) leaves a place for them (FR-053) and makes no hosting decision.
- **A story figure's scale after a scale change** (003 graduation review, 2026-11-06). A stored
  weight or body-fat figure in a journey chapter must carry the attribution of the scale named in
  `section.yaml` today (`garmin_devices.scale`), because health points don't record their device.
  If the owner changes scale, chapters citing older weigh-ins stop validating, and the fix would
  demand the new scale's name for the old reading. Before changing `garmin_devices.scale`, give the
  setting a date (the scale from that day), and check figures against the scale of their `as_of`.
  Deferred: one scale so far, and the PR changing it is stopped by its own gate, not the live site.
- **Training-run photos (Running)** — still deferred. Spec 003 adds photos in story chapters only.
- **Report Spec Kit 1.1.0 Windows issue upstream?** — PowerShell scripts prefer `python3` even
  when it's the Microsoft Store stub, and need PyYAML installed. Worked around locally
  (disabled app execution aliases, `pip install --user pyyaml`).
- **Bound the Health page's data tables** (owner, PR #57). Each chart's "Show data" table holds
  every reading, so `/running/health/` grows about 40 KB gzip a year (54 KB in Oct 2026) and
  reaches the 150 KB page budget in about two years. Plan: keep daily rows for the last year
  and weekly means before that. Revisit by autumn 2027, or sooner if the page passes 100 KB.
- **Security headers** (T147 review, 2026-10-25). The site sends no `Content-Security-Policy`,
  `X-Content-Type-Options: nosniff` or `Referrer-Policy`. They aren't one of the constitution's
  quality bars, and the site has no forms, logins or third-party scripts, so the risk is low. A
  CSP needs care: the inline freshness and countdown scripts need hashes, and the race map loads
  OpenFreeMap tiles and a worker. Could be a `_headers` file in `public/`.
- **Favicon** (T147 review). There is none, so browsers request `/favicon.ico` and get the 404
  page. Pick one when the CV & Blog section sets the site-wide identity.
- **Lift the professional design tokens into `src/shared/design/`** (spec 005 research.md R7, T052).
  The CV and Writing share ten base colour tokens, light and dark, copied into `.theme-writing` and
  pinned by `tests/unit/writing/tokens.test.ts`. Once a third professional page wants them, move them
  to a shared professional theme, import it from both sections and retire the copy check.
- **Check layouts against real data nightly.** Playwright only runs on PRs touching UI paths, so a
  layout check can break on bot-published data and stay unseen until the next such PR (PR #85's
  320 px overflow). Add a small overflow check at 320 px to the nightly Quality run, against the
  live pages. Deferred to keep the fundraising slice focused.
- **Lighter checks for text-only changes** (owner, 2026-11-10). The approved Martlets story, one
  YAML file of text, ran the full PR routine: both Playwright projects over every page and two
  deploy builds for the dist/ comparison, about ten minutes. Look at which checks a change to
  owner text can actually break (its schema, the approval hash, the privacy scan, the one page that
  shows it) and scope `pr-ready --suites` and the PR's CI jobs by path to match, perhaps one
  Playwright spec for the page instead of all of them. Weigh it against what the full run has
  caught (Linux-font layout breaks from content, #135/#137) before cutting anything. Deferred: the
  owner wanted the story shipped in its own session.
- **Make the Playwright suite faster, and keep it from growing without limit** (owner, 2026-12-10).
  Every PR waits on it, and its time keeps climbing. The PR's `playwright` check took 4.3 min on
  #150 (19 Nov), 6.7 on #165 (29 Nov), 10.0 on #168 (1 Dec), 9.1 on #187 and 11.0 on #189 (10 Dec).
  Locally, the CV's specs alone took about 7 min on 10 Dec. There are 33 spec files in two projects
  (`mobile-360` and `desktop`), about 1,300 tests on 9 Dec. Many are skipped in one project (263 of
  892 in a CV and accessibility run). Things to look at:
  - **Tests not worth their time:** the same check repeated at every width and state (the CV's
    landscape tests run at 1024, 1440 and 1920 px for two previews), accessibility sweeps repeated
    in both colour schemes, and tests that unit tests already cover.
  - **Parallelism:** `playwright.config.ts` sets no `workers`, `fullyParallel` or sharding, so it runs
    on Playwright's defaults. Try `fullyParallel`, more workers, and shards across CI jobs.
  - **Running less per PR:** scope the specs a PR runs to the sections it changes, with the full run
    nightly or on `main`. This overlaps *Lighter checks for text-only changes* and *Check layouts
    against real data nightly* above, so weigh them together.
  - **Setup cost:** a build per run, a `goto` per test, waits.

  Measure before cutting: per-spec times from a run's report, and what each slow spec has caught,
  for example the Linux-font layout breaks from content (#135, #137). Set a time budget for the
  check. Deferred: raised during the CV's review session, and it's the maintenance stream's work.
- **`lighthouse-budget.mjs` should say why `astro preview` didn't start** (the harvest, 2026-12-12).
  With a preview already running on another port, it failed with "astro preview did not start on
  :4322" and swallowed the real message ("Another astro preview server is already running"), since
  it starts the child with `stdio: 'ignore'`. Print the child's output when it doesn't start, or pass
  `--force`. Deferred: `astro preview stop` works around it, and it's the maintenance stream's work.

# Decisions log

Every decision made on alexanderwebber.com, oldest first, with the reason behind it. It moved out of
`PROJECT_MEMORY.md` on 2026-11-05, so sessions and subagents no longer load all of it by default.
Read it on demand: search it (`grep -n`) for the topic at hand, or read the recent entries at the
end.

**Frozen on 2026-12-17.** New decisions are one file each in [`decisions/`](decisions/) (its
`README.md` says how), so no PR appends here and none conflict over a shared log. This file stays
as the archive of everything decided before then: nothing is added to it or changed in it.


- **2026-10-03** — Repo created: `github.com/alexwebber/alexanderwebber.com`, private for now
  (public/private decision deferred — see `BACKLOG.md`). Bootstrapped with Spec Kit 1.1.0 plus
  house standards.
- **2026-10-03** — Constitution v1.0.0 ratified (8 principles: house I–II plus Own Your Data,
  Pluggable Providers & Storage, Serverless Gracefully Degrading, Privacy by Default, Modular
  Sections, Authentic Voice).
- **2026-10-03** — Architecture direction: ingest → store → render. Scheduled jobs (every 1–3h +
  manual trigger) pull incrementally into versioned JSON files in git, behind a storage
  abstraction; serverless functions allowed; no visitor request depends on a third-party API;
  no logins (admin via git). Why: providers don't serve the aggregates needed, rate-limit, and
  break; owning data keeps the site fast and durable.
- **2026-10-03** — Running data source: Garmin Connect via `cyberjunky/python-garminconnect`
  behind a provider adapter. Why: only route to health/performance metrics (VO2 max, training
  status, weight, HRV) — Strava's API lacks them and its 2024 terms restrict showing data to
  others; Garmin's official API is business-only. Research (2026-10-03): `garth` and
  `garminexport` are deprecated (Garmin auth change); GarminDB and garmin-grafana are apps built
  on python-garminconnect; the Node `garmin-connect` client is stale since 2024.
  python-garminconnect is actively released (0.3.17, 2026-09-29) with its own auth, MFA, and
  auto-refreshing tokens.
- **2026-10-03** — Stack & hosting: TypeScript static-site framework (Astro favoured) on
  Cloudflare Pages/Workers; Python ingest jobs; domain at Namecheap. Cost not a constraint.
- **2026-10-03** — Privacy: public = race results/PBs, training totals, individual runs, health
  and performance metrics; GPS maps for races only, never training runs.
- **2026-10-03** — Build gate from day one (site build + data-schema validation on every push and
  ingest commit); broader CI deferred.

- **2026-10-03** — Adopted a PR-based workflow: changes go via branches + pull requests rather
  than direct commits to `main` (first three bootstrap commits predate this).

- **2026-10-03** — Caught up with sdd-playbook (house-constitution 0.1.1, house-process 0.3.0):
  added `CLAUDE.md` (auto-loads this file + the constitution), adopted the house working norms,
  and gained the optional lesson-harvest hooks after `/speckit-plan` and `/speckit-implement`.

- **2026-10-03** — Adopted in-the-moment lesson capture (house-process 0.4.0): lessons go into
  *Upstream candidates* as they happen; the harvest hook sends them to sdd-playbook. Lessons from
  setup day were already sent upstream (sdd-playbook PRs #1–#5).

- **2026-10-03** — Adopted the "don't miss important updates" norm (house-process 0.5.0): run
  sdd-playbook `scripts/check-versions.ps1` at session start; core components (Spec Kit, the site
  framework, python-garminconnect) stay current, supporting-tool bumps only when they matter.
  Checked today: Spec Kit 1.1.0 current; gh/uv behind but nothing important — skipped.

- **2026-10-03** — Adopted "the agent orchestrates" and agent-run model canaries (house-process
  0.6.0): the agent owns all process and pulls input from the owner; model selection is
  tested/evolved via `speckit.house-process.model-canary` (on dissatisfaction, new models, ~1 in
  4 high-value steps), logged in `canaries.md`.

- **2026-10-04** — Running spec (`specs/001-running-section`) scoped via three question rounds.
  In: Brighton-led goals hub landing page (Brighton sub-3:30, may tighten to sub-3:20; plus 10k
  sub-45, 5k sub-20, 17.5% body fat, 93 kg, a VO2 max target), goals as a first-class concept,
  training stats with full Garmin run detail, races & PBs (race-only maps and photos), health &
  performance metrics. Race-time goals are achieved by **any recorded effort**, not only races.
  Weight shown as a 7-day moving average; body fat % exact; source is a Garmin Index scale. Lab
  DEXA + VO2 max tests (planned on reaching 93 kg) are shown as reference points against the
  Garmin estimates. Public metrics: VO2 max, training status/load, race predictions, resting HR,
  HRV, body composition. Sleep, stress and Body Battery stay private. History: all Garmin plus
  manual entries for older races. Training runs: date but no start time, no maps, neutral titles.
- **2026-10-04** — Fundraising split into its own spec; platform is JustGiving (Brighton
  Marathon's event page and Martlets' fundraiser setup both use it). The personal journey/story
  and educational "couch to runner" videos are a separate future spec; the landing page links to
  the story once it exists.
- **2026-10-04** — Running plan inputs: raw Garmin data goes to a private Cloudflare R2 bucket and
  never into git; only sanitised, publishable data is committed. Failed-refresh alerts are GitHub
  issues the ingest job opens and auto-closes. A minimal shared site shell (layout, nav, design
  tokens, chart conventions, storage layer) is built inside the Running plan. Tokens are
  preferred over password logins.
- **2026-10-04** — Running plan adopted (`specs/001-running-section/plan.md`): the simpler of two
  canary candidates (owner pick after a blind tie), hardened with the other's best ideas.
  - **Site**: Astro 7.3.5 static, on Cloudflare Workers Static Assets (Cloudflare's recommended
    path over Pages).
  - **Data**: JSON Schema is the single schema source; charts are build-time SVG (no chart JS).
  - **Maps**: race maps are a static SVG plus MapLibre with OpenFreeMap tiles on click.
  - **Ingest**: Python ingest with garminconnect 0.3.17; tokens Fernet-encrypted in the private
    R2 bucket.
  - **Privacy**: opaque public run IDs, so no Garmin IDs are ever published.
  - **Config**: `section.yaml` holds the Running config.
  - **Pipeline**: two stages, fetch (Garmin → R2) then publish (R2 → git → gate → deploy).
  - **First step**: Spike 0 (Garmin from Actions; ≥23/24 runs over 48h); fallback is fetch via
    Task Scheduler on the owner's PC.
  - **Cost**: expected $0/month recurring.
  - **Build gate**: build + schema/referential validation + privacy, image and boundary scans.
    Test suites run locally and at graduation (broader CI stays deferred).
- **2026-10-04** — **Deliberate pin: TypeScript 6.0.3, not 7.0.x.** `@astrojs/check` 0.9.10
  (latest) peer-requires `typescript ^5 || ^6`. Revisit when it supports TS 7 (session-start
  update check).
- **2026-10-04** — Owner confirmed the two plan proposals after PR #6:
  - **Ingest bot commits straight to `main`.** It commits only sanitised data files, only after
    the build gate passes. This is a narrow, deliberate exception to the PR norm, because
    unattended 1–3h refreshes can't wait for a human.
  - **Path-filtered PR test jobs are adopted.** pytest and Vitest run on PRs that touch their
    code. This partly picks up the BACKLOG "Broader CI" item; full lint on every change stays
    deferred.

- **2026-10-04** — Reinstalled house-process 0.7.0 (session boundaries + agent-written
  handoffs) from the playbook's `main` after sdd-playbook #9 merged. The norm and the *Next
  session* block were already in use. The norm's wording now matches the template.

- **2026-10-04** — Harvested 9 lessons upstream:
  [sdd-playbook#10](https://github.com/alexwebber/sdd-playbook/pull/10) (house-process 0.8.0).
  It covers the git extension in bootstrap, the canary usage budget and non-candidate judge,
  feature.json for worktree subagents, the peer-range check, PR checkbox confirmations, and
  agent tips (scheduled workflows, the Bash `for` loop, PowerShell `git commit -F -`). "Fetch and
  branch from `origin/main`" went to the owner's global `CLAUDE.md`. The harvest ran in the main
  conversation, not a subagent, because it needs the owner's picks partway through.
- **2026-10-04** — Installed Spec Kit's core `git` extension (1.0.1), so `/speckit-specify`
  creates its `NNN-name` branch itself. Its auto-commit hooks stay off (default config);
  `.specify/extensions/.cache/` is gitignored. It branches from the checked-out commit, so still
  fetch and start from `origin/main`.
- **2026-10-04** — Reinstalled house-process 0.8.0 from the playbook's `main` after
  sdd-playbook #10 merged. Working norms now include PR checkbox confirmations, the
  interactive-commands exception, and the template's canary wording. This project still doesn't
  opt in to new-model or sampling canaries. The reinstall reordered `.specify/extensions.yml`
  so the `git` commit hooks list before the house-process hooks; no hooks were added or removed.
- **2026-10-04** — Owner answered PR #7's unanswered confirmations:
  - **Brighton target lives in two places.** The hero reads `upcoming-races.yaml`, and
    validation warns if it differs from the goal's target.
  - **Schemas stay in top-level `schemas/`.** This accepts the slight bend of Principle VII.
  - **Spike 0's first Garmin login runs locally on the owner's PC.** It is part of the
    expanded Spike 0 below.
- **2026-10-04** — **Spike 0 compares Garmin with intervals.icu** (owner pick, after a risk
  review). The concern is a Garmin lockout. Research:
  - **Garmin login rate limit (429):** per account, on the login endpoint only. It lasts about
    1h (up to 24h reported) and the official app is reportedly unaffected. It comes from
    repeated password logins, not data reads.
  - **403s:** staleness only; the account isn't affected.
  - **Suspension:** the terms reserve the right, but no personal-account bans were found for
    python-garminconnect.
  - **Strava plus manual stats: rejected.** Strava's November 2024 API terms let a user's data be
    shown only to that user, and Strava lacks the health metrics.
  - **intervals.icu:** an official Garmin sync partner with a personal API key. It provides
    activities with FIT files, weight, resting HR, HRV, sleep and running VO2 max. It lacks
    Garmin training status/load and race predictions.

  Spike 0 now has three parts:
  - **Backup first:** a full Garmin data export, as a new owner prerequisite.
  - **Garmin with safeguards:** first login local, then token-only, at a **3-hourly** cadence.
    S0.3 becomes 16 runs over 48h, and passes at ≥15/16.
  - **intervals.icu coverage check:** connect Garmin to intervals.icu and list which required
    fields the API returns.

  Decide the provider (Garmin, intervals.icu, or hybrid) on that evidence. A switch means
  changing the adapter plus a small spec/plan amendment.

- **2026-10-17** — Upgraded Spec Kit 1.1.0 → 1.2.1, following PLAYBOOK > Upgrading Spec Kit.
  The process: re-init, reinstall `house-constitution` 0.1.1, `house-process` 0.8.0 and `git`
  1.0.1, then restore the constitution, `git-config.yml` and `extensions.yml`. Upstream changes
  that reach us are hardened PowerShell plan scripts (literal paths, empty-plan checks) and a
  deprecated `/speckit-taskstoissues`, which we don't use. The release notes had nothing
  touching presets, extensions or hooks.
- **2026-10-17** — **No usage screenshots** (owner preference). Usage reads near zero at the
  start of a session, so a screenshot there says nothing. The owner says when usage is running
  low, and the agent doesn't ask.
- **2026-10-17** — **Running provider: intervals.icu, not Garmin direct** (owner decision; this
  supersedes the 2026-10-04 Garmin-vs-intervals.icu comparison). Why: it is an official Garmin
  sync partner with a personal API key, so there is no login, token rotation, lockout risk or
  datacenter-IP question. Sticking with a sync partner is the more elegant design.
  - **Garmin direct only on a blocker.** It is considered again only if intervals.icu can't
    supply something required.
  - **Missing metrics become manual entries.** Data intervals.icu lacks (Garmin training status
    and race predictions) becomes owner-entered data the owner updates whenever they like.
  - **Terms checked.** The API terms (effective 2025-10-23) grant a royalty-free licence for
    any lawful use. The one condition: views showing Garmin-sourced data must show Garmin
    attribution per Garmin's brand guidelines.
  - **Full history comes from the Garmin export.** It is loaded into intervals.icu through
    *Settings → Import all Garmin data*, so ingest reads only intervals.icu.
  - **API checked.** It publishes an OpenAPI 3 spec at `https://intervals.icu/api/v1/docs`.
    Activities carry HR zone times, vertical oscillation/ratio, stride, power, training load
    and a `race` flag. Wellness includes weight, bodyFat, restingHR, hrv, vo2max and ctl/atl.
  - **Spike 0 is now one check.** It becomes the intervals.icu coverage check
    (`spikes/intervals/probe.py`), which confirms the API actually returns those fields for
    Garmin-synced data.
  - **Dropped:** the 48-hour Garmin schedule, T003, `FETCH_MODE`/PC fetch, Fernet token
    storage and garminconnect.
  - **R2 stays**, for raw data.
  - **Docs follow the evidence.** The spec, plan and tasks, and the constitution's "Garmin access
    via python-garminconnect" wording (a PATCH amendment), are amended once the probe results
    are in.
  - Upstream #444 also closed on 2026-10-16 as a local `.netrc` misconfiguration, not a Garmin
    block.
- **2026-10-17** — **Spike 0 (intervals.icu coverage) passed**, locally and from GitHub
  Actions. Details are in `spikes/intervals/RESULTS.md`.
  - **Covered:** all required fields for Garmin-synced data. Activities have HR zones, running
    dynamics (incl. GCT), power, load, streams and FIT files. Wellness has weight, body fat,
    resting HR, HRV (rMSSD), VO2 max and ctl/atl.
  - **Missing:** only Garmin training status and race predictions.
  - **Ingest needs a User-Agent.** It must send its own User-Agent, because Cloudflare blocks
    Python's default one.
  - **Fetch stays on Actions.** Actions can fetch directly, so there's no `FETCH_MODE` and no
    PC fallback.
  - **History:** it currently goes back to 2025-10-18 until the Garmin export is imported.
- **2026-10-17** — Owner answers on the intervals.icu gaps:
  - **Training status and race predictions** are manual, dated owner entries in YAML. They are
    shown "as of <date>" and updated whenever the owner likes.
  - **Training load** is intervals.icu's fitness/fatigue/form (ctl/atl), labelled as its own
    model, not Garmin's.
  - **Treadmill runs** (`VirtualRun`) count in totals, goals and the run list, with a
    "treadmill" label. They never get maps and are not PB-eligible unless the owner marks them.
  - **Supporter tier:** revisit at go-live. The owner will definitely become a supporter once
    the live integration works, and the agent raises it at T112.
- **2026-10-17** — **Constitution v1.0.1** (PATCH, via `/speckit-constitution`). The Garmin
  wording now says intervals.icu:
  - **Principle IV:** the example source list names intervals.icu, and the rationale no longer
    claims an unofficial client.
  - **Technology constraints:** ingest gets running data via the intervals.icu API.

  No principle's meaning changed.
- **2026-10-17** — Owner ticked all eight PR #14 confirmations:
  - **Constitution v1.0.1 is ratified.**
  - **Treadmill runs** count toward distance and training goals. They count toward race-time
    goals only if the owner marks the run.
  - **Training effect** is left out. FIT extraction is possible later.
  - **HRV** is shown as "HRV" (rMSSD), with a baseline band only where baseline data exists.
  - **Per-run training load** stays private.
  - **Garmin attribution** also goes on the manual Garmin figures.
  - **Refresh cadence** stays every 2 hours.
  - **FR-031 is narrowed** to the closed list of goal metrics.
  - **Spike 1a's workers.dev subdomain** is `alexanderwebber`.
- **2026-10-17** — Spike 1 and the scaffold run as a **cloud session** (owner pick), to use
  the cloud credits before they expire on 2026-11-05.
- **2026-10-17** — **Pins re-verified at scaffold time (T016).** New dependencies start on their
  current release, so the scaffold adopts:
  - **npm:** astro 7.4.0 (needs Node >= 22.22.0, so `engines` and the docs say that), satori
    0.62.0, maplibre-gl 6.14.0, wrangler 4.151.1, vitest 5.0.5, @playwright/test 1.64.1,
    @axe-core/playwright 4.14.0.
  - **PyPI:** boto3 1.43.114, moto 5.2.4, ruff 0.17.1.
  - **Unchanged:** the rest of the plan's pins, and the deliberate TypeScript 6.0.3 pin
    (`@astrojs/check` 0.9.10 is still the latest and still peer-requires `^5 || ^6`; TS 7.0.2
    is out).
  - **Known advisory:** `npm audit` reports a moderate `fflate` issue (infinite loop on
    malformed ZIP64) via satori. Satori only reads our own build-time inputs, so it's accepted;
    the fix `npm audit` offers is a satori downgrade. Re-check at the next session-start check.
  - plan.md and tasks.md carry the new pins. research.md keeps the original comparison.
- **2026-10-17** — **Spike 1b (T013): size and build time pass, cap unchanged.**
  - **Size:** 5,000 synthetic runs, worst case (all seven series at 600 points), are **~109 MB
    as compact JSON** (~22 KB/run), under the ~150 MB estimate. With 2-space indentation they are
    **~263 MB**, so `PublishedWriter` (T063) writes compact JSON with sorted keys
    (contracts/storage.md updated). Compressed (gzip) they are ~36 MB, roughly what git stores.
  - **Build:** a dummy Astro 7.4.0 build of 5,000 run pages took **~10.5 s** on 4 cores
    (65 MB of HTML).
  - The 600-point downsample cap stays.
- **2026-10-17** — **Spike 1a (T014): the Workers free-plan limit is confirmed at 20,000 files
  per version.** Run from a throwaway branch workflow with wrangler 4.151.1:
  - **12,000 files** deployed to `spike-workers-limit.alexanderwebber.workers.dev` in ~18 s
    (asset upload 11.7 s). It served the first and the 12,000th file
    correctly about 10 s after deploy (one 404 first). Runs 39055362164 and 39055450234.
  - **20,001 files** were rejected by the API (code 10304): "exceeds the Workers Free limit of
    20,000 static asset files per Worker version" (Paid: 100,000).
  - The throwaway Worker was deleted, and the workflow removed. The `alexanderwebber`
    workers.dev subdomain is now registered.
  - The plan's ~6,000 deployed files at 5,000 runs is ~30% of the limit, so no plan change.

- **2026-10-17** — **Phase 2a–2b built** (schemas, storage, validation, scans). Design choices
  the later tasks build on:
  - **Schemas:** shared building blocks live in `schemas/defs.schema.json`. An `x-error`
    annotation holds each node's owner-facing message, and goals use a `type` discriminator.
    List-shaped owner files (goals, upcoming races, overrides, exclusions) can't carry
    `schema_version`, so they are always the current version. Manifest `input_hash` is sha256
    hex. Run series values may be `null` (gaps), and each health metric has a fixed unit.
    `status_override` takes only `active` (keep a goal active despite an automatic achievement).
  - **Store:** `RunningStore` methods are async, so a database-backed store stays a drop-in.
    Absent files mean no data yet. A missing `section.yaml` is a warning, so the gate stays
    green before owner data exists. Any unexpected file under `data/running/` is an error.
  - **YAML:** owner YAML is read with YAML 1.2 core rules in both languages, so `3:30:00` and
    dates stay strings. Python uses `awingest.yaml12`, because PyYAML is YAML 1.1.
  - **Scans:** `scan-privacy` takes the provider-ID map as `--provider-ids=<file>`. Its key-based
    rules skip bundled library code in `dist/_astro/`.
  - **Doc fix:** the contract's example run IDs `k3f9` and `p0rt` didn't match the run-ID
    pattern (base32 has no 0, 1, 8 or 9); they are now `k3f7` and `p2rt`.
  - **Versions:** every npm and PyPI pin is still current (TypeScript stays on its deliberate
    6.0.3 pin). The accepted `fflate` advisory is unchanged (the only fix is still a satori
    downgrade).

- **2026-10-17** — **Phase 2c–2d built** (gate, CI workflows, ingest core). Choices later tasks
  build on:
  - **Node version:** CI reads `.nvmrc` (`22`). `engines` stays the `>=22.22.0` floor, because
    setup-node resolves a range to the newest Node available.
  - **Actions pinned by commit SHA** (checkout 7.0.1, setup-node 7.1.0, setup-uv 10.3.0,
    upload-artifact 7.0.2, download-artifact 8.0.2). setup-uv publishes no major tag.
  - **Gate:** the R2 run-ID map is fetched with the runner's AWS CLI into `$RUNNER_TEMP` and
    deleted after the scan. A missing map is a notice; any other R2 failure fails the gate.
    `gate.yml` deploys the `dist/` artifact the gate job built, so production gets exactly the
    gated build.
  - **Gate logs don't leak:** `scan-privacy` findings give `file:line:column` and the matched key,
    never the caught value. The bot path runs the gate on unpublished data, so its log must not
    carry it.
  - **Errors:** every failure class subclasses `awingest.errors.IngestError` (`code`,
    `exit_code`, `likely_cause`, `action`), shared by provider and archive errors.
  - **Archive ETags** are the MD5 hex of the bytes, so `etag_of(data)` after a `get` is the
    `if_match` value; `if_match=ABSENT` means create-only. S3/R2 answer a failed `If-Match` on a
    missing object with 404, which `R2Archive` maps to `ArchiveConflict`.
  - **Privacy in memory:** provider IDs, raw titles and coordinates are kept out of the normalised
    types' `repr`. Logging scrubs secrets, emails and provider IDs from every caller field.

- **2026-10-17** — **Phase 2e built** (intervals.icu adapter, fetch stage, backfill). Choices
  later tasks build on:
  - **Raw layout:** activity parts are keyed by archive file name (`summary.json` is the list
    row, plus `detail.json`, `streams.json`, `time-at-hr.json`, `activity.fit`). A
    `fetch.json` marker (row hash, part names) is written after all parts, so a marker means a
    complete set. `ActivityRef` gained a private `row` field to carry the list row.
  - **Optional parts:** HR time and the FIT file answer 404 for some activities; the bundle
    then lacks them. HR zones come from `icu_hr_zone_times`; `time-at-hr` is archived, not
    parsed.
  - **Start time:** `start_date_local` is read as Europe/London wall time, so a run abroad keeps
    its own calendar date (only the date is ever published).
  - **Windows:** with no cursor, `fetch` covers the last 14 days; history comes from `backfill`
    (default `--from 2000-01-01`, 90-day windows). Backfill sets the cursors only if none exist,
    and never touches `last_success_at` or `public/freshness.json`.
  - **Failures:** one failing activity makes the run `partial` (exit 0) and holds the activity
    cursor, so it is retried. Three network failures in a row end the run. A 429 with a
    `Retry-After` of 60 s or less is waited out in-run; otherwise `rate_limited_until` is
    recorded (15 min without the header) and runs exit 11 without calling the provider until
    it passes.
  - **Freshness:** only a successful run whose window ends today sets `last_success_at` and
    rewrites `public/freshness.json` (so an old `--reimport` window doesn't claim freshness).
  - **Wellness:** a day with no approved values isn't archived, so it can't blank a stored day.
  - **CLI:** `fetch` and `backfill` are wired now (part of T066), with `--archive r2|local` and
    `--archive-dir` (default `$AWINGEST_ARCHIVE_DIR` or `.archive`, gitignored).
  - **New pin:** `tzdata` 2026.5, because Windows has no system time-zone database and the owner
    runs `backfill` locally.
  - **Checked against real data** (throwaway workflow, run 39060846318: full backfill into a
    runner-local archive, nothing written to R2): 189 runs (137 `Run`, 52 `VirtualRun`) and 367
    wellness days fetched in ~20 min with no failures, and all 189 normalised. Every run had
    all five parts. `latlng` is lat in `data` and lon in `data2`. An incremental `fetch`
    straight after found nothing new. History still starts in Oct 2025 (T150 pending).
  - **Cadence is doubled:** intervals.icu keeps Garmin's running cadence as strides per minute
    (median 78); the published schema wants steps per minute.
  - **Calibrated streams are scaled:** when the `distance` stream ends more than 0.5% from the
    summary distance (one run was 1.2 km off), the stream is scaled to the summary.
- **2026-10-17** — Owner confirmed PR #19: **computed average power matches Garmin Connect**
  (six recent runs, 518–591 W, from the `watts` stream mean). Reference run for the publish
  stage: the 2026-10-17 5k (5,010 m, harder effort) shows **677 W average and 1,036 W max** in
  Garmin Connect. Use it as a check value once power is published (the normaliser keeps the
  per-sample `power`, so a max can be derived if wanted).

- **2026-10-17** — **Phase 2f built** (processor, publish stage, alerts, CLI). Choices later
  tasks build on:
  - **Races:** a `race.yaml` linked by `run_id` makes the run a race by itself, because Garmin
    sync never sets intervals.icu's race flag. `designate: not_race` un-designates it, and a
    `run-overrides.yaml` `is_race` wins over both. Owner confirmation asked in the PR.
  - **Best pace** is the fastest kilometre (the 1 km best effort) if plausible, else the average.
  - **Plausibility:** the threshold is 0.85 x the current men's world record, rounded down to the
    second (so it errs towards plausible). Other distances scale with Riegel's formula.
  - **Weight average:** one decimal; points run to the last day with any wellness data.
  - **Edited start dates:** a run keeps the date in its ID, because IDs are never reassigned and
    the gate requires the prefix to match. The process log says `run_date_changed`.
  - **Unpublishable runs:** no distance or duration means no published file and no ID.
  - **Failure handling:** one activity that fails to normalise makes the run `partial` and keeps
    its last good file. Invalid owner or published data writes nothing (exit 20). An unreadable
    ID map, or a missing one while runs are published, aborts (exit 14).
  - **Idle runs change nothing:** `processed_at` and `refresh.json` change only with data, so a
    refresh that finds nothing new makes no commit.
  - **Writer:** stages the new tree beside the published one (hard links for unchanged files) and
    swaps it in. The `published.staging`/`published.old` folders are gitignored.
  - **Python validation:** `awingest.schemas.SchemaSet` validates owner and published files.
    Its messages give path and rule, never the value.
  - **Size:** a 1 Hz marathon sanitises in under 0.1 s, to a 17.6 KB file.

- **2026-10-17** — Owner confirmed PR #21's three points:
  - **Linked races:** a `race.yaml` with `run_id` makes the run a race by itself.
  - **Best pace** is the fastest kilometre.
  - **Weight average:** days stay in even when their 7-day window holds only one or two
    weigh-ins (so the first day shows that weigh-in exactly). The owner isn't worried about
    privacy here, so the spec's rule stands: a day is left out only when its window has none.

- **2026-10-17** — **Phase 2g built** (refresh workflow, freshness Worker). Choices later tasks
  build on:
  - **Only one job can write.** `publish` (process, `publish-check`, gate, path check) runs with
    `contents: read`, because it runs npm and ingest code. `commit`, the only job with
    `contents: write`, runs just git and tar: it unpacks the gated tree, checks the paths again
    and pushes `HEAD:main` from the gated commit. If `main` moved, the push is rejected and the
    next run re-publishes.
  - **Branch runs are fetch-only.** A run on any ref but `main` behaves like `fetch_only: true`, so
    a branch can't publish. T070's Actions half ran this way, before merge.
  - **Fetch failures don't block publishing:** `publish` runs unless the run is cancelled, so
    archived data and owner edits still publish. A failed fetch still turns the run red.
  - **Worker:** the R2 record is re-shaped to the contract's two fields; a missing or malformed
    record is a 503 (`no-store`). `HEAD` is answered; other methods get 405.
  - **No rulesets to bypass:** the repo is private on the free plan, where rulesets aren't
    available, and classic branch protection is off.

- **2026-10-17** — Owner ticked all four PR #23 confirmations:
  - **Merging starts publishing.** The 2-hourly schedule publishes what R2 holds, ahead of
    T085's full backfill.
  - **A failed fetch turns the run red**, even before the 24-hour `ingest-failing` issue opens.
  - **Publish-failure alerts go to the backlog.** The alert only watches fetch staleness for now.
  - **T070's local half is dropped**, so T070 is done.

- **2026-10-17** — **Phase 2h built** (the shared shell). Choices later tasks build on:
  - **Tokens:** the dataviz reference palette, re-validated against our surfaces and the Running
    warm ones. Light slots 3–5 are below 3:1, so charts that use them carry direct labels or the
    table. Single-series Running charts use `--running-series` (slot 2, orange). Dark mode
    follows the OS only (a toggle would need JS). A Vitest suite enforces AA contrast for every
    token pair in both themes.
  - **Charts:** a stretched SVG (`preserveAspectRatio="none"`, non-scaling strokes) draws the
    lines. Labels, dots and columns are HTML placed by percentage, so text is real-size at 320 px
    with no JS. Native `title` tooltips are the hover layer, and the `<details>` table is the full
    data view. Minor x labels hide below 40rem. Range switching is CSS `:has()` over native
    radios.
  - **Share images:** satori (WOFF Inter 5.3.0; it can't read WOFF2) then sharp PNG.
    `ogEndpoint()` makes a static endpoint, and `ogPath('/running/goals/')` gives
    `/og/running-goals.png`.
  - **Freshness:** without JS, `LastUpdated` shows `last_success_at_build` from `refresh.json`,
    with the stale notice decided at build time (the daily rebuild keeps it honest). The script
    (~680 B, inlined) takes the later of the live and build values. On failure it leaves the
    page as built. The instant is epoch milliseconds, because run pages can't hold ISO
    datetimes (scan-privacy).
  - **Garmin attribution placement** (T152): title level. It goes under each page's `<h1>`
    (`SectionLayout garmin`) and also at each chart, tile or card heading (`ChartFigure` source
    slot), plus in share images showing Garmin data. Text only: "Source: Garmin [device]", or
    "Derived in part from Garmin device-sourced data" for fitness/fatigue/form. Why: the
    guidelines (V 6.30.2025) want "Garmin [device model]" next to the primary heading of every
    data view, cards and charts included, and accept text instead of the logo. They were read
    through excerpts, because the sandbox and WebFetch can't reach developer.garmin.com, so
    re-check the PDF at T112.
  - **Testing:** `vitest.config.ts` uses Astro's `getViteConfig`, so Vitest renders `.astro`
    components with the container API. `/shell-preview/` (synthetic data) is injected only
    when `SHELL_PREVIEW=1`, and the `tests.yml` Playwright job builds that way. The deploy build
    never does.
  - **No site-wide nav yet.** The header carries the site name, and each section passes its own
    nav (one section can't list others, by Principle VII). A site nav comes with CV/Blog.
  - **Versions:** every npm pin is still current, and TypeScript stays on 6.0.3
    (`@astrojs/check` still peer-requires `^5 || ^6`). The `fflate` advisory via satori is
    unchanged and still accepted: satori now runs, but only reads our own fonts and card text,
    never ZIP archives.

- **2026-10-18** — Owner ticked all four PR #25 confirmations:
  - **Garmin attribution placement** is OK: title level, under each page heading and at each
    chart, tile or card heading, plain text. Re-check the PDF at T112.
  - **Device names: yes.** No models were given yet, so the next session asks which watch(es)
    and which scale. Until then the text stays "Source: Garmin".
  - **Running's warm look** is OK as a starting point.
  - **Dark mode follows the OS setting only**, with no toggle.

- **2026-10-18** — **Back to local sessions** (owner). The owner has a large local allowance and
  has used much of the cloud credit, so sessions run locally on Windows again.
- **2026-10-18** — **Garmin devices in the attribution** (owner answers):
  - **Kit:** a Venu X1 watch, an Index S2 scale, and an HRM 600 strap (new).
  - **Runs publish their own watch.** The new `device` field comes from intervals.icu's
    `device_name`. Only a plain Garmin model name is kept, with the "Garmin " prefix stripped.
    Recent history shows Venu X1 (236 activities) and Venu 2 Plus (43), so naming today's kit on
    every view would have mislabelled older runs.
  - **Multi-run views** list their watches, newest first, falling back to plain "Garmin" past
    three.
  - **Weight and body fat** name the scale from `section.yaml` `garmin_devices.scale`
    (`Index S2`; it has always been the S2). T106 writes it when it creates `section.yaml`.
  - **Watch wellness and manual figures** say plain "Garmin".
  - **The HRM 600 isn't named**, because the recording device is the watch.
  - **Shoes and gear** went to the backlog.
- **2026-10-18** — **`PROCESSOR_VERSION` in the input hashes** (T086 review). Bumping it makes
  the next scheduled refresh reprocess everything, so a processor change (like `device`) needs no
  manual `process --all`. It is now 2.
- **2026-10-18** — **Scheduler and Actions minutes** (owner picks):
  - **Watch the schedule for a day.** GitHub fired only the 22:17 slot (at 00:03) and the 04:17
    slot (at 04:37), and dropped the 00:17, 02:17 and 06:17 slots. If gaps over 3 h persist, the
    agent raises a PR in which the freshness Worker's Cloudflare cron dispatches `refresh.yml`.
    That needs a fine-grained token with Actions: write on this repo only.
  - **Minutes are monitored.** The private repo meters Actions: a refresh bills about 3 minutes,
    or 5 when it publishes, so roughly 1,200–1,500 a month against GitHub Free's 2,000. Once the
    owner grants `gh` the `user` scope, the agent checks usage each session and warns before the
    limit.

- **2026-10-18** — Owner ticked all three PR #27 confirmations:
  - **Each run publishes its watch model** (`device`), a newly approved public field.
  - **Two review findings stay in the backlog:** deploy ordering across workflows, and Garmin
    `external_id`s in the provider-ID scan.
  - **`gh` has the `user` scope**, so the agent reads Actions minutes each session.
- **2026-10-18** — **Refresh trigger: Cloudflare cron dispatches `refresh.yml`** (PR #28). The
  watch-for-a-day check failed: after 04:37 UTC the 06:17 and 08:17 slots were dropped too (a
  4 h 10 min gap and counting).
  - **Worker cron** `17 */2 * * *` POSTs a `workflow_dispatch` on `main`. The token is a
    fine-grained one with Actions: write on this repo only, held as the Worker secret
    `GITHUB_DISPATCH_TOKEN`. The ingest still runs on Actions. Free plan: 5 crons per account,
    and this uses 1.
  - **`schedule` is a thinner backup**, `47 1-23/6 * * *`. A `guard` job (schedule events only,
    about 1 billed minute) skips the run if a dispatched run started in the last 150 min. If
    none has started in 6 h, it opens a `refresh-trigger-failing` issue, which closes itself
    once dispatches resume. Why every 6 h, not every 2: a guard on every 2-hourly slot would
    cost about 360 minutes a month against GitHub Free's 2,000.
  - **Failures are visible:** a failed dispatch logs `refresh_dispatch_failed` (code, status,
    likely cause, action, never the token) and fails the invocation. Worker logs are on
    (`observability.enabled`).
- **2026-10-18** — Owner ticked all three PR #28 confirmations. The dispatch token has a
  **1-year expiry: 2027-10-17 23:00 UTC** (18 Oct UK time). GitHub offers no expiry, but
  advises against it. The agent raises a new token a week before; if it lapses, the backup
  schedule keeps refreshing and the `refresh-trigger-failing` issue opens within 6 h. The secret
  was set with the Cloudflare API token from the setup file (no `wrangler login`), and a test
  dispatch with it returned 204.
- **2026-10-18** — **Credentials printed into a session transcript** (not the repo, any log or
  PR): a shape check showed the R2 access key and secret, the Cloudflare API token and the
  intervals.icu key. Only the owner has access to the chat, so they were kept at first, then
  all replaced before the repo went public (2026-10-25, "Credentials rotated").

- **2026-10-18** — **Phase 3 goal answers** (owner question round; goals not yet written):
  - **Featured, in priority order:**
    1. Brighton sub-3:25 (`upcoming-races.yaml` `target_time: "3:25:00"`)
    2. Half sub-1:40 (new)
    3. 10k sub-43
    4. 5k sub-20 (already achieved: 19:44 on 17 Oct 2026, track run `2026-10-17-ofka`; the
       goal finds it, so no override is needed)
    5. Weight 93 kg (`at_most`)
    6. Body fat 17.5% (`at_most`)
    7. VO2 max 52.5 (`at_least`, "superior" for the owner's age; Garmin reports whole numbers,
       so it counts at 53)

    With the 5k achieved, the six active goals fit `featured_goal_limit: 6`.
  - **VO2 max 55 comes next.** The agent adds it at the review after 52.5 is achieved.
  - **Progress start: October 2025.** `created: 2025-10-01` on weight, body fat and VO2 max, so
    the start doesn't jump back years when the Garmin export is imported.
  - **Build start:** `section.yaml` `build_start: 2026-09-05`, when the owner's Garmin Coach
    plan started. The current block ends on 26 Dec with a fast solo half, and then the Brighton
    block starts. No other races are planned.
  - **Lab VO2 max test:** some time in the new year, recorded as a lab reference point.
  - **Still needed:** Garmin training status and race predictions (T154).
- **2026-10-23** — **The 17 Oct track session never reached intervals.icu** (three Track
  Running activities: a warm-up, a 19:44 5k and a cool-down). intervals.icu had no activity of
  any type that day, while later runs synced normally. So Garmin didn't push those activities
  to intervals.icu. The owner uploaded the FIT files on the Calendar page, and a dispatched
  refresh published them.
  - **Stay on intervals.icu** (agent recommendation; the owner had asked about Strava).
    Strava's API terms forbid showing data to others, and Strava receives Garmin's activities
    by the same partner push, so it wouldn't be more complete.
  - **Audit at T150:** compare every run in the Garmin export with intervals.icu, to size the
    gap and decide whether ongoing detection is needed. A daily Garmin-direct activity-list
    check is an option, used only to raise an issue, never as a data source.
  - **Device override:** manual uploads have no intervals.icu device name, so
    `run-overrides.yaml` gained `device`, which wins over intervals.icu's (owner: Venu X1 for
    the three runs).
- **2026-10-23** — **If Actions minutes still run close to the limit** (owner, PR #31): first
  move the refresh to every 3 hours (the constitution allows 1–3 h). After that, weigh making
  the repo public against paying a few dollars a month.
- **2026-10-23** — **T154 entered:** Garmin training status Productive, and race predictions
  5k 19:31, 10k 40:56, half 1:32:01, marathon 3:25:18, all read on 2026-10-23
  (`manual-metrics.yaml`).
- **2026-10-23** — **Brighton target tightened to sub-3:20** (owner), from sub-3:25. Both places
  changed together: the goal (now `brighton-sub-3-20`, no other file used the old ID) and
  `upcoming-races.yaml` `target_time: "3:20:00"`.

- **2026-10-23** — **Phase 3 (US2 Goals) built** (`001-goals` PR; implement subagent about
  265k tokens). Choices later tasks build on; the owner confirms them in the PR:
  - **The achieved 5k is featured** (owner, PR #33 comment: "a major milestone"), back at
    priority 4. `section.yaml` was written early to set `featured_goal_limit: 7`, with the
    known focus race, build start, charity and scale. The other seven confirmations were
    ticked.
  - **`created` limits achievement too:** only data on or after it counts, so the Garmin
    export can't achieve a goal with an old reading.
  - **Race-time progress** is target ÷ fastest time (46:00 against 43:00 is 93%), with the
    gap in words. An effort counts only if its time rounded to the second is under the target.
  - **Body fat's headline** is the latest reading; the 7-day mean only drives progress.
  - **Validation at build start:** the Running integration validates all data in
    `astro:build:start`, because Astro 7 empties `dist/` before rendering, so a bad goal would
    otherwise wipe the last good build (US2.7).
  - **Run links** wait for T102's run pages (`links.ts`), so there are no dead links.
  - **Real data:** 5k achieved 17 Oct 2026 by `2026-10-17-ofka`; half 1:47:21, 10k 46:00,
    weight and body fat 7–8% of the way, VO2 max 52 (80%); Brighton has no marathon effort yet.

- **2026-10-23** — Upgraded Spec Kit 1.2.1 → 1.2.3, following PLAYBOOK > Upgrading Spec Kit
  plus the project's notes on its missing steps. The process: re-init, reinstall `git` 1.0.1,
  `house-constitution` 0.1.1 and `house-process` 0.8.0, then restore the constitution,
  `feature.json`, `git-config.yml` and `extensions.yml` (the hooks were identical, only
  reordered). What reaches us: `-LiteralPath` in the PowerShell prerequisite and task scripts
  (bracketed feature paths). The skills came out unchanged.

- **2026-10-23** — **Phase 4 owner picks** (question round before implement):
  - **Daily rebuild rides the refresh.** T105 drops the separate `rebuild-daily.yml` (two crons,
    gate + deploy, about 8–10 minutes a day). The 00:17 UTC catch-all refresh, which already
    publishes daily, also deploys its gated build when no data changed: about 1–2 minutes a day.
    00:17 UTC is after UK midnight in BST and GMT. Without JS the countdown can lag by up to
    about 1h20 in summer; the client-side countdown corrects it.
  - **Landing goal layout:** one column on phones. Wider, the Brighton goal spans the full width
    as the lead card, and the other six sit in a 2-column grid.
- **2026-10-23** — **Phase 4 (US1 Landing) built** (`001-landing` PR; implement subagent about
  360k tokens). Choices later tasks build on; the owner confirms them in the PR:
  - **Achieved featured goals stay on the landing page** in priority order (celebratory card);
    "newly achieved" adds a tint and a "New" badge for 14 days. `featuredGoals()` no longer drops
    achieved goals.
  - **Compact landing goal cards:** what's left ("3:00 to go"), now vs target, the Garmin
    prediction, the bar and the deadline. The progress sentence is screen-reader text only. The
    Goals page cards are unchanged.
  - **Training build chart** starts at the first published run when data starts after
    `build_start`, with a note, rather than drawing zero weeks (until T150's history import).
  - **Latest-run card** shows the longest run of a multi-run day (runs have no start time), with
    "One of N runs that day".
  - **Run pages** (`/running/runs/<id>/`, shared `/og/running-run.png`) sit in the landing area of
    the route registry until US3's Training area takes them. Registry areas gained optional
    `description` and `inNav`.
  - **After race day** the hero drops the Garmin prediction and shows the official time, else the
    linked run's elapsed time.
  - **T105:** the refresh's `decide` step outputs `daily=true` in UTC hour 00, and `deploy` also
    runs when that run's commit was skipped. No new jobs.
  - **T106 warning** ignores retired and hand-achieved goals.
  - **Inline spacing:** Astro strips line-break whitespace between inline elements, so explicit
    `{' '}` spaces were added (also fixing "17 Oct 2026New" on the Goals page).
- **2026-10-23** — **First look at the live site** (owner feedback, after #38):
  - **Garmin's predictions are for today**, not forecasts for race day. They now read
    "Garmin: 3:25:18 if raced today (23 Oct 2026)" in the hero and goal cards (owner's pick of
    three wordings); the full goal card's label is "Garmin race predictor".
  - **Efforts inside a longer run are labelled** "(in a longer run)" when the run is more than 5%
    longer than the effort's distance (`Effort.inLongerRun`). The owner's 46:00 10k came from a
    10.74 km tempo run, and they've never attempted a fast 10k. 5% clears normal GPS overrun on a
    real attempt (1–3%).
  - **History backfilled now, not after T150.** The half showed 1:47:21 because the site only
    held runs from 3 Oct 2026; the owner's best is 1:43:52 (5 Apr 2026). Two `refresh.yml`
    re-imports (2025-10-01 to 2026-04-30, then 2026-05-01 to 2026-10-02) pull everything
    intervals.icu holds. The Garmin export's older history still follows at T150.
  - **Body fat uses its 7-day average throughout** (owner pick; this replaces Phase 3's "body
    fat's headline is the latest reading"). The card said "8.7% to go" (from the 26.2% average)
    next to "Now 26.0%" (that day's reading). "Now" is now the same average, labelled
    "(7-day average)" like weight, so every figure on a card agrees.
  - **History backfilled:** both re-imports succeeded (19 min of fetch for Oct 2025 to Apr 2026),
    so the site has **197 runs** back to October 2025, and the training build fills from 5 Sep.
  - **Best efforts use timer time** (owner pick; replaces the plan's elapsed-time rule). The April
    half read 1:46:02 because two watch pauses (71 s and 70 s) counted; the owner's figure was
    1:43:52, and intervals.icu's `icu_recording_time` for it is 6,231 s (1:43:51). A watch pause
    shows in the time stream as a jump with almost no distance, so `track()` leaves out any gap
    over 1 s covering under 0.5 m/s. A throwaway check on all 197 runs found these jumps match
    the paused time to within 5 s in 168 runs. A stop with the watch running still counts, and
    races keep their official times. `PROCESSOR_VERSION` 3 makes the next refresh reprocess
    everything.
- **2026-10-23** — **No full Garmin history import; audit the last year instead** (owner
  decision, after asking whether the import was safe). The full import would add no PBs (none
  before 2025) and no goal data (goals ignore data before `created`, 2025-10-01), and the owner's
  fitness only started in October 2025. It isn't risk-free either: intervals.icu's FAQ lists
  re-imports as a cause of duplicate activities, a bulk import is hard to undo in the account,
  and the backfill would cost a few hundred Actions minutes.
  - **History starts at what intervals.icu holds** (from 2025-10-18). Wellness history stays as
    it is.
  - **The export is audited** (T150 rewritten): its activity list is compared with the published
    runs from 2025-10-01, and missing runs are uploaded as FIT files (the 17 Oct route). The zip
    stays outside the repo as the owner's backup.
  - **No older races** to enter by hand (owner).
  - Spec (History assumption, SC-009) and tasks (T150, T085) amended.
  - **Audit result** (export of 468 activities, 2016-02-15 to 2026-10-23; 199 runs since
    2025-10-01): **nothing is missing from 2025-10-18 on**. 195 runs match by date and distance
    (within 3%). The 4 misses are treadmill runs on 7, 9, 12 and 14 Oct 2025, before
    intervals.icu's history starts; their FIT files were found in the export by start time,
    and the owner uploads them (device override Venu 2 Plus, as that month's runs show).
  - **Two runs hidden:** the two published runs with no matching export run (8 and 15 Mar
    2026, about 2 km) weren't the owner's own runs. Garmin logged them as "Other", and
    intervals.icu typed them as runs. Owner: ignore them, so `run-overrides.yaml` hides them.
- **2026-10-23** — **Phase 5 guided site review** (owner, on phone and desktop). Every figure
  agreed with Garmin Connect. Answers, built in the `001-review-fixes` PR:
  - **Seven landing goals stay** (SC-001 is fine).
  - **Newly achieved goals lead.** For their 14-day "New" window they come first on the
    landing page (full width, above Brighton), with a larger medal and title and the achieving
    figure in large type, and in a "Just achieved" section at the top of the Goals page. Then
    they drop back to their priority place. On wider screens a lone last card spans its row.
  - **Start values:** progress for weight and body fat runs from the start of the current
    journey, 2 Jun 2025 (127.6 kg, 33.7%), dated on the card. New goal fields `start_date`
    (needs `start_value`) and `all_time_start` (a reference only, shown as "32.1 kg down since
    31 Jan 2023 (133.2 kg)"). The owner remembered about 128 kg and 34% in Jun 2025 and 133.2 kg
    in Feb 2023; the Garmin export's weigh-ins gave the exact values and dates. No 2023 body
    fat was estimated (Principle VIII). VO2 max's start (37, Oct 2025) was confirmed. `created`
    stays 2025-10-01, so only data from then counts toward achievement.
  - **Race targets read "sub-3:20"** (runners' shorthand, and it matches the hero), not
    3:19:59. Achievement is unchanged: any time under 3:20:00. Gaps still run to the target
    line ("3:43 to go", "3:43 off sub-1:40").
  - **Prediction wording:** "Garmin predicts 3:25:18 at current fitness (23 Oct 2026)",
    replacing "if raced today", which still read as unclear.
  - **CI:** the Playwright job's `--with-deps` apt install stalled in the font packages on
    PR #44 (10 minutes) and again on #45, where apt timeouts didn't help. The job now installs
    Chromium without `--with-deps` (the runner image's Chrome brings the libraries), with a
    5-minute step limit.

- **2026-10-23** — **T110 graduation review done** (`001-graduation-review` PR). Choices later
  work builds on:
  - **Unreached targets cap at 99%.** An unreached goal's progress fraction stops at 0.99
    (`UNREACHED_MAX`), so the bar, its `aria-valuenow` and the words never say 100% early
    (93.1 kg from 127.6 kg is 99.7%). A race time that rounds to the target (42:59.6 against
    sub-43:00) doesn't count, and reads "Under a second to go", not "Beaten by 0:00".
  - **Pins:** Astro 7.4.2 raises its Node floor to 22.23.4 for the October 2026 Node security
    releases, so `engines` follows. Every `setup-node` step now has `check-latest: true`: with
    `.nvmrc` at `22`, setup-node took the runner's cached 22.23.3, so PR #46's first CI run
    failed (the refresh's publish would have too). Also `@astrojs/check` 0.9.12 (still TypeScript `^5 || ^6`, so
    the 6.0.3 pin stays), wrangler 4.152.0, maplibre-gl 6.15.0 and satori 0.63.2 (still the
    same `fflate`, so the accepted advisory is unchanged).
  - **Lighthouse budget runs locally** on Windows now (bins run with `node`, not `npx`).
  - **Playwright needs `SHELL_PREVIEW=1`** in the build it tests, as `tests.yml` does; a
    deploy build fails the 28 shell-preview cases.
- **2026-10-24** — **The Lighthouse budget judges a miss on the median of three runs**
  (`001-landing-perf` PR). After #46, the PR check's landing page scored 87, 77 and 84, all of it
  total blocking time, with no script files on the page. The same build scored 100 locally (even
  on Node 22.23.4 and at 12x CPU slowdown) and against production on the same runner. The build
  output was byte-identical under Astro 7.4.0 and 7.4.2, and the runner image wasn't the cause.
  A page under budget is now measured twice more (median decides), and failures name the
  metrics behind them. The real cost was the landing page's `Countdown` script: it set up `Intl`
  with a time zone and rewrote the day count on every load, forcing a relayout after first paint
  (about half the page's blocking time at 16x CPU slowdown). It now does nothing while the
  visitor's clock is inside the build's own UK day (`data-day-from`/`data-day-to`, from the new
  shared `londonMidnight()`), so it only works in the hour or so after UK midnight before the
  daily deploy, or on an old build. On the 2-core runner the page sat near the 90 line, so it
  failed after #46 on noise alone.
- **2026-10-24** — **Go-live set-up** (T004 done, T112 built in the `001-go-live` PR):
  - **Nameservers:** the domain is a Cloudflare zone (Free plan) and stays registered at
    Namecheap (Cloudflare's "Transfer a domain" isn't wanted). It had no records, no email and no
    DNSSEC, so nothing was carried over.
  - **AI crawlers allowed** (owner pick): search, agent and training bots are all "Allow", with
    Bot Preference Sync on. Everything on the site is public by design, and being known to AI
    models can help the CV and blog be found. It can be changed any time in the zone.
  - **`www` → apex** is the zone's "Redirect from WWW to root" template rule (301, query string
    kept), set in the dashboard. Cloudflare's docs recommend a redirect rule, because a Worker
    custom domain only answers on its exact hostname. `www` is also a custom domain, so it still serves the site if the rule is
    ever lost. *Always Use HTTPS* is on. These dashboard-only settings are listed in
    quickstart.md §0.
  - **workers.dev stays up** as a fallback address. Every page's canonical URL is the domain, so
    it isn't indexed as a second copy.
  - **Garmin brand PDF read in full** (it downloads fine locally): still V 6.30.2025 and one page.
    It matches the excerpts the attribution was built from, and the live pages follow it.
- **2026-10-24** — **Live on alexanderwebber.com** (#48 merged). The existing token attached
  both custom domains (no DNS permission needed). Live checks passed: apex 200, `www` 301 to the
  apex with the query string, `http://` to HTTPS, freshness endpoint, Garmin attribution. The
  owner's screen-reader and share-preview checks (T111) were fine.
  - **intervals.icu supporter:** the owner subscribed, **£9 every 3 months** (about £36 a year),
    now in plan.md *Recurring costs*. It's support for the service; the site doesn't depend on
    supporter features.
  - **Phase 5 is complete** (T110–T112): the Running MVP (goals and landing) has graduated and
    is live.
- **2026-10-24** — **Harvested about 60 lessons upstream** (2026-10-04 to go-live), merged into
  50: [sdd-playbook#11](https://github.com/alexwebber/sdd-playbook/pull/11) (house-process
  0.9.0). Owner picks:
  - **Split by when they're needed.** Process lessons go in `PLAYBOOK.md`: session-health
    checks, one session per checkout, the fuller Spec Kit upgrade steps, Windows gotchas, and
    nine project lessons. Technical tips (shell, secrets, Actions, pipelines, Astro, Cloudflare,
    UI) go in a new `AGENT_TIPS.md`. `CLAUDE.md` here and in the template points at it before
    CI, framework or hosting work, so it isn't loaded every session.
  - **"Show me the real thing"** (How to view it, guided review of the live site) went to the
    owner's global `~/.claude/CLAUDE.md`.
  - **The usage-screenshot rule** is dropped from the template's canary norm.
  - **A Spec Kit upgrade script** waits in the playbook's backlog, to be built at the next
    real release.
  - **Not sent:** Garmin export FIT matching (already in the audit decision), ruff PLE1205
    (niche), and the cloud image's Playwright Chromium mismatch.
- **2026-10-24** — **No visitor analytics script** (owner pick). The first nightly Quality run
  against the domain failed every page on "third-party requests: static.cloudflareinsights.com"
  (scores 98–100). Cloudflare had switched on Real User Monitoring by default for the new Free
  zone, excluding EU/UK visitors, so a US runner always got the beacon, while UK fetches and
  workers.dev never did (shown with a throwaway branch workflow). Nothing in the dashboard
  showed it as on. The owner turned it off (*Speed → Observatory*), keeping the plan's
  zero-third-party rule. Cloudflare's server-side zone analytics (requests, visits) need no
  script and stay. Recorded in quickstart.md §0.
- **2026-10-24** — **Phase 6 owner picks** (question round before implement; tasks.md amended):
  - **Garmin's own HR zones, with bpm ranges.** intervals.icu's 7 zones (its own LTHR model)
    disagree with Garmin Connect: on the 23 Oct 10k, intervals.icu put most time in Z2 and Garmin
    in Z3–Z4. Garmin's original FIT (`/activity/{id}/file`, not the generated `/fit-file` we
    archived) carries `time_in_zone` with that day's boundaries (% of max HR; max 172–180 over the
    year), present on all 199 runs since Oct 2025. New part `original.fit`, parsed with
    `garmin-fit-sdk` 21.218.0 (Garmin's SDK, current; `fitparse` 1.2.0 is stale since 2020 and
    can't decode message 216; `fitdecode` 0.11.0 is maintained but unofficial). A one-off
    re-fetch of originals after merge costs about 20–30 Actions minutes. No fallback to
    intervals.icu's zones (T159).
  - **Run charts:** distance on the axis, with a no-JS switch to elapsed time.
  - **Best efforts in each run** are shown on its page (an approved addition to FR-047; T160).
  - **Training hub** opens on weekly totals for the last 26 weeks.

- **2026-10-24** — **Phase 6 (US3 Training and run detail) built** (`001-training` branch;
  implement subagent). Choices later tasks build on; the owner confirms them in the PR:
  - **Garmin's own HR zones (T159).** Fetch archives the watch's original upload
    (`/activity/{id}/file`) as `original.fit` (gzip or one-file zip unwrapped; a non-FIT original
    counts as absent). The normaliser reads the session `time_in_zone` message with
    `garmin-fit-sdk` 21.218.0: zone *k* spans boundary *k-1* to *k*, time below zone 1 is left out
    (Garmin Connect's chart starts at zone 1) and time above the top boundary counts in zone 5.
    No original or no message means no zones; intervals.icu's zone times are never used.
    Decoding costs about 0.2 s a run, so a full reprocess of 200 runs adds about 40 s.
    `PROCESSOR_VERSION` 4.
  - **Bundle layouts.** `fetch.json` now records the adapter's bundle layout (2 = with
    `original.fit`). A refresh tops up unchanged bundles in its window with just the new parts,
    and `fetch --missing-only` (refresh.yml input `missing_only`, with `reimport_from`) does it
    over any window with one call per run, instead of a full re-import.
  - **Schema transition.** `hr_zones` is now `{zone, name, low_bpm, high_bpm, seconds}` (five
    entries). The schema keeps the old `{zone, seconds}` shape as a deprecated branch, because
    `main`'s published runs use it until the first refresh after merge republishes them; remove
    the branch once no published run has it.
  - **Training hub** opens on the last 26 weeks (weeks start at the first run when history is
    shorter); months and years cover all history; distance and moving time are both charted.
    The list shows the latest year's runs; "Races only" lists races from every year. Year pages
    hold each year's runs.
  - **Run page:** summary, then charts (pace, HR, elevation, cadence, power) against distance
    with a CSS-only switch to elapsed time, zones, splits, best efforts (plausible only), dynamics.
    Pace, cadence and power charts draw the 2nd–98th percentile range, so stops don't flatten
    them; tables give per-km (or per-5-minute) means. Cadence reads "spm", never "steps" (the
    privacy scan treats "<n> steps" on a page as a step count).
  - **Shared plumbing:** `Toggle.astro` (a positional CSS-only switch for up to four views) and
    `XYChart.astro` (a numeric x axis), both in `src/shared/charts/`.
  - **Scale (T124):** 5,000 synthetic runs build in 48 s to 5,032 files; every page scores 100.

- **2026-10-24** — **Zone names aren't published** (`001-zone-names` PR). After #52 merged,
  the first publish with Garmin zones failed the gate: `scan-privacy` rejects any `name` key in
  a published run (reserved for provider titles), and each zone carried `name: "Warm Up"`. The
  gate held, so nothing bad deployed. Published zones are now `{zone, low_bpm, high_bpm,
  seconds}`, the site names zones from their number, and `PROCESSOR_VERSION` is 5. The backfill
  (`reimport_from=2025-10-01`, `missing_only`) hit the 25-minute fetch limit after topping up
  about 151 runs; a second run tops up the rest (finished ones are skipped).
- **2026-10-24** — **Phase 6 post-merge checks:** the cleanup PR (#54) merged and deployed, and
  all 199 published runs carry Garmin's zones. The owner had nothing more on the Training pages.
- **2026-10-24** — **Phase 7 owner picks** (question round before implement; tasks.md amended):
  - **No races yet.** T157's scan of 201 raw runs found three plausible candidates (a half on
    5 Apr 2026, the 17 Oct track 5k, a 5k on 27 Feb 2026), and the owner rejected all three.
    With no older races either (2026-10-23), Brighton is the first race. T134, T157 and T135 are
    done with nothing to write.
  - **Solo time trials aren't races:** they count in the PB table and goals as efforts, with no
    race page or map.
  - **PB table:** 5k, 10k, half and marathon.
  - **Races page:** Brighton countdown, then PBs, then "No races yet: Brighton Marathon on
    4 Apr 2027 will be the first." "Races" joins the Running menu now.
  - **All of Phase 7 is built now** (race pages, maps, photos) on synthetic races, so Brighton's
    page works on the day.

- **2026-10-24** — **Phase 7 (US4 Races and PBs) built** (`001-races` branch; implement
  subagent about 457k tokens). There are no real races yet, so live only `/running/races/` shows anything. Choices
  later tasks build on; the owner confirms them in the PR:
  - **Race tracks (T125)** are written only for a race that isn't a treadmill or indoor run and
    whose `race.yaml` doesn't hide its map. Douglas–Peucker runs in local metres until the track
    fits 1,000 points. Points keep the race's own distances after `trim_ends_m`. Hiding or
    dropping a run, `hide_map`, or un-designating it removes the track. **`PROCESSOR_VERSION`
    stays 5**: no published run is a race, so no existing output changes, and a future
    designation changes that run's owner hash, which reprocesses it.
  - **Photos live beside `race.yaml`**, not in a `photos/` folder as T127 said, because the
    Phase 2 schema, loader, validator and research R7 already put them there.
    `scripts/add-race-photo.ts` strips all metadata, applies the orientation and caps the long
    edge at 2,400 px. The gallery makes AVIF, WebP and JPEG at 640 and 1280 px (6 files a photo).
  - **Race history** uses the published `is_race`. A `race.yaml` joins a run only by `run_id`;
    one whose run isn't published (yet) shows nothing. A race without an official time shows the
    run's elapsed time, labelled "(watch time)", as the landing hero does.
  - **PB table**: 5k, 10k, half and marathon always, plus any other named distance once raced
    (FR-053). The race column takes official times first; the any-run column reuses the goals'
    Best Effort index (same eligibility, timer time, "(in a longer run)"), shows only an effort
    faster to the second, and leaves out a race run's own stretch at its race distance. A race
    run with no `race.yaml` counts at the named distance within 5% of its length. "New" marks a
    best set within `recent_highlight_days.pb` (14). An empty row reads "Not run yet: <next race
    over the distance> on <date> will be the first."
  - **Live today** the PB table shows 5k 19:44 (New, 17 Oct), 10k 46:00 (in a longer run), half
    1:43:43 (timer time, as the goals page shows) and the marathon row pointing at Brighton.
  - **Race map (T131)**: a build-time SVG with S/F and km labels (every 1, 2 or 5 km), the page
    holding projected figures only. Coordinates go to `/running/races/<slug>/route.json`, fetched
    on click with maplibre-gl and OpenFreeMap's `liberty` style; the button appears only with JS.
    The course profile is left out when the run detail already charts elevation (the same chart).
  - **Race pages** show the result (official time with the watch's beside it), the map, the full
    US3 run detail and the photos. Share images: `/og/running-races.png` and one per race
    (`/og/running-races-<slug>.png`, Garmin attribution only for a watch time).
  - **Links**: "Races" joins the section nav; run lists' "Race" badge and run pages' "Race"
    label link to the race page.
  - **Race preview (tests only)**: `SHELL_PREVIEW=1` adds `/race-preview/`, rendering the real
    `RacesPage`/`RacePage` over synthetic races in `tests/fixtures/race-preview/` (routes in open
    sea, generated photos, made-up names and times, `generate.ts`). `JsonFileStore` and
    `validateData` gained an optional schema root so the fixture tree validates against the
    repo's schemas.
  - **Fixed on the way**: `run-detail.spec.ts` still expected published zone names after #53, so
    it failed on `main` too.
  - **Tests**: pytest 416 passed (1 skipped), Vitest 489, Playwright 177 passed (1 skipped,
    both projects), ruff and `astro check` clean. The full gate (validate-data, scan-images,
    check-boundaries, build, scan-privacy) passed with a synthetic race, track and photos
    temporarily in the real data tree, then removed. Lighthouse (mobile, local): every page type
    100, including a race page with a map (1.6 KB gzip JS, 27.2 KB total, no third-party
    requests).

- **2026-10-24** — **Phase 8 owner picks** (question round before implement; tasks.md amended):
  - **Body first:** weight and body fat lead the Health page, then VO2 max, predictions and
    training status, then fitness/fatigue/form, resting HR and HRV.
  - **Fitness starts 42 days in** (18 Nov 2025), with a note. intervals.icu's history starts on
    7 Oct 2025, so fitness (a 42-day average) climbs from 0 at first, an artefact of where the
    data starts.
  - **Weight header:** the 2025 journey start leads ("26.5 kg down since 2 Jun 2025"), and the
    2023 heaviest weigh-in follows as a quieter line, as on the Goals page card (owner: 2025 is
    the effective start of this push).
  - **Daily metrics** (body fat, resting HR, HRV) are faint dots under a 7-day average line;
    "now" is the 7-day average. Weight stays the average only.
  - **Race predictions sit beside their goals**; their trend appears at two entries.
  - **Charts open on 1 year.**
  - **HRV note** names the watches: HRV starts on 1 Dec 2025, the day the Venu X1 replaced the
    Venu 2 Plus (seen in the runs' `device`).

- **2026-10-24** — **Phase 8 (US5 Health) built** (`001-health` branch; implement subagent).
  Choices later tasks build on; the owner confirms them in the PR:
  - **Page:** `/running/health/` joins the Running nav ("Health") and the landing links. Its body
    is `HealthPage.astro` over `loadHealth(today, store)`; `loadGoals` takes a store too, so the
    test-only preview evaluates goals over its own data.
  - **Ranges:** 3 months (91 days), 1 year (365 days) and all time, ending today. A range never
    starts before its data, and one that would repeat a shorter range is left out (today HRV and
    fitness offer 3 months and 1 year only).
  - **Daily metrics:** readings are faint dots (one SVG path of round-capped zero-length
    segments) under the trailing 7-day mean from `composition.ts`, the same mean the body-fat goal
    uses. Resting HR's and HRV's averages are shown to one decimal ("43.1 bpm").
  - **Targets** come from the evaluated goals: the open goal with the highest priority, else the
    latest achieved one. Each headline says "Target 93 kg: 8.1 kg to go", reusing the goal cards'
    wording; the weight header reuses the Goals card's "down since" wording (`changeSinceText`).
  - **Lab results** are diamond markers labelled "DEXA scan" or "Lab test", with a line per result:
    lab value, the Garmin reading nearest within 7 days (earlier one on a tie), and "Difference
    (lab minus Garmin)". Weight compares with the 7-day average (no single weigh-in is published),
    body fat with the recorded reading. Body fat's difference reads "percentage points".
  - **HRV note** is derived: the last run before the first HRV reading and the first run on or
    after it (within 7 days) are on different watches; otherwise just the date. No baseline band,
    because intervals.icu supplies none; `LineChart` can draw one where a series has it.
  - **Fitness, fatigue and form:** fitness and fatigue share a chart (latest values in the legend,
    because their end labels collide), and form has its own chart below with a dashed zero line.
    Both start 42 days after the first fitness point, with the note. No words judge form (no
    "fresh"/"tired"), since that would be an invented reading of intervals.icu's zones.
  - **Race predictions:** four cards (5k, 10k, half, marathon) with the latest entry "as of",
    "Goal sub-3:20" (or "Goal sub-20:00, achieved 17 Oct 2026") and the goal's linked race. Each
    distance gets its own trend chart once there are two dated entries (one axis can't hold 19
    minutes and 3 hours).
  - **Training status:** the latest entry "as of", then earlier entries newest first.
  - **Attribution:** plain "Source: Garmin" under the page heading, because the page mixes the
    scale, watch wellness and manual figures; each chart names its own source.
  - **Share image** `/og/running-health.png` has generic words and no figures, like Training's.
  - **Shared plumbing:** `LineChart` gained `marks: 'dots'`, `band`, `endLabels: false` and diamond
    reference markers. ChartFigure's styles moved to the global `chart.css`, so table cells no
    longer each carry Astro's scoped-style attribute (the health page went from 420 KB to 253 KB
    of HTML).
  - **Page weight:** 54.1 KB gzip today (Lighthouse 100/100, LCP 1.21 s), about 40 KB more per
    year of data, because the tables hold every reading. It meets the 150 KB budget for about two
    more years; bound the tables (e.g. weekly rows past a year) before then. Raised as a backlog
    question in the PR.
  - **Health preview (tests only):** `SHELL_PREVIEW=1` adds `/health-preview/` over
    `tests/fixtures/health-preview/` (synthetic series, two DEXA scans, a lab VO2 max of 51.0 where
    Garmin said 54, three dated prediction and status entries, an HRV baseline band).
  - **Exclusions (FR-067)** are already removed by the processor before publishing, so the site
    does nothing more.
  - **Tests:** Vitest 520, Playwright 207 passed (1 skipped, both projects), pytest 416 passed
    (1 skipped), ruff and `astro check` clean, full gate green.

- **2026-10-24** — Owner answered PR #57's confirmations (7 of 8 ticked):
  - **Body fat gets a "down since" line** ("7.5% down since 2 Jun 2025 (33.7%)", from the
    7-day average), like weight's (`001-health-followups` PR).
  - **Bounding the health tables** went to BACKLOG.
  - **Lab comparison wording is decided at the first lab result** (owner pick, after the
    agent explained it). The box was unticked because no lab tests exist yet. When the owner
    sends a DEXA or lab VO2 max result (T142), offer the plainer wording first: "Lab test
    (Clinic, 15 Mar 2026): 51.0. Your Garmin said 54 that day, 3.0 higher than the lab." The
    built wording is the alternative.
  - **The other five were ticked:** the attribution placement, one-decimal 7-day average
    headlines, per-distance prediction trends, the fitness/fatigue and form charts, and the
    generic share image.
- **2026-10-24** — **Phase 8 guided review** (owner, on phone and desktop). Every figure agreed
  with Garmin Connect, and the layout is fine as it is. No fresh Garmin reading this time.
  - **A longer range needs to add at least a month** (owner pick; `001-health-alltime` PR).
    "All time" was only 3–9 days longer than "1 year" on every chart, because the data starts
    on 17–21 Oct 2025. `RANGE_MIN_EXTRA_DAYS` (30) applies to "1 year" over "3 months" too, for
    consistency. "All time" returns by itself on 16–20 Nov 2026, depending on the chart.

- **2026-10-25** — **Phase 9 (Polish) built** (`001-polish` PR; implement subagent about 235k
  tokens). The owner skipped T148's hallway test, because the phase-by-phase live reviews
  covered it. T149 waits until about 2026-11-23.
  - **Stale-data drill (T145):** `tests/e2e/stale.spec.ts` builds a copy of the site with
    `refresh.json` 7 days old. It checks that the gate passes and every page shows its build-time
    time and the stale notice, also when the freshness endpoint returns 503 or JS is off.
  - **404 page (T147):** the live site answered unknown addresses with a blank 404. Now
    `src/pages/404.astro` is served with a 404 status (`not_found_handling: "404-page"`), and
    `run_worker_first: ["/running/api/*"]` keeps the freshness endpoint on the Worker for browser
    navigations too.
  - **#59 merged with Playwright red:** the Health keyboard test expected "All time". It now
    walks whatever ranges a chart offers. From now on the agent checks `gh pr checks` before
    calling a PR ready, and again after the merge.
  - **Final review:** every page type scores 100 (performance and accessibility), with no
    script files on real pages. axe found 0 violations on all 216 pages, in three set-ups.
    Every page has a unique title and description, a canonical URL and a share image.
    scan-privacy found nothing. The quickstart was corrected where it had fallen behind
    (scenario 2's target, the dropped Garmin import, gate and Playwright build modes).
  - **Not built:** security headers (CSP etc.) and a favicon, both in BACKLOG.
- **2026-10-25** — **The repo will go public** (owner; settles the 2026-10-03 visibility
  question). It goes public after a very thorough public-readiness sweep (BACKLOG). The order
  after Phase 9: lesson harvest, maintainability review and refactor, the "how this site was
  built" README, the sweep, then the switch, then the next spec. Making it public is the
  owner's action, or the agent's only on their explicit go-ahead.
- **2026-10-25** — **Harvested 19 lessons upstream** (T158, Phases 6–9):
  [sdd-playbook#12](https://github.com/alexwebber/sdd-playbook/pull/12) (house-process 0.10.0).
  Owner picks, on the agent's recommendation:
  - **Template PR norm:** check every PR check is green before saying "ready" and after merge.
  - **PLAYBOOK:** confirmation boxes about not-yet-visible features say so with an example, and a
    lesson on test-only preview routes over synthetic data.
  - **AGENT_TIPS:** the rest, including new *Providers and file formats*, *End-to-end testing*
    and *Maps* sections.
  - **Not sent:** "per-phase live reviews made the hallway test unnecessary" (one judgement
    call, not a pattern). The one canary in `canaries.md` is still no pattern.
- **2026-10-25** — Reinstalled house-process 0.10.0 from the playbook's `main` after
  sdd-playbook #12 merged. The PR norm gains the template's "every check green before ready and
  after merge" sentence. `extensions.yml` is unchanged. T158 is done.
- **2026-10-25** — **Maintainability review done**
  (`specs/001-running-section/maintainability-review.md`; read-only, with knip, vulture and
  timed suites). It found ten things, ranked by payoff and risk. The biggest is that Running's
  store, file map, schema list and gate checks live in `src/shared/`. The others are leftover
  page-by-page shims, drifted data loaders, distance tables in four places, Playwright repeating
  axe sweeps and the stale drill in both projects (about 45% of its time), hand-built number
  formatting, copied goal-card CSS, the superseded `backfill` command, a little dead code and a
  slow archive test.
  - **The owner picked all ten.** Finding 7 (goal-card CSS) was added after the owner asked
    whether the copying would hurt later. Adding goals never copies anything, but a third card
    type would (e.g. fundraising), and a before/after computed-style check removes the risk.
  - **Checked and fine:** the READMEs match the code, the ingest package and domain code are
    cleanly split, the workflows explain every step, and no schema transition shims remain.
  - **Refactor order, grouped** (owner, after asking about overlaps): findings that change the
    same files share a PR, so nothing is reworked twice. That's five PRs over three sessions:
    tests (5 + 10) and `backfill` removal (8); Running owns its data (1 + 4); simplify the section
    (2 + 3) and tidy-ups (6 + 7 + 9). Each PR reports its `dist/` diff against `main`.
- **2026-10-25** — **Refactor session 1 of 3** (PR #67 and the `001-remove-backfill` PR):
  - **Tests (findings 5 + 10):** the full axe sweeps (dark mode, every range or toggle, tables
    open) run in the phone project only. Desktop runs axe once per page as it loads, in light
    mode (`fullSweep()`, `sweepOnlyInDark()` in `tests/helpers/a11y.ts`, with the shared `axe`
    and `outline`). The stale drill builds in the desktop project only. `tests/helpers/` joined
    the Vitest and Playwright path filters. The archive listing test writes 1,001 objects.
  - **Measured on one CI runner, back to back:** 414 s on `main`'s specs, 287 s after (−31%).
    The PR's own job (about 300 s twice) didn't show it, because runners vary: the same `main`
    specs took 292 s on another. CI runs Playwright on one worker. The archive test went from
    38.5 s to 6.7 s.
  - **`backfill` removed (finding 8):** history comes from `refresh.yml` re-import windows,
    now documented in quickstart §2. `state/backfill.json` is no longer used.

- **2026-10-25** — **Refactor session 2 of 3: Running owns its data** (PR #69,
  `001-running-owns-data`, findings 1 + 4). Choices later work builds on:
  - **Running's store is in the section:** `src/sections/running/data/store/` holds the
    `RunningStore` interface, `JsonFileStore`, the file map (`files.ts`, the former
    `shared/storage/load.ts`), the schema list (`RUNNING_SCHEMAS`) and the generated types
    (gitignored as `src/sections/*/data/store/generated/`).
  - **Shared keeps the machinery:** `SchemaSet` now takes the schema names it validates against;
    `toIssues`, `DataIssue`/`DataValidationError`, `listDataFiles` and `parseDataFile` (JSON and
    YAML 1.2) stay in `src/shared/storage/`. `gen-types` and `validate-data` each loop over a list
    of sections, so a new section adds one entry to each.
  - **Referential checks** moved to `src/sections/running/validate.ts` (`validateRunning`);
    `scripts/validate-data.ts` is the runner and still exports `validateData`.
  - **One distance table:** `schemas/distances.json` (name to metres) is read by
    `domain/distances.ts` and `awingest.distances`. Prediction distances, goal-card labels and
    Python's world records (now keyed by name) take their metres from it. Contract tests in both
    languages check it matches `defs.schema.json`'s enum (and, in Vitest, its two messages).
    `parse_time` (Python, unused) is gone; `parseTime` stays shared.
  - **`formatPace`** is in `domain/pace.ts`. **`XYChart`** defaults to `--series-1`, and
    `RunSeriesCharts` passes the Running colour itself.
  - **`dist/` against `main`:** identical except the landing page, where two inlined CSS rules of
    different components (`.as-of-date`, `.treadmill-badge`) swapped order. No element matches
    both, so nothing renders differently.

- **2026-10-25** — **Refactor session 3 of 3, first PR: simplify the section**
  (`001-simplify-section`, findings 2 + 3). Choices later work builds on:
  - **No more page-by-page shims:** `shippedAreas()` is gone (read `runningAreas`), and
    `runHref`/`raceHref` always return a string. Components' `runLink`/`raceLink` props still
    allow `undefined`, because the race preview has no run pages (`noRunPage`). The home and 404
    pages link to `/running/` directly.
  - **One memo:** `data/memo.ts` (`perStore`, `perStoreAndDay`). Every loader takes `today` and a
    store, so swapping the store in a test starts fresh and the `clear…Cache` functions are gone.
  - **One source of section defaults:** `SECTION_DEFAULTS` is read from
    `section.schema.json`, and `validate.ts`, goals and races go through it or
    `sectionSettings(store)`.
  - **`dist/` against `main`:** byte-identical, except that the shared CSS chunk is now named
    `Base.DP398Z1Y.css` instead of `integration.DP398Z1Y.css` (same contents and hash). Rollup
    names a chunk after the first module that imports it, and the home and 404 pages no longer
    import `integration.ts`.
  - **#69's deploy failed** (Gate run on `main`, 10:58): the gate passed, then Cloudflare's
    asset upload answered "unknown error" (code 10013). Nothing visible broke, because the
    previous build stayed live and #69's was the same, and #70's deploy replaced it. The agent
    had checked the run while it was still going; post-merge checks now wait for it to finish.

- **2026-10-25** — **Refactor session 3 of 3, second PR: tidy-ups** (`001-tidy-ups`, findings
  6 + 7 + 9). Choices later work builds on:
  - **Numbers:** `units.ts` exports `formatNumber(value, decimals, maxDecimals)` and
    `formatAxisKm`; no component builds its own `Intl.NumberFormat` or `toFixed` label now.
    The one visible change: a run chart table's last distance row read 8.71 where the run's
    summary said 8.72 km (`toFixed` rounds 8.715's binary value down); both now say 8.72.
  - **Goal cards:** their common rules are in `styles/goal-card.css`, under `.theme-running`,
    so they weigh the same as the scoped rules they replace (0,2,0). The achieved card's accent
    edge (and its forced-colours colour) is there too, after the shell's `border`, so the order
    is fixed. `.breadcrumb` is in `styles/theme.css`. A Playwright check compared every
    element's computed style (and `::before`/`::after`) on 12 pages, including the race and
    health previews, at phone and desktop widths in light, dark and forced colours: 128,085
    element styles, 0 differences. A planted 1px change in one rule showed 181, so the check
    works.
  - **Dead code:** `weightAverage`, `hasData`, `currentManualMetrics` (the one `domain/` import
    of `data/load.ts`) and the `bodyFatAverage` wrapper are gone, 27 exports used only in their
    own file are no longer exported, and the photo long-edge limit lives once, in
    `scan-images.ts`.
  - **`dist/` against `main`:** findings 6 + 9 are byte-identical except that table row. The
    CSS move changes 206 pages only inside `<style>`/`<link>` (the GoalCard stylesheet is now
    inlined), with no markup change.

- **2026-10-25** — **#71 deployed:** the tidy-ups PR merged, and the Gate run on `main` after
  it finished green, deploy included. The refactor (findings 1–10) is done.
- **2026-10-25** — **Repo README** (PR #72). Owner picks:
  - **Neutral project voice**, not first person.
  - **Licence: MIT for the code, content all rights reserved** (the data under `data/`, race
    photos, and the written text of the site and docs). `LICENSE` is the plain MIT text, so
    GitHub detects it; the README states the scope.
  - **Three diagrams:** an overview (private vs public), refresh triggers and alerts, and pull
    requests and deploys. Each was rendered locally with mermaid-cli 11.12.0 before the PR. The
    overview is top-to-bottom, because left-to-right was too wide for a phone.
  - **"How it was built" has its own section with figures**, as of 25 Oct 2026: 70 FRs,
    12 SCs, 160 tasks, over 70 PRs, 522 Vitest, 408 pytest and 220 Playwright tests. They're a
    dated snapshot, so they don't need updating.
  - **Time: "3 days (23–25 Oct)", not "21 days"** (owner, PR #72 comment). The owner only
    started properly on Friday 23 Oct; earlier effort was minor. Git agrees: apart from bot
    commits, 3–4 and 17–18 Oct were setup, spec, plan and foundations, and every page, go-live
    and the refactor came on 23–25 Oct (`001-readme-effort` PR).
  - **Coloured diagrams** (owner, same PR): one colour key across all three, stated in the
    text. Zones: red private, blue Actions, green public. Boxes: grey third-party, amber data
    stores, purple triggers, blue checks, green live, orange alert issues, pink people. Each box
    sets its own dark text, and edges are mid-grey, so they read in GitHub's light and dark
    themes (both rendered before pushing).
  - **Detail stays in the existing docs**; the README links to them (research R0–R10, the
    contracts, quickstart, section READMEs) so it doesn't drift.
- **2026-10-25** — **README diagrams render** for the owner on GitHub now; nothing changed.
- **2026-10-25** — **Public-readiness sweep, read-only part** (`001-public-sweep` PR). Scope:
  all 282 commits (the 73 `refs/pull/*` refs hold no commit missing from `main`), the logs of
  all 418 Actions runs, 31 artifacts, 73 PRs with their comments, and the repo settings.
  - **Clean:**
    - gitleaks 8.30.1 and trufflehog 3.99.2 found no secret in history or logs (gitleaks
      flagged two made-up test keys).
    - An exact-value search for the real credentials, the owner's email, the intervals.icu
      athlete ID and every provider activity ID (R2's map of 201, plus 278 Garmin IDs) found
      none in any commit, log or PR.
    - `scanText` passes on all 633 historical versions of files under `data/`.
    - There are no issues, deploy keys or webhooks.
    - Workflows: the default token is read-only, there's no `pull_request_target`, every
      action is SHA-pinned, inputs and secrets reach scripts only through `env:`, deploys run
      only on `main` pushes, and fork PRs get no secrets (the gate copes).
  - **Found:** the owner's personal email as author and committer on 208 commits; two
    security notes in the docs (an account's MFA status, and four credentials printed into a
    session transcript and kept, 2026-10-18; they never reached the repo, logs or PRs); and a
    family detail in the docs, a YAML comment and PR #44's body. Also notes about the owner's
    local files and billing (low), and infrastructure names (bucket, workers.dev subdomain,
    token expiry), which are harmless without credentials and stay.
  - **Owner picks** (all on the agent's recommendation):
    - **Keep the repo and its history.** The PR trail is part of what the README shows. The
      old commits keep the personal email; new ones use the GitHub noreply address (this
      repo's `user.email`, set 2026-10-25), and the owner turns on GitHub's email privacy
      settings before the switch, so web merges stop using it too.
    - **Neutral wording:** the two hidden runs are "not the owner's own runs" everywhere,
      PR #44's body included. Old commits keep the earlier wording.
    - **Rotate before the switch:** the owner turns on Garmin two-step verification, and the
      intervals.icu key, the R2 token and the Cloudflare deploy token are replaced. Then the
      security notes are reworded.
    - **Links from the README into `PROJECT_MEMORY.md` stay** (agent default, as the file is
      reworded rather than hidden).
- **2026-10-25** — **Credentials rotated** (guided with the owner, one at a time). No value was
  printed: the owner put each new value in a local file outside the repo, and the agent piped
  it into `gh secret set` and the owner's user environment variables, checking only shapes,
  timestamps and real runs.
  - **Garmin:** two-step verification is on (the site never logs in to Garmin). The watch and
    scale keep their pairings; proof is the next weigh-in and run reaching the site. Garmin
    forum reports say it can be hard to turn off again.
  - **intervals.icu:** a new API key (`INTERVALS_API_KEY`), proven by a dispatched refresh
    whose fetch listed 12 activities and 15 wellness days.
  - **R2:** a new Account API token scoped to `alexanderwebber-private` (Object Read & Write),
    as the old one was (`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`). Proven by a one-day
    `missing_only` re-import, which forces the publish stage: it read 201 runs and 384 health
    days, the gate read the run-ID map, and the fetch wrote the freshness record (14:57 UTC).
  - **Cloudflare deploy token: narrowed.** The old one came from the "Edit Cloudflare Workers"
    template, which includes admin read and write on every R2 bucket, plus KV, Pages and more.
    The new custom token (`CLOUDFLARE_API_TOKEN`) has only Account · Workers Scripts · Edit,
    Account · Workers R2 Storage · Read (the deploy checks the Worker's bucket exists), Zone ·
    Workers Routes · Edit and Zone · Zone · Read, on the `alexanderwebber.com` zone. Read-only
    API calls with it passed for each (scripts, bucket, zone, routes, both custom domains), and
    KV was refused. The `001-credential-rotation` PR's deploy on `main` is its real proof, and
    the old token is deleted after it.
  - **Old tokens deleted** in the Cloudflare dashboard by the owner (R2 at once, the deploy
    token after the proof). #75's deploy on `main` passed with the new token (Worker, cron and
    both custom domains), and the owner deleted the old one and both local key files.
  - **PR #44's edit history** now holds only the current description; every earlier revision
    is deleted (checked with GraphQL `userContentEdits`).
- **2026-10-25** — **Repo public** (the agent, on the owner's "go"). Before the switch:
  `SECURITY.md` (PR #77), Projects off, the owner's two email-privacy settings (the API showed
  the primary email `private`), and an exact-value search of the 29 runs' logs since the sweep
  (no credential or email; long numbers were run, artifact and release IDs). After it:
  - **Settings:** private vulnerability reporting, approval before workflows run for all
    outside contributors' PRs, `sha_pinning_required` (every `uses:` was already pinned),
    secret scanning with push protection, Dependabot alerts, and CodeQL default setup
    (actions, JavaScript/TypeScript, Python; its first run passed). Homepage
    `https://alexanderwebber.com` and four topics (owner pick).
  - **`main` ruleset: no deletion, no force-push, nothing else** (owner pick). A personal
    repo's ruleset can't exempt GitHub Actions (the API answers 422 "must be part of the
    ruleset source or owner organization"), so requiring PRs and the gate would block the
    refresh bot. The alternative, a deploy key the ruleset exempts, adds a long-lived
    credential that can write to the repo, for a rule that would only bind the owner and the
    agent. Outsiders can't push to a public repo anyway.
  - **Bot push under the ruleset:** not yet proven. The 16:54 dispatched refresh found nothing
    new, so it didn't push; the next refresh with data does.
  - **First alerts:** secret scanning found none. CodeQL flagged a tag-stripping regex in six
    unit tests (`js/incomplete-multi-character-sanitization`); they were dismissed as "used in
    tests", because the helper only reads the site's own build output. Dependabot raised nine:
    `certifi` (critical, ingest TLS), `undici` (wrangler's miniflare), `fast-uri` (ajv) and
    `fflate` (satori). The `001-security-alerts` PR fixes all nine: `certifi` 2026.10.23,
    `fast-uri` 3.1.9 within range, and npm `overrides` for the two exact pins, `fflate` 0.7.5
    and miniflare's `undici` 7.30.1 (both patch releases; `wrangler` 4.152.0 is the latest).
    That ends the accepted `fflate` advisory. **Remove each override** once satori or
    wrangler ships the fixed version (session-start update check).
  - **Logged out**, the repo page, README, MIT licence, security policy, Actions and PRs all
    load; Projects is gone and the wiki redirects to the repo.
- **2026-10-26** — **#78 deployed and the ruleset doesn't block the bot.** `main`'s Gate run
  after #78 passed (deploy included), all nine Dependabot alerts closed, and the 00:17 refresh
  pushed `data: publish running data` as github-actions[bot] under the `main` ruleset.
- **2026-10-26** — **Fundraising is the next spec** (owner pick, over the journey story and
  CV & Blog, because donations build over the months before Brighton). Owner answers from three
  question rounds, all on the agent's recommendation unless noted:
  - **JustGiving**, page not created yet; the agent guides the owner through creating it
    (owner's suggestion) before the plan. Nothing shows on the site until it exists.
  - **Shown:** total against target with a bar, and the supporter count. Not shown: donor
    names and messages, individual amounts, Gift Aid.
  - **Target:** whatever the JustGiving page says (owner pick), so it's set in one place.
  - **Placement:** a landing card in the slot beside the Brighton hero, plus
    `/running/fundraising/` in the Running menu.
  - **Story:** "Why I'm running for Martlets", AI-drafted from the owner's answers and approved
    by them; it starts `VOICE.md`, and the same text goes on JustGiving.
  - **Freshness:** within about 2 hours, on the existing refresh (no second live path).
  - **History:** the total is stored at each change and charted over time.
  - **After race day:** kept as a record ("Raised £X for Martlets" with the result).
  - **Campaigns:** many, each linked to a race; Brighton is the first.
  - **Not a goal:** the target has its own card, not a Goals-page goal.
  - **Research (2026-10-25):** JustGiving's developer site says its APIs have moved to
    Blackbaud SKY API, and the current API platform (3scale) ends on 30 June 2027. Whether an
    individual fundraiser can read a page's figures is a plan question. Most charities' Brighton
    2027 pages are on JustGiving. Martlets lists a £50 fee and £500 minimum for its places.
  - **Spec written** (`specs/002-fundraising`, specify subagent about 152k tokens): 4 user
    stories, 39 FRs, 10 SCs. The agent changed two things after review: neutral pronouns for
    the owner, and story drafts are approved in the session, so only the approved text reaches
    the public repo.
- **2026-10-26** — **#79 merged; the Martlets logo is fine** (owner, PR comment; the one
  unticked box). The other 13 confirmations were ticked. Martlets'
  [fundraising toolkit](https://www.martlets.org.uk/fundraising-toolkit/) offers print PDFs
  (totaliser, posters, bunting, invitations, sponsorship form, fundraising and PR guides), none
  of them suited to the site. The logo for fundraisers is the "I'm supporting" logo, supplied on
  request from fundraising@martlets.org.uk ("Our brand is really important to us"). So the
  site uses that logo as supplied, with any conditions they give, and names the charity in text
  until it arrives (spec assumption *Charity branding* amended). Registered charity number:
  256789 (whether to show it is a plan question; it is the Southern Hospice Group's, see
  2026-10-31).
- **2026-10-31** — **JustGiving page created** (guided with the owner, one step at a time):
  https://www.justgiving.com/page/alexanderwebber-brighton-2027. Owner answers:
  - **Own entry**, not a Martlets charity place, so there's no Martlets minimum. **Target £500**
    (owner pick), set on the page; the site reads it from there.
  - **Charity:** JustGiving has no separate Martlets charity. Martlets is part of the
    **Southern Hospice Group** (registered charity 256789; formed when Martlets merged with
    St Barnabas Hospices in 2024; Martlets' own former number is 802145). The page was started
    from the group's **Martlets** campaign (`justgiving.com/campaign/shg-martlets`), and
    JustGiving linked the event, **Brighton Marathon 2027, 4 April 2027**. The site names
    Martlets, with "part of Southern Hospice Group" on the fundraising page (spec assumption
    *Charity on JustGiving*).
  - **Address** `alexanderwebber-brighton-2027`: it names the race, so later campaigns get
    their own pages. Title "Alexander's Brighton Marathon for Martlets" was suggested; the
    cover photo is the campaign's own.
  - **Holding story:** JustGiving requires a story, so the page has a factual holding line until
    the real story is approved. "Skip for now" was avoided, as it might have dropped the address.
  - **Martlets has no sign-up form** for fundraisers with their own place (the set-up page's form
    is for paying money in). The owner emailed fundraising@martlets.org.uk instead, introducing
    themselves and asking for the "I'm supporting" logo and its conditions.
  - **Story:** drafted from the owner's answers and Martlets' published figures. Before approval,
    the people close to the story review it and write the personal passage themselves (owner);
    the draft stays outside the repo until then (spec assumption *Story process* amended).
    The owner wants the story to be about Martlets, not their own fitness journey.
- **2026-10-31** — Upgraded Spec Kit 1.2.3 → 1.2.5, following PLAYBOOK > Upgrading Spec Kit. The
  process: re-init, reinstall `git` 1.0.1, `house-constitution` 0.1.1 and `house-process` 0.10.0,
  then restore the constitution, `feature.json`, `git-config.yml` and `extensions.yml` (the hooks
  were identical when parsed). What reaches us: nothing changes in the skills or scripts; only
  version stamps and install times moved. The release notes' relevant items are stricter hook
  validation and preserved feature numbering on re-init.
- **2026-10-31** — **Fundraising reads JustGiving's official API, never the website** (owner
  pick; `specs/002-fundraising/plan.md`, plan subagent about 403k tokens on Opus).
  - **The website is ruled out:** its terms ban scripts extracting data from it, including from
    the owner's own page, even though the figures are in the page's HTML.
  - **API:** Blackbaud SKY API, *JustGiving Consumer Public*,
    `GET /jg/consumer/app/consumer/v1/fundraising/pages/page/<name>` on `api.sky.blackbaud.com`.
    Header `Bb-Api-Subscription-Key` only; no OAuth or registered application. Proven live on the
    real page. It isn't the platform that ends on 30 June 2027, so that date doesn't affect us.
  - **The key is for the "JustGiving APIs" product, not "Standard APIs".** A Standard APIs key gets
    401 "invalid subscription key" from JustGiving's endpoints, while passing general SKY ones.
    Free tier: 1,000 calls a day across the JustGiving APIs; a campaign uses about 12. The owner
    created the account and accepted the SKY API terms (including an indemnity) knowingly.
  - **The live response differs from the reference:** figures are strings, and `TargetAmount` is
    missing (`fundraisingTarget` holds the target). Non-zero formats and whether `donationCount`
    equals the supporters JustGiving shows are unproven until a staging test or a first donation.
  - **Plan:** a read step in `fetch` and a publish step, both `continue-on-error`; no raw response
    stored; separate R2 state and freshness route; one history point per UK day, because
    per-change points would reveal each donation; story approval tied to its text by a hash;
    one alert issue per campaign. No new dependencies, $0.
  - **Page expiry:** the Brighton page expires on 3 July 2027. Ask the owner about marking the
    campaign finished in June 2027.
- **2026-10-31** — **Plan decisions** (owner, each on the recommendation):
  - **Charity number:** on the fundraising page only, "Part of Southern Hospice Group, registered
    charity 256789".
  - **Card timing:** live as soon as it's built, at £0 of £500, before the story if need be.
  - **Chart:** daily totals, accepting that a one-donation day can be worked out by subtraction.
  - **Name:** `section.yaml`'s "Martlets hospice" becomes "Martlets".
  - **Hero:** drops its "For Martlets" line while the card is showing.
- **2026-10-31** — **Fundraising tasks and analysis done** (`specs/002-fundraising/tasks.md`, 121
  tasks in eight phases plus standing follow-ups; tasks subagent about 399k tokens, analyze
  subagent about 417k). Analyze found 1 critical, 3 high, 7 medium and 14 low issues; all are fixed
  in the tasks and design documents except the critical one, which was the owner's call:
  - **Figure changes stay in public git history** (owner pick, on the recommendation). The published
    file keeps one point a day, but each change a read finds becomes a bot commit, so a commit's
    diff can show a single donation by subtraction at about that time, even for a donor who hid
    their amount on JustGiving. Watching JustGiving's total shows the same, but git keeps it. The
    alternatives were rejected: committing once a day (a redesign, with no-JS figures up to a day
    old) and publishing less often (misses SC-002). Commits hold only the total, target and
    supporter count. The docs no longer claim the repo holds daily data only (research.md R11).
  - **The first-screen test gives way when a card shows:** the card takes this week's distance
    below the first screen on a phone (about 903 px against the test's 780). The owner confirms it
    at the Phase 4 review (T062).
  - **New store methods must reach the six hand-written fakes** in `tests/unit/`, because
    `astro check` covers `tests/` and is part of the build: T006 would otherwise have turned the
    gate red and blocked every refresh.
- **2026-10-31** — **Fundraising Phases 1 and 2 built** (T001–T036, `002-fundraising-data` PR;
  implement subagent about 471k tokens). The only visible change is "For Martlets" in the hero and
  landing description. Choices later tasks build on:
  - **First real read** (local, not R2): `outcome: ok`, raised 0, target 50000 pence, supporters 0,
    page status `Active`. Nothing but the data model's fields reached `.archive/`.
  - **Live response:** 48 keys, matching research.md R2; `TargetAmount` and `errorMessage` are
    absent. Non-zero formats and a real 404 stay unproven until Phase 3.
  - **Redirects aren't followed for JustGiving**, because `urllib` copies the key's header to a
    redirect's target. A 3xx is `justgiving_changed`. intervals.icu is unchanged.
  - **Unclassified read errors keep only their type name**, because their text could quote what
    was being read. The code is the base `ingest_error`, so the alert uses generic texts.
  - **A published file that fails its schema stops the publish** (exit 20) rather than being
    replaced, which would lose its history.
  - **With no active campaigns but existing state**, the read still rewrites the freshness file, so
    a finished campaign drops out. With no state at all, nothing is written.
  - **Issue titles:** the "since" date is the last success, else first unpublished, else last
    attempt. Finished or removed campaigns close with "Closed at <time>: the campaign …".
  - **Known divergence, left alone:** an empty or all-comment owner YAML is "absent" on the site
    but invalid (exit 20) in Python's `read_owner_file`. It already applied to every owner file.
  - **Playwright:** the landing check that visits every run took 26 s of its 30 s limit and timed
    out once under load, so it now has 240 s, like `run-detail.spec.ts`.
  - **Not proven until T037:** the R2 path, a real Actions run and the alert against real GitHub.
    The `decide` branch waits for the first real figure change.
  - **A column's value label could leave the page** (found by #85's CI, not caused by it). The
    latest week's "57.3 km" sat centred on the last of 26 columns, so at 320 px it passed the page
    edge by 1 px on CI's Linux font (7 px in Verdana, none on Windows' font). The last column's
    label now right-aligns to its bar (`BarChart.astro`), and `training.spec.ts` checks that labels
    stay inside the plot in any font. Playwright only runs on PRs touching UI paths, so bot data
    can break a layout check unseen until the next such PR (BACKLOG).
- **2026-10-31** — **T037 done, after one failure** (`002-key-shape-check` PR).
  - **The first read on Actions failed**, though the run was green (`continue-on-error`, as
    designed) and alert issue #86 opened. The GitHub secret held a BOM from a PowerShell pipe, so
    the header failed to encode (`UnicodeEncodeError`); the local copy was clean. A dummy key with
    a BOM reproduced the same error through the real client. Re-setting the secret with `--body`
    fixed it, and #86 closed itself.
  - **Proven on Actions:** the R2 path, the alert opening and closing against real GitHub, the bot's
    commit and the deploy. The "fundraising figures changed" publish reason was proven early, by the
    first good read, so it needn't wait for a donation. A second dispatch found the same figures: no
    publish, no commit. The key appears only in the read step's `env`.
  - **A key a header can't carry is now `justgiving_key_rejected`**, not `transient`. Issue #86 had
    said "Action: None: retried on the next run" for a fault no retry could clear.
- **2026-11-01** — **Harvested 51 lessons upstream** (T038, go-public through the fundraising data
  slice): [sdd-playbook#13](https://github.com/alexwebber/sdd-playbook/pull/13) (house-process
  0.11.0). Owner picked all as listed, on the recommendation.
  - **Template:** "green after merge" includes `main`'s own run, to the end.
  - **PLAYBOOK:** a new *Making a repo public* section, plus session, subagent, privacy and project
    lessons.
  - **AGENT_TIPS:** new *Git*, *Testing*, *Research* and *Docs* sections.
  - **Not sent (3):** the `git commit -F -` BOM (already there), replacing a class with a lambda in
    a test, and ajv strict mode needing `type` beside `$ref` (both too narrow).
  - **Found while harvesting:** the playbook repo still committed with the owner's personal email,
    so GitHub's email-privacy setting refused the push (GH007). Its `user.email` is now the noreply
    address, as here, and `new-project.ps1` defaults to it. `--amend` was blocked by the permission
    check, so the fix is a fresh commit on a new branch.
- **2026-11-01** — Reinstalled house-process 0.11.0 from the playbook's `main` after
  sdd-playbook #13 merged. The PR norm gains the template's sentence about waiting for `main`'s own
  run. `extensions.yml` is unchanged. #87's key check is proven: `main`'s Gate run finished, and a
  dispatched refresh's fundraising step read `outcome: ok`, with no alert issue. The stray
  `harvest-alexanderwebber-5` branch is deleted.
- **2026-11-01** — **Fundraising Phase 3 done: the parser matches real figures, unchanged**
  (`specs/002-fundraising/quickstart.md` §4; no secrets or page names recorded).
  - **Format:** figures are plain strings with no comma (`'1030.75'`), and the real client and parser
    read them correctly, also over target (103%). Online, offline and SMS sum to the total.
  - **Supporters:** `donationCount` equalled the page at 7 and 9, and the page says "9 donations" too,
    so the label stays "supporters". The two test donations carried different display names, so T117
    still watches for a live repeat donor under one name.
  - **404:** a mistyped page is a real 404 on staging and live, so `page_not_found` stands.
  - **Not tested:** a page with no target. Our page has one, and an unexpected shape fails safely.
  - **Staging's quirk:** the owner's new page opened in its dashboard, then gave a 404 everywhere
    within minutes. The agent wrongly called staging unusable; the owner found a shared test page
    still working, and two test-card donations on it did the job. A donation reaches the API at once
    and the page within minutes.
  - **Rounding differs on purpose:** JustGiving showed £1,031, and this site will show £1,030
    (FR-063 rounds down, so it never overstates).
- **2026-11-01** — **Fundraising Phase 4 built** (T044–T061, `002-fundraising-card` PR; implement
  subagent about 370k tokens). Choices later tasks build on; the owner confirms three in the PR:
  - **Astro 7.4.4** (from 7.4.2): none of its fixes touch us, but it's a core component, and the
    deploy build came out byte-identical. wrangler stays on 4.152.0, because the latest miniflare
    pins `undici` 7.28.0, below our override's fix. Both overrides stay (the latest satori still
    pins `fflate` 0.7.3).
  - **Card heading:** plain "Fundraising" (agent's choice, owner confirms). "For Martlets" stays in
    the secondary line.
  - **Stale notice:** "These figures may be out of date: they were last read from JustGiving more
    than 12 hours ago." (owner confirms).
  - **First screen on a phone:** the card moves this week's distance below it, and Donate is on it
    at 360 x 780 (owner confirms). The first-screen test checks the card's lead line instead.
  - **Hero takes a `hasCard` prop**, not `Astro.slots.has`, which reports `{cond && <C slot />}` as
    filled when `cond` is false, so "For Martlets" would vanish with no card.
  - **The card sets `height: auto`.** The goal-card shell's `height: 100%` resolved against the
    stretched hero column and ran the card under the training build on a phone. Every test passed;
    only a screenshot showed it, and `tests/e2e/landing.spec.ts` now checks the geometry.
  - **`respond.ts` also holds `serveRecord`**, the read, re-shape and 503 flow both freshness routes
    share. `/running/api/freshness` behaves as before.
  - **The Worker drops a bad entry, not the record.** `campaigns: {}` is a valid 200; a non-object
    `campaigns` or a bad `generated_at` is a 503.
  - **`CampaignView` carries `staleAfterHours`**, so previews don't read the default store's settings.
    With no matching upcoming race, `loadFundraising` returns `{ past: [] }` until T065.
  - **`ago()` is copied from `LastUpdated`** on purpose: a module both scripts imported would become
    a script file, which the "no script files" test forbids. The script (861 characters) changes the
    page only when something changed.
  - **Donate** is `--color-surface` on `--color-accent`, pairs the AA suite already covers, and lives
    in `theme.css`, so the Phase 5 page gets it without the goal-card chunk.
  - **A new stylesheet:** the goal-card chunk reached 4,112 bytes, over Vite's 4,096-byte inline
    limit, so `/running/` and `/running/goals/` now load `GoalCard.*.css` as a file (4 stylesheets on
    the landing page, not 3). The landing page's HTML is smaller, and it scores 100 with 0 ms
    blocking time locally.
  - **Tests:** Vitest 672, Playwright 303 passed (27 skipped by design, both projects), pytest 650
    passed (1 skipped), ruff and `astro check` clean, full gate green. `dist/` against the Astro
    bump: markup differs only on the landing page; 209 other pages differ only in CSS.
  - **PR screenshots** live on a side branch that never merges, linked by commit, because `gh` can't
    upload images and the Gate doesn't run on other branches.
- **2026-11-01** — **Fundraising card live** (#90; T062, T063). The owner ticked all three boxes: the
  stale notice's wording, this week's distance moving below a phone's first screen, and the plain
  "Fundraising" heading. `main`'s Gate finished, deploy included.
  - **Live checks:** `/running/api/fundraising-freshness` answers 200 with the contract's fields
    and a 5-minute cache, `HEAD` 200, `POST` 405, and `/running/api/freshness` is unaffected. The
    hero has no charity line, and Donate reaches the page. A dispatched refresh with the same figures
    moved `last_read_at` from 08:24:17Z to 09:48:05Z, with no commit.
  - **CodeQL:** a seventh tag-stripping regex in a unit test failed the PR's CodeQL check. It was
    dismissed as "used in tests", like the first six, and the check turned green.
  - **Target change:** the owner will raise the target to £1,000 on JustGiving at some point. The
    site reads it from there, and a target change alone publishes (tested, not yet seen live).
- **2026-11-01** — **Fundraising Phase 5 built** (T064–T078, `002-fundraising-page`, PR #93; implement
  subagent about 448k tokens). The owner confirms four in the PR. Choices later tasks build on:
  - **Owner confirms:** Donate stops at 20rem on the page only. The page names the charity once,
    above the figures (`FundraisingFigures` `showCharity={false}`). The chart's heading is "The total
    so far", with table columns "Date" and "Total raised", newest first. A finished past campaign
    reads "Final total: £1,620 raised of £1,500", with its last-updated date and JustGiving link.
  - **Menu wrap accepted** (owner pick): "Fundraising" takes a second line at 360 px, and Donate clears
    a 360 x 780 first screen by 3 px. Shared `Nav` is left alone (BACKLOG).
  - **Share image keeps the figure.** The agent raised "£0 raised for Martlets" as a poor first
    impression, and the owner's donation ended the question. A future campaign at £0 would read that
    way; nobody has picked otherwise.
  - **The chart's target label sits at the left**, overriding shared `.chart-target span` in the
    page's scoped style. At the right it hit the last point near or past the target.
  - **Code:** `campaignsWithFigures()` returns IDs, and an unreadable `campaigns.yaml` counts as none,
    so validation reports it rather than the config crashing. `FundraisingData` gained `today`,
    `CampaignView` gained `finished`, and a race with no name or run falls back to "Race".
  - **`stripTags`** in `tests/helpers/html.ts` (an `indexOf` scanner) replaces all seven regex copies.
  - **CSS:** the second page changed Vite's chunks, so `/running/` links 3 stylesheets, not 4
    (`GoalCard.*.css` is inline again).
  - **Weight:** 6.5 KB gzip, and 20.2 KB with three years of daily points.
  - **Loose end:** two `mobile-360` tests failed once locally and passed on three later runs, and
    their error text wasn't captured. If either goes red on CI, treat it as real.
- **2026-11-01** — **First real donation and target change, both proven live** (T117 in part). The
  owner gave £100 and raised the target to £1,000. A dispatched refresh (run 41300799976) took 1 min
  56 s from dispatch to deploy, within the 30-minute limit (T118's timed run).
  - **Read:** `outcome: ok`, `changed: 1`, parsed to 10,000 pence, 1 supporter and a 100,000 pence
    target. The run logged `Publishing: fundraising figures changed`.
  - **Bot commit `3391ac4`** changed only the published fundraising file, and added a point for
    1 Nov. The live card read "£100 raised of £1,000" and "1 supporter · For Martlets".
  - **Not separated:** the donation and the target change arrived in one read, so a target-only
    change is still shown only by tests.
  - **Freshness:** after a read with new figures, `/running/api/fundraising-freshness` keeps the older
    `last_read_at` until the next read, by design; the page takes the later of it and the build's.
- **2026-11-01** — **Guided review of the live card** (owner, on phone and desktop): fine on both,
  nothing to change. Neither the story reviewers nor Martlets had replied yet.
- **2026-11-01** — **Fundraising page live** (#93; T079, T080, T117). `main`'s Gate finished, deploy
  included. The page answers 200 with its menu item and sitemap entry, and the share image reads
  "£100 raised for Martlets". The owner reviewed it on a phone and a desktop: fine on both, and the
  two-point chart stays. T119's tally of site-and-JustGiving matches is **1 of 10**.
  - **Overrides stay:** the latest miniflare still pins `undici` 7.28.0 and the latest satori `fflate`
    0.7.3. wrangler 4.156.0 depends on a miniflare 5 beta, so it stays on 4.152.0.
- **2026-11-01** — **Fundraising Phase 6 built** (T081–T092, `002-fundraising-story`, PR #94; implement
  subagent about 353k tokens). Nothing visible until a story file exists. Made-up text only: no real
  story, `data/running/owner/stories/` or `VOICE.md`. The owner confirms two in the PR: the story sits
  between the figures and the chart as plain text with no card, and its paragraphs stop at 40rem on a
  desktop. Choices later tasks build on:
  - **The hash check is in the loader** (`loadRunningData`, `files.ts`), not `validateRunning`.
    Running quickstart §9 for real showed a plain `astro build` rendering text changed after approval,
    because `astro:build:start` only loads the store. Now the store and a plain build refuse it too,
    and `dist/` stays intact. The file-name, unknown-campaign and future-date checks stay in
    `validateRunning`, which the gate runs first.
  - **A missing `approved` says "needs the owner's approval before it can be published".** `toIssues`
    says "is required" for any missing field and `src/shared/` stays unchanged, so `files.ts` swaps
    the message, and a test holds it equal to the schema's `x-error`. Python reports a plain
    `required`, which is fine because no Python code reads a story.
  - **`text` has its own `\S` rule**, because defs `text` refuses the trailing line break of a `|` block.
  - **`approve-story` hardening:** it writes with `lineWidth: 0`, re-parses what it would write and
    refuses unless the text, date and hash survive, never prints parser messages (they quote the
    file), and refuses a future date or a non-slug ID.
  - **The 40rem rule is in `FundraisingPage.astro`**, because a `<style>` in `CampaignStory.astro`
    reordered the page's inlined CSS even with no story rendered.
  - **Python and `publish-check` need no registration:** ingest reads named owner files only, and
    `scan-privacy` already exempts `owner/stories/`. A test hash mustn't be all digits, or the
    provider-ID scan catches it; real sha256 output won't be.
  - **Against `main`:** 234 files on both sides, CSS files identical, `/running/` byte-identical.
    `/running/fundraising/` gains one CSS rule that matches nothing without a story.
  - **Tests:** Vitest 776, Playwright 467 passed (37 skipped by design), pytest 661 passed (1 skipped),
    ruff and `astro check` clean, full gate green. Lighthouse 100 on the `with-story` preview.

- **2026-11-01** — **#94 merged** with both boxes ticked and `main`'s Gate green (owner); T093 ticked.
- **2026-11-01** — **Fundraising Phase 7 built** (T094–T101, cloud session, PR #95; implement subagent
  about 315k tokens). Nothing visible before race day: the deploy build differs from `main` only by
  two CSS rules that match nothing yet. The owner confirms four in the PR (the result line, the
  target wording after the race, the finished form, the charity named twice). Choices later tasks
  build on:
  - **Phase:** `campaignPhase(race, finished, today)` is pure: `upcoming` or `race_day` give
    `before_race`, `awaiting_result` or `completed` give `after_race`, and `finished: true` wins
    whatever the race state. A race known only from `races/<slug>/race.yaml` is passed as
    `{ date, result_ref: slug }`, so it reads as completed. It's worked out at build time, so the
    card changes form with the 00:17 UTC daily deploy (until about 01:17 UK time on 5 April 2027).
  - **`CampaignView`** gains `phase` and `result` (from `raceResult()`: official time, else watch
    time), set only when a time is known. Past campaigns carry the same.
  - **After the race:** the lead is "Raised £X for <charity>", with the result on its own line
    ("Brighton Marathon: 3:18:42"; a visually hidden " · " keeps one sentence for screen readers).
    The target becomes `targetDetail()`: "62% of the £1,000 target", "£1,000 target reached: 100%"
    or "£1,000 target beaten: 117%". "For <charity>" leaves the secondary line.
  - **Finished:** the result and bar stay, "Final total, last updated <UK date of last_read_at>"
    replaces Donate, and there's no `FundraisingUpdated` or notice. The page's chart ends at the
    last read's date, not today (data-model.md §7 and contracts/routes.md updated).
  - **Previews:** `race-day`, `after-race`, `after-result` and `finished` complete the 13 states. They
    keep the one pinned "today" (10 Nov 2026) and move made-up races around it.
  - **SC-009 proved** by file edits in a temp repo (`fundraising-validate.test.ts`), and on the ingest
    side a finished campaign's file stays byte-identical and its alert closes. `FakeGitHub` moved to
    `ingest/tests/builders.py`.
  - **Tests:** Vitest 813, Playwright 569 passed (45 skipped by design, both projects), pytest 667,
    ruff and `astro check` clean, gate green on a deploy build (scan-privacy without the R2 map).
  - **Screenshots** went in one commit on the PR's branch, removed by the next, because a cloud
    session may push only to its own branch. They stay reachable by commit SHA.
- **2026-11-01** — **#95 merged** (Phase 7). The owner ticked all four boxes: the result line (a
  watch time unlabelled, as the hero), the target wording after the race, the finished form, and the
  charity named twice on the page. `main`'s Gate finished green, deploy included. T102 ticked.
- **2026-11-01** — **Cloud or local sessions** (owner asked; agent's view, nothing changed in the
  norms): cloud suits build slices with no secrets, no owner-guided steps and no live checks. It
  matches CI's Linux, avoids the Windows gotchas and runs without the owner's PC, with PR events
  waking it. Local stays for secrets, story and logo work, credential and token work, live-site reviews
  (until the domain is allowed), lesson harvests, Spec Kit upgrades and version checks (PowerShell,
  `C:\Projects`). Token cost is the same either way.
- **2026-11-01** — **Cloud sessions set themselves up** (PR #97): `.claude/hooks/session-start.sh`, a
  SessionStart hook registered in `.claude/settings.json` (run through `bash`), does nothing
  outside the cloud (`CLAUDE_CODE_REMOTE`). In the cloud it runs `npm ci` and `uv sync --locked`
  only when the hook, `package.json`/`package-lock.json` or `ingest/pyproject.toml`/`uv.lock`
  changed since the last success (hash files inside `node_modules/` and `ingest/.venv/`), then
  `gen-types` and links Playwright's wanted Chromium builds to the newest preinstalled ones. It's
  synchronous: about 30 s on a fresh container, 0.6 s after. Install logs go to stderr, out of the
  session's context. The network allowlist can't be set from the repo, so it's the owner's
  setting.
- **2026-11-01** — **The cloud hook works:** in the next cloud session, `node_modules/.session-start.sha256`
  existed and the full Playwright suite launched with no `playwright install`.
- **2026-11-01** — **Fundraising Phase 8 built** (T103–T110, cloud session, PR #98; implement
  subagent about 371k tokens). Nothing visible changes. Choices later work builds on; the owner
  ticked all three confirmations (the redeploy, the corrupt-state alert, leaving the low findings):
  - **Drills:** `tests/e2e/stale.spec.ts` gains fundraising (SC-003): a published file read 7 days ago
    with made-up figures, `/running/fundraising/` in `pageTypes()`, and five desktop-only tests (in the
    HTML, 503, JS off, and each notice alone). The new `tests/e2e/fundraising-none.spec.ts` (SC-006)
    builds a copy with `campaigns.yaml` but no published file: no page, image, nav, sitemap entry or
    card element, and the hero keeps "For Martlets". Both build through the new
    `tests/helpers/scratch-site.ts`.
  - **SC-004:** a planted Gift Aid figure and donor name fail both `scan-privacy` and `publish-check`.
    The scan reports only a rule's first match in a file, so the test plants each key alone, then both.
  - **Lighthouse** (T106, mobile, deploy build): landing and fundraising both 100, LCP 0.90 s, 12.0 KB
    and 6.9 KB gzip, no script files, no third-party requests. `PAGE_TYPES` now includes fundraising.
  - **Graduation review (T108) fixed two faults:**
    - **Redeploy after a failed deploy** (`refresh.yml`, shared with Running). After a refresh whose
      deploy failed, the next read compared JustGiving with the repo, not the live site, so it moved
      the live "Figures updated" time on while the page still showed the older figures, for up to
      about a day (SC-005). The decide step now finds the latest of the last five completed refreshes
      that reached deploy, and if that deploy failed, was cancelled or timed out, the run publishes
      and deploys its gated build. A failed `gh` call means no redeploy. A deploy cancelled while
      queued costs one extra deploy at most.
    - **A corrupt `state/fundraising.json` now alerts** (`StateCorrupt`, still `archive_unavailable`,
      exit 14): every active campaign's issue opens, where before the figures went stale silently
      (FR-006). An R2 outage still opens nothing.
    - **Left, low:** a queued run comparing against its older checkout (heals next run), a new
      campaign whose first read never saves (no state, so no alert), a gate build baking in a stale
      notice the script clears (as Running, R6), and the bot's commit message saying "running data"
      for fundraising-only changes.
  - **FR-003's isolation covers reads only:** the gate is shared, and a failed `process` stops
    fundraising's publish step (research.md R4). Recorded in the Running and ingest READMEs.
  - **Docs:** the Running README's *Fundraising* section is the graduation design note (adding,
    finishing and removing a campaign). `BACKLOG.md` had one fundraising entry left ("Fundraising
    spec"), now removed.
  - **Tests:** Vitest 815, Playwright 579 passed (55 skipped by design, both projects), pytest 670,
    ruff and `astro check` clean, gate green on a deploy build (scan-privacy without the R2 map).
    quickstart §1, §6–§10 and §12 ran and passed; §5 needs Actions and secrets (proven earlier on
    `main`).
- **2026-11-01** — **T112's usability check skipped** (owner, PR #98 comment), as with 001's hallway
  test: the phase-by-phase live reviews covered it. SC-001 stays unmeasured.
- **2026-11-01** — **Next specs and cloud access** (owner answers):
  - **The fitness journey story is spec 003.** CV & Blog is parked.
  - **A private family-admin section comes after it**, ahead of CV & Blog, covering scheduling,
    expenses and more (details in the agent's local memory). It clashes with the constitution (no
    logins, a public site and repo) and needs that settled before its spec.
  - **Cloud sessions reach the live site:** the network allowlist has the domain, `www` and
    workers.dev. The apex, `www` (301), workers.dev and the fundraising freshness route all
    answered from the cloud.
  - **What cloud sessions still skip:** open security alerts (no `gh api` beyond search),
    `check-versions.ps1` and Spec Kit upgrades (no `pwsh`, no `C:\Projects`), anything needing a
    secret, lesson harvests into the playbook, and deleting old branches (the permission check
    refuses it). Neither story nor reviewer replies yet (T113), and nothing from Martlets (T116).
- **2026-11-01** — **Local checks after the cloud sessions:** no open security alerts of any kind, and
  no reviewer or Martlets reply yet. A Quality run dispatched against production after #98 passed
  (41334041580). Spec Kit 1.2.5 is current. Both npm overrides stay (the latest satori still pins
  `fflate` 0.7.3, and the latest miniflare `undici` 7.28.0), and so does the TypeScript pin
  (`@astrojs/check` 0.9.12 still peer-requires `^5 || ^6`). `gh`, `uv` and maplibre-gl 6.16.0 are
  routine, so they're skipped.
- **2026-11-01** — **Spec 003, the journey story** (`specs/003-journey-story/`, specify subagent about
  204k tokens; 5 user stories, 51 FRs, 13 SCs). Owner answers from three question rounds, all on the
  recommendation except where noted:
  - **Scope:** the story page now. Videos come later, with a place left for them in each chapter and
    no hosting decision.
  - **Reader:** someone just starting out. Friends, family and sponsors come second.
  - **Form: chapters, not a progress view** (owner's correction): times and comparisons aren't what
    the story is about, and the Goals and Health pages already show them. Chapters run in time order,
    each named after a turning point and ending in "What I learned", with a figure or two at most,
    and a closing section for someone at the start.
  - **Writing:** interview, then draft, then the owner's edits and approval. Each chapter has its own
    approval tied to its text. Whichever story is approved first creates `VOICE.md`.
  - **The story keeps growing**, starting with Brighton, and earlier chapters stay as written.
  - **Finding it:** the landing link already reserved plus "Story" in the Running menu, both hidden
    until a first approved chapter exists, with Donate kept on a phone's first screen.
  - **Photos:** optional, three a chapter at most, with no other people and nothing showing where the
    owner lives or regularly runs. This amends spec 001's FR-055 (photos on race pages only).
  - **Order:** spec, then interview, then plan and build, so the page is designed around the real
    chapters.
  - **The agent changed one thing after review:** FR-020 covers private individuals, not everyone,
    because "names no one else" would have stopped the owner crediting a published source. The brief
    had over-widened the owner's answer.
  - **Public repo:** the spec holds structure only. The agent read it in full and searched it for
    personal terms. The owner's answers and the agreed arc are outside the repo.
  - `/speckit-clarify` was skipped: the question rounds covered it, and what's left is in the PR's
    boxes.

- **2026-11-03** — **Journey interview done** (six rounds, in the main conversation). The owner's
  answers and the drafts stay in `C:\temp\` (FR-036). The story's shape: nine chapters plus a
  closing section, about 1,800 words. The owner reviewed all chapters at once and approved them as
  written on 2026-11-04. Research informed the questions only, and the owner's Garmin export was read for
  aggregates, with figures from it used only once the owner confirmed them.
- **2026-11-03** — **Goals updated** (owner): half sub-1:40 (1:37:44) and VO2 max 52.5 (53) were
  achieved on 2 Nov, and the 10k sub-43 (41:43) on 4 Nov. Brighton is now **sub-3:15**, and the new
  goals are half sub-1:35, 10k sub-40, 5k sub-19 and VO2 max 55, the last counting from 2 Nov. Garmin's predictions on 3 Nov were 19:31, 40:42, 1:30:37
  and 3:18:16, with training status Productive. The weight and body-fat journey start moves to the
  first October 2025 weigh-in (9 Oct, 126.4 kg, 32.9%), and the 2023 heaviest line stays as it is
  (#102, #103).
- **2026-11-03** — **Bot data broke two UI checks, unseen on `main`** (fixed in #102). A new week put
  a label under the Training chart's last column, and the "Just achieved" heading matched a
  substring check for "Achieved". It's the BACKLOG item about Playwright only running on UI PRs.
- **2026-11-04** — **#102–#104 live, reviewed fine** (owner, phone and desktop). `main`'s Gate after
  #104 finished green, deploy included; the nightly Quality run is green, and there are no open
  security alerts. Martlets' logo came with no conditions. The story reviewers haven't replied.
  `check-versions.ps1` flags Spec Kit 1.3.0 (owner: upgrade next session, after this plan).
- **2026-11-04** — **Journey story plan** (`specs/003-journey-story/plan.md`, plan subagent on Opus
  about 277k tokens, given the story's shape only and kept away from `C:\temp`). The agent searched
  every file it wrote for private terms before committing. Ten choices go to the owner as PR boxes.
  - **Files:** owner YAML in `data/running/owner/journey/` (`page`, `note`, `closing`, one folder per
    chapter with its photos), plain text with only `{{figure-id}}` and `[text](/path/)` inline.
  - **Approval:** spec 002's `approved` block, generalised to a hash of each file's named fields plus
    photo bytes, checked in the loader; `approve-story --journey=<id>`.
  - **Figures:** structured entries; a Garmin figure in prose reads "12.3 kg (Garmin Index S2)",
    because the guidelines (re-read in full, V 6.30.2025) forbid footnotes and tooltips. Two a
    chapter at most, by schema.
  - **Finding it:** a `story` area only when a chapter exists, "Story" last in the menu, spec 001's
    `StoryLink` unchanged; the note and page wording hold back launch, the closing section doesn't.
  - **New gate step `check-links`** over the built site; privacy-scan findings in story text are
    redacted, as the scan's excerpt would quote the story into a public log.
  - **Spec edits:** FR-062 (race crowds, owner 2026-11-01) and spec 001's FR-055 (photos also in story
    chapters). No dependencies, $0. Astro 7.4.5 is out (routine; 7.4.4 here).
- **2026-11-04** — **#105 merged** with all ten boxes ticked (the plan's choices stand as written).
- **2026-11-04** — Upgraded Spec Kit 1.2.5 → 1.3.0 with the playbook's new
  `scripts/upgrade-speckit.ps1` (sdd-playbook#14, built and tested on this upgrade). Three runs
  found two script bugs, both fixed before the PR: `python -I` hid the user-installed PyYAML, and
  "identical" missed reordered hook events. The final run restored `extensions.yml` (only the
  events' order changed), and the constitution still resolves to `house-constitution`. What
  reaches us:
  - **`/speckit-taskstoissues` is removed** (unused here).
  - **The `git` extension is 1.0.3:** its fetch can't wait on a credential prompt, and `--number`
    is bounded.
  - **`/speckit-specify` loads its template through `resolve-template.ps1`**, so a preset that
    composes templates works. Tested: it returns the core spec template, and the constitution
    template is still the house one.
- **2026-11-04** — **#106 and sdd-playbook#14 merged**; `main`'s Gate after #106 finished green,
  deploy included. No open security alerts, issues or red runs; `check-versions.ps1` reports nothing
  important (`gh` and `uv` bumps are routine, skipped).
- **2026-11-04** — **Martlets logo built** (T116, `002-martlets-logo` PR). Owner picks, all on the
  recommendation:
  - **Card:** bottom right, 64 px wide, beside "Figures updated" and the page link, **below Donate**,
    because Donate ends at 777 px on a 360 x 780 phone (3 px to spare). Donate's place is unchanged.
  - **Page:** 80 px wide, beside the charity lines. It was first beside the race heading too, but at
    320 px the heading's column couldn't hold "· 18 October 2026" (it doesn't wrap), so the page
    scrolled sideways; it now sits under the heading. Donate moves from 556 to 612 px on a phone.
  - **Dark mode:** a white tile, because the logo's heart and eye are **transparent**, not white, so
    the dark surface would show through. The tile's padding is there in light mode too (same layout),
    and forced colours keep it white. Blue `#1D71B8` reads at about 3.4:1 on the dark surface, pink
    `#EC64A1` at 5.6:1.
  - **Data, not code:** `campaigns.yaml` `charity.logo` (`file`, `alt`) names a file in
    `data/running/owner/logos/` (`.webp`/`.avif` only, as owner photos are). A missing file is an
    error and an unnamed one a warning, so a later charity's campaign never shows Martlets' mark. Alt
    text: "In aid of Martlets".
  - **Unaltered:** the PNG became a lossless WebP with `exact`, so every byte of every pixel matches,
    the hidden colour under transparent pixels included (32 KB, no metadata). Astro serves it at 1x
    and 2x as AVIF, WebP and PNG (2–11 KB each); the original isn't shipped.
  - **Previews** get a made-up shapes-only logo for "Example hospice" (transparent heart included);
    "Example shelter" has none, which tests the no-logo case.
  - **`scan-images` now hands sharp the bytes, not the path.** Given a path, sharp keeps the file open
    in its cache, so the stale drill (which runs the gate in-process) couldn't delete its scratch copy
    on Windows: EPERM, even with 11 s of retries, until the worker exited. CI's Linux never saw it.
  - **Against `main`:** `dist/` differs only in `/running/`, `/running/fundraising/`, the landing's
    own CSS file (same count of stylesheets) and the 12 logo files. Lighthouse: every page 100/100.
  - **Tests:** Vitest 822, Playwright 593 passed (55 skipped by design), pytest 665 (1 skipped),
    `astro check` clean, gate green on a deploy build (scan-privacy without the R2 map).

- **2026-11-04** — **#107 (the logo) live, reviewed fine** (owner, phone and desktop, light and dark);
  all three boxes ticked, `main`'s Gate green, deploy included. No reviewer reply (T113) and no
  donations to time (T118).
- **2026-11-04** — **Journey story tasks and analysis** (`specs/003-journey-story/tasks.md`, 92
  tasks in the plan's seven slices; tasks subagent about 170k tokens including the fixes, analyze
  subagent about 165k). Analyze found 0 critical, 2 high, 7 medium and 6 low; all are fixed in the
  tasks and design docs:
  - **Approval comes after the owner sees the rendered text:** the loader refuses unapproved files,
    so the content PR renders and compares through a scratch copy approved there first (T080–T081),
    then approves in the repo (T082).
  - **Which rules run where:** schema and loader checks run in every build; `validate.ts` rules only
    in the gate's `validate-data`; `check-links` after the build (contracts/content-files.md).
  - **Figures:** a private shape check of the approved story (main conversation; nothing copied)
    found every figure fits the planned categories except daily calories, which the owner approved
    in the interview (2026-11-03), so `calories` joins the schema (owner, `garmin: Garmin`). Numbers
    that aren't measurements of the owner stay prose. Each category has fixed ref kinds, and
    `{ race: <slug> }` covers a race's official time.
  - **Existing tests that real chapters would break** are fixed in Phase 3 (T050).
  - **A chapter linking to the fundraising page** must be edited and re-approved before a campaign
    is removed, or `check-links` fails every deploy.
  - Three owner boxes in the PR: the calories category, prose numbers, and FR-078's rewording.

- **2026-11-04** — **Notes kept from the old *Next session* block** (moved here on 2026-11-05):
  - **Garmin two-step verification is proven:** the 31 Oct run and weigh-ins reached the site.
  - **The achieved 5k's "New" window ended** after 14 days, as tested.
  - **The journey story's private approval hashes can't be reproduced** (checked under several
    byte conventions, none matched), but `journey-story-review.md` was last written 28 s before
    they were recorded, so the text is as approved. At the content PR, the committed text is
    compared with that file, not with those hashes.
  - **The Martlets logo's original PNG** stays at `C:\temp\martlets-logo.png`; the repo holds a
    pixel-exact lossless WebP of it.
  - **Old screenshot branches** `002-story-screens` (#94) and `002-page-screens` (#93) hold only PR
    images. The permission check refused the agent's delete twice, so they stay unless the owner
    says otherwise; later PRs use the one-commit route #95 used.
- **2026-11-05** — **Process retro: small increments got slow** (owner pick, 2026-11-04;
  `chore-process-retro` PR, and [sdd-playbook#15](https://github.com/alexwebber/sdd-playbook/pull/15),
  which adds the same review to the harvest command). Owner picks, all on the recommendation:
  - **The decisions log moved here**, read on demand. Every session and subagent had loaded all of
    `PROJECT_MEMORY.md` (171 KB, about 43k tokens), 138 KB of it this log. *Next session* is now
    status plus follow-ups (12 KB to about 5 KB); norms and upstream candidates stay. About 30 KB
    is loaded now.
  - **Recurring checks are scripts with thin skills:** `scripts/process/` holds `session-start.ts`
    (git, `main`'s workflows and refresh count, issues, security alerts, PRs merged with unticked
    boxes, live freshness, core npm versions with known holds, the two overrides,
    `check-versions.ps1`, dated triggers), `after-merge.ts` (boxes, the PR's checks, `main`'s Gate
    for the merge commit followed to the end, live pages, local tidy-up) and `pr-ready.ts`
    (private terms, `dist/` against the merge-base, PR checks). The `/session-start`,
    `/after-merge` and `/pr-ready` skills run them and say how to act on each flag. Node and `gh`
    only, so they work locally and in the cloud; session-start takes about 15 s.
  - **Dated follow-ups are data:** `process/triggers.yaml`, listed by session-start when due or
    within 14 days. Follow-ups waiting on an event stay in *Next session*.
  - **Private terms live outside the repo** (`C:\temp\private-terms.txt`), built from the privacy
    rules in the private notes and the agent's memory. A match prints its place and the term's
    number and mask, never the term. None of the terms appeared anywhere in the repo when it was
    built. The park the privacy rules name was never written down, so it can't be listed.
  - **First run's findings:** wrangler 4.157.0 now uses miniflare 5.20261103.0-beta, which pins
    `undici` 7.30.1 (our override's fix); wrangler stays held while that is a beta. #101's
    unticked photos box was answered in a comment (2026-11-01), so it's settled.
- **2026-11-05** — **Skills for every part of the SDLC** (owner, after the retro): not only the
  checks, but repeated implementation work (Astro cards, charts, data files, tests), reviews and
  process steps become skills, in this project or in sdd-playbook for future projects. Owner picks,
  all on the recommendation:
  - **Inventory and a first batch before 003 Phase 1**: the inventory from evidence (how often,
    cost, project or playbook), the owner's picks, then the skills Phase 1 needs, so Phase 1 uses
    them and its token cost can be compared with 002's slices. The rest are built the second time
    a task comes up.
  - **`AGENT_TIPS.md` becomes topic skills** in sdd-playbook (e.g. astro, cloudflare,
    github-actions, playwright-testing), shipped by house-process, so they load when the topic
    comes up, subagents included.
  - **Normal PR review**: one line per skill in the PR; each is proven by its first real use.
- **2026-11-05** — **#109 merged** with both boxes ticked: the trimmed *Next session* is complete, and
  wrangler stays held at 4.152.0 until miniflare 5 is a stable release. `main`'s Gate finished
  green, deploy included, and `/after-merge` (its first real use) found nothing to act on.
- **2026-11-05** — **#110 merged** and checked with `/after-merge` (Gate and deploy green). Reinstalled
  house-process 0.12.0 from the playbook's `main` after sdd-playbook#15 merged: the harvest command
  gains the review of repeated procedures and loaded memory, and the template its note on moving
  the decisions log out. `extensions.yml` is unchanged.
- **2026-11-05** — **#111 merged** (house-process 0.12.0) and checked with `/after-merge`: no boxes,
  10 checks and `main`'s Gate green, deploy included, `/` and `/running/` answer 200. Same session:
  **astro 7.4.5** (string tag names render strictly, so `/` or `=` can't change the markup) and
  **maplibre-gl 6.16.0** (fixes a map that collapses to one pixel when a phone browser returns from
  the background, and maps that stop loading after iOS stops their workers) adopted, as core
  releases with fixes that touch us. `session-start.ts` gains `SETTLED`, so a merged PR whose
  unticked box was answered elsewhere (#101) stops being flagged at every session start.
- **2026-11-05** — **#112 merged** and checked with `/after-merge` (Gate and deploy green, live pages
  200). The owner: no reply yet from the Martlets story reviewers; the lab test (001 T142) probably
  won't be until 2027, so it moved from the every-session asks to a dated trigger on 2027-01-04.
- **2026-11-05** — **Skills inventory and the first batch** (owner picks, after the inventory from
  the PR list, the three specs' tasks, this log, *Upstream candidates* and `AGENT_TIPS.md`):
  - **Everything in one session**, on the owner's choice over the split recommended (project batch
    here, playbook batch next session).
  - **Project skills:** `owner-data-file` (schema, fixtures, registration, validation, the approved
    text variant; owner data files were added 10 times, `campaign-story` touching 33 files),
    `gate-check` (5 gate scans so far) and `tests`. `tests/helpers/owner-data.ts`'s `emptyOwner()`
    replaces the 7 hand-written `OwnerData` stubs, so a new owner file changes one fake.
    `/pr-ready --suites` runs the PR routine's step 2 for what the branch changed (`suitesFor` in
    `scripts/process/lib.ts`, unit-tested). `/after-merge` also deletes local branches whose tip is
    on `origin/main` or was merged by a PR (71 of 74 today), and lists the rest.
  - **The improvement loop** (owner asked for one): skill gaps reported by each subagent brief and
    fixed in the same PR; `process/skill-candidates.yaml` (12 tasks done by hand, counts from the
    evidence) kept by each handoff and listed by `/session-start`, with a candidate built before the
    work its `next` names; and a skills review in the lesson harvest.
  - **Playbook** ([sdd-playbook#16](https://github.com/alexwebber/sdd-playbook/pull/16), house-process
    0.13.0): the 90 agent tips moved unchanged into 15 topic skills, `AGENT_TIPS.md` kept as an
    index so section links still land; `implement-brief`, `handoff` and `guided-review` commands;
    the harvest's skills review; the template norm *Repeated work becomes skills*. Test-installed
    in a throwaway worktree: all 21 skills install.
  - **Kept local branches:** `002-fundraising-card-screens` and `002-story-screens` (PR screenshots
    only) and `003-handoff-interview` (a memory note superseded by #107), for the owner.
- **2026-11-05** — **#113 and sdd-playbook#16 merged.** `/after-merge 113`: Gate and deploy green,
  live pages 200, and the new pruning deleted 71 merged local branches. The owner ticked deleting
  the three kept branches, but the auto-mode permission check refused `git branch -D` and
  `git push origin --delete` on them, so the owner runs those (or adds a permission rule).
  sdd-playbook#16's box (implement subagents commit and stop before pushing) merged unticked: ask
  before the Phase 1 brief relies on it. Reinstalled house-process 0.13.0 from the playbook's
  `main` (`chore-house-process-0.13.0` PR): 18 new skills, `extensions.yml` unchanged; `CLAUDE.md`
  now points at the topic skills.
- **2026-11-05** — **sdd-playbook becomes `software-factory`** (owner raised it; picks all on the
  recommendation): the repo is heading towards a factory for new software, built from earlier
  ventures' lessons and moving towards autonomous creation. Name `software-factory`, with "an
  agentic software factory" as its tagline (the word in the name would date). A *Vision* with an
  autonomy ladder comes first, from a question round: each rung, the evidence that unlocks it, and
  the constitution or norm changes it would need, proposed and never adopted early (today's
  every-PR approval and Principle VIII stand until then). Its own session, next, before 003 Phase 1.
- **2026-11-05** — **#114 merged** and checked with `/after-merge`: Gate and deploy green, live pages
  200. The three kept local branches are still there (the owner ticked deleting them; the
  permission check refuses the agent's delete). software-factory#16's box is settled: the owner meant
  to tick it, so implement subagents commit and stop before pushing.
- **2026-11-05** — **The rename and the Vision** (owner picks, all on the recommendation). The
  GitHub repo is now `alexwebber/software-factory`, and
  [software-factory#17](https://github.com/alexwebber/software-factory/pull/17) (0.14.0) renames
  every mention and adds the README's *Vision*. It sets out an autonomy ladder of **five rungs by
  risk**: process PRs, then dependency and CI fixes, implement slices, plan and tasks, and
  brief-to-live. The rules:
  - Rungs are defined by the factory and climbed **per project** (a new project starts at 0).
  - A rung unlocks on **a clean streak plus a check that has caught a planted fault**. The agent
    proposes the amendment and the owner ratifies it.
  - **An incident drops the project one rung automatically**, and it's logged here.
  - Self-merged work is shown **in the reviews the owner already does** (`/session-start`, guided
    reviews).
  - **Authored content is a separate track**, owner-approved at every rung. Delegating it needs its
    own eval suite and a Principle VIII amendment.
  - Nothing is adopted yet. The streak lengths are starting numbers, asked in #17's boxes.

  This repo's PR updates the paths and installs house-process 0.14.0 from #17's branch. Its
  extension files are what #17 merges, so no second reinstall is needed unless #17 changes them.
  The local folder can't be renamed while VS Code holds it ("Access denied"), so on the owner's pick
  a one-off watcher (`C:\temp\rename-software-factory.ps1`, started through WMI so it outlives VS
  Code) renames it once VS Code closes, and updates the alexanderwebber, agents and art workspace
  files. The agents and art repos have no mentions of the old name.
- **2026-11-05** — **#115 and software-factory#17 merged** and checked with `/after-merge`: #115's
  checks, Gate and deploy green, live pages 200. #17's two boxes are ticked (the streak lengths and
  rung 5's three-month look-back stand as starting numbers), and it merged as the single commit
  #115 installed 0.14.0 from, so no reinstall. The folder rename was still waiting: VS Code had
  been running since 18 Oct, so closing windows never quit it. The watcher renames it once the
  owner quits VS Code fully (File > Exit).
- **2026-11-05** — **The software-factory rename finished** at 11:15 once VS Code was quit: the
  folder is `C:\Projects\software-factory`, and the three workspace files point at it.
- **2026-11-05** — **Journey story Phase 1 built** (T001–T022, `003-slice-1`; implement subagent
  about 352k tokens, at the low end of 002's slices, 353–471k, with three project skills loaded for
  the first time). Nothing visible: no chapter enters the repo before Phase 7. The gate gains
  `check-links` after the build; its first run on today's site found no dead link (215 pages, 2,520
  site links), and `dist/` is byte-identical to `main`'s. Made-up text only; the subagent read nothing
  under `C:\temp`. Choices later tasks build on; the owner confirms them in the PR:
  - **Figure text is strict**: one space before a unit ("12.3 kg"), `%` with none, calories grouped
    with commas from 1,000, no negative or "about" values.
  - **A period must start strictly before it ends**; "same start" means the same first day, so a
    month and its first day tie and need distinct `order` values.
  - **"Dated before the stored data"** compares the figure's `as_of` last day with the first record.
  - **Weight and body-fat figures expect the scale** from `section.yaml`, or "Garmin" if none is set.
  - **The takeaway and the note take no links or markup**; the closing section takes links, no figures.
  - **The fundraising-key privacy rule still applies to journey files** (only campaign stories are
    exempt): a chapter line starting "Donations:" would fail `scan-privacy`.
  - **Unlisted photos in a chapter folder are accepted silently** for now; Phase 5 adds the warning
    race photos get.
  - Beyond the task text: the shared schema messages start with the offending value, so journey
    files drop it (`withoutValue`); the sentinel test caught the leak.
  - Skill gaps applied in the same PR: `owner-data-file` (the hand-written fake, `withoutValue` and a
    sentinel test, two ajv and gen-types pitfalls), `gate-check` (drills on a copy call the functions,
    `dist/` checks take `--dist=`), `tests` (`tempRepo().write` and binary files, the journey helper).
    A new skill candidate: the gate drill on a scratch copy.
- **2026-11-05** — **#117 merged** (003 Phase 1). The owner ticked all seven boxes, so the checks'
  readings of figures, dates, sources, links and photos stand as built. `/after-merge 117`: the PR's
  11 checks and `main`'s Gate green, deploy included; `/` and `/running/` answer 200. The dispatched
  refresh was idle (nothing new), and an idle run skips the publish job, where the bot's gate and its
  new `check-links` step run. The 00:17 UTC catch-all always publishes, so a trigger on 2026-11-06
  checks that run, and T023 stays open until then.
- **2026-11-05** — **The four skills 003 Phase 2 needs** (process PR, before Phase 2's brief), drawn
  from specs 001 and 002: `preview-state` (made-up states behind `SHELL_PREVIEW=1`), `page-tests`
  (Playwright and axe, both projects, scratch-copy drills), `section-page` (a page, area, share image
  or landing card, and the CSS pitfalls), `pr-screenshots`. Their four candidates are removed.
  - **Screenshots became a script**, `scripts/process/screenshots.ts`, done by hand 8 times before.
    It serves `dist/` itself rather than through `astro preview` (backgrounded under a coding agent,
    and blocking Playwright's server), shoots phone shots at 360 px with `isMobile` off (full-page
    shots fail with it on), writes WebP, and with `--publish` commits to `<branch>-screens` by git
    plumbing, leaving the working tree alone. Tried for real: six shots looked right, and a publish
    served `image/webp` from `raw.githubusercontent.com` by SHA.
  - **Side branches stay after the merge** (the owner confirms in the PR): deleting one breaks the
    merged PR's images once GitHub drops the commit, and the permission check refused the deletes
    twice. They hold only made-up previews or already-public pages.
  - **The nightly Quality run is Lighthouse only**, not Playwright, so `page-tests` says real-data
    layout checks run only on UI PRs (the backlog's nightly 320 px check would close that).
- **2026-11-05** — **#118 merged** (the four Phase 2 skills and `scripts/process/screenshots.ts`).
  The owner ticked its one box: screenshot side branches (`<branch>-screens`, made-up previews or
  already-public pages only) stay after a merge. `/after-merge 118`: the PR's 10 checks and `main`'s
  Gate green, deploy included; `/` and `/running/` answer 200.
- **2026-11-05** — **003 Phase 2** (T024–T040, the story page over made-up previews). Implement
  subagent about **287k tokens** (Phase 1: 352k; 002's slices 353–471k), with four new project skills
  loaded (`preview-state`, `section-page`, `page-tests`, `tests`). Six preview states behind
  `SHELL_PREVIEW=1`; `dist/` byte-identical to `main`'s, as nothing a deploy build routes imports
  the new components. Choices beyond the task text, for the owner to confirm in the PR: a set-apart
  figure carries its source in brackets like an inline one; a period whose ends are days reads
  "15 Mar to 20 Sep 2001" (the year once when shared); the takeaway has a 1 px border, a 6 px start
  edge in the accent colour (Highlight in forced colours) and the surface background; the set-apart
  figure is smaller with a 2 px start rule, and the note smaller in the secondary colour. A period
  renders as two `<time>` elements, as HTML has no range form. `loadJourney` also refuses stray
  markup and a placeholder naming no figure, so a plain build can't render them.
  - **The main conversation's look at the screenshots** caught the page title sitting right on the
    first chapter's heading (no "Last updated" line between them), which read as title and subtitle;
    `story.css` now puts 2rem above the first chapter. No test covered it.
  - **Skill gaps applied in the same PR**: `preview-state` (the journey helpers, `lorem()`'s capital,
    the lone `section.yaml` warning), `section-page` (`imageAlt` required, `current` takes an href, a
    hiding prop skips its data read, components-only slices), `page-tests` (heavier edges by width,
    exact approved text, batched breaks), `pr-ready` (the subagent's terms file, `dist/` left as a
    deploy build). `pr-ready --suites` now prints Playwright's counts per project (`playwrightCounts`),
    which took the subagent a second four-minute run.
- **2026-11-05** — **#119 merged** (003 Phase 2). The owner ticked all four boxes, so the brackets
  on a set-apart figure's source, the "15 Mar to 20 Sep 2001" periods, the takeaway box and the
  smaller set-apart figure and note stand as built. `/after-merge 119`: the PR's 11 checks and
  `main`'s Gate green, deploy included; `/` and `/running/` answer 200 (nothing live changed).
- **2026-11-05** — **Spec Kit 1.3.0 → 1.3.1** (core), via `upgrade-speckit.ps1`. The only real
  file change is the git extension's `initialize-repo.ps1` keeping git warnings from failing on
  Windows PowerShell 5.1 (#5252), plus version stamps; no skill changed. The CLI fix that stops uv
  tool installs upgrading themselves on Windows (#5149) is why it matters here. **Astro 7.4.6
  skipped** as a routine patch (i18n, dev server, `astro check` exit codes; no security fix).
- **2026-11-05** — **The `gate-drill` skill** (process PR, before 003 Phase 3's brief), drawn from
  the four drills done so far (002's stale and none drills, 003's T022 and `check-links`). The
  repeated steps became helpers in `tests/helpers/scratch-site.ts`: `runGate` (the gate's steps on a
  copy, in the gate's order, stopping where the gate stops; a unit test keeps `GATE_STEPS` equal to
  `action.yml`'s), `buildFailure`, `snapshotDist` (a failed build leaves `dist/` intact),
  `scratchRepo` (the journey writers plant files in a copy) and `serveDist` (the copy's `dist/` for a
  browser, files indexed up front as CodeQL wants). `stale.spec.ts` now uses `runGate` and
  `serveDist`, which adds `check-links` to that drill. A one-off run: a clean copy passes all six
  steps (about 10 s with the build), and a changed approved chapter stops validate-data and a plain
  build with file, entry and field, leaving `dist/`'s 249 files byte-identical. `gate-check` and
  `page-tests` point at the skill, and its candidate is removed.
- **2026-11-06** — **003 T023 done**: the 00:17 UTC catch-all refresh (run 42135693545) published,
  and its gate's `check-links` passed (216 pages, 2,532 site links, 0 issues) before the deploy,
  which succeeded. The bot's deploys now go through the link check; the trigger is removed.
- **2026-11-06** — **#120 and #121 merged** (Spec Kit 1.3.1; the `gate-drill` skill). Neither had
  boxes. `/after-merge`: each PR's 10 checks and `main`'s Gate green, deploy included; `/` and
  `/running/` answer 200 (nothing live changed). **Astro 7.4.7 skipped** as a routine patch (an image
  endpoint fix for case-sensitive filesystems, which a static site doesn't serve).
- **2026-11-06** — **003 Phase 3** (T042–T051, finding the story). Implement subagent about **291k
  tokens** (Phase 1 352k, Phase 2 287k), with `section-page`, `tests`, `gate-drill`, `page-tests` and
  `pr-screenshots` loaded. The `story` area (route, "Story" last in the menu, share image, sitemap)
  exists only when `journeyChapterIds()` finds a chapter, and `SectionLinks` leaves out the area the
  story panel already leads to. `dist/` byte-identical to `main`'s (250 files). The launch drill
  (a copy of the real data plus a made-up approved chapter) measured, at 360 x 780, the menu on two
  lines with "Story" beside "Fundraising", and Donate from 733 to 777 px, unchanged from `main`; so
  the stop-and-ask rule (research.md R8) wasn't triggered. At 320 px Donate is below the first
  screen with or without "Story", as on `main` today (FR-043 covers 360 x 780 only). The drill's
  320 px check covers one page of each type plus the story page (the menu is the same on all).
  - **The owner's answers on #122** (2026-11-06), after the agent's three PR boxes were reviewed
    with them: the story's share image gets the "Running" label every Running card has (the task
    text had share text and site name only; the spec's rule is "words only", no figure); the 320 px
    sample was a test choice, not an owner question, so it moved to the PR's checks; and **Donate
    should always be on the first screen**, which the live landing page doesn't manage today (below
    it at 320 px, and at 360 x 780 under Linux's font). That is its own piece of work, a live layout
    change with a firmer target (about 360 x 640 on every font we can test, with a margin), taken
    before 003 Phase 4.
  - **T050** also found `story.spec.ts` asserting the preview menu has no "Story", which would fail
    at launch; it now follows `journeyChapterIds()`. All four every-page fixes were proven by
    planting a made-up story into the drill copies (15 passed), then reverted.
  - **Donate's first-screen check is relative** (owner, 2026-11-06, on #122). CI's `playwright` job
    failed it: under Linux's system font Donate ends at 804 px of 780, against 777 on Windows, with
    or without "Story", because the site uses `system-ui`. The owner chose "Check Story moves
    nothing": the drill now measures the same page with "Story" shown and hidden, and asserts the
    same menu lines (and at most two) and Donate at the same height, which fails on any font (proven
    by also hiding "Fundraising": a line fewer, Donate 36 px higher). The absolute position is
    printed, not asserted. Real phones' fonts (Roboto, San Francisco) differ again.
  - **Skill gaps applied in the same PR**: `screenshots.ts` gained `--dist=<dir>` and per-path
    `,width=` and `,first-screen` (a drill's copy, shot several ways in one table); `gate-drill`
    (measuring a phone's first screen from the desktop project, `DRILL_KEEP_DIST`, rebuilds last);
    `section-page` (export a conditional area so tests can force it with a `vi.mock` getter).
- **2026-11-06** — **#122 merged** (003 Phase 3). No boxes (the owner's three answers were settled
  in the PR before the merge). `/after-merge`: the PR's 11 checks and `main`'s Gate green, deploy
  included; `/` and `/running/` answer 200. Nothing visible changed (the story needs a chapter).
- **2026-11-06** — **Donate always on a phone's first screen** (owner, after #122). The owner's Pixel
  (Chrome, about 411 x 770) showed Donate whole and the card's foot (logo, "Figures updated") cut
  off; at 360 x 640 Donate was below the screen (775–804 px by font). The owner's picks, from
  screenshots of three layouts:
  - **The target is the Donate button**, not the whole card, on a **360 x 640** first screen with
    **24 px to spare**, on every font we can test. `landing.spec.ts` asserts it. Measured: Windows'
    Segoe UI 582, Roboto 580, CI's Linux font (DejaVu Sans, 804 before, as CI reported) 609. At
    320 px Donate ends 606–680, which the target doesn't cover.
  - **The menu stays on one line on phones and scrolls sideways** (the owner found the two-line menu
    annoying; shorter words, icons and a Menu button were the other options). It fades out at its
    end, with end padding as wide as the fade; a small inline script scrolls the current page's link
    into view (so "Fundraising" and, at launch, "Story" show when current); `scroll-padding-inline`
    makes keyboard focus bring a link fully clear of the fade, which a test found it didn't without.
    Without JavaScript the list starts at its beginning. Wider screens keep the row.
  - **Layout A** over B (the bar kept above Donate, only 13 px to spare on CI's font): a tighter site
    header, page heading and "Last updated"; the race date in the "Focus race" line so the name keeps
    one line; the card's "Fundraising" heading for screen readers only; Donate straight after the
    total. The fundraising page keeps its order (`donateFirst` is the card's alone).
  - **The story page now has one script**, the menu's (spec 003's "no script" test was stricter than
    FR-071, which asks only that the content work with scripts off). Tests allow that one inline
    script and no script files.
- **2026-11-06** — **#123 merged and live, reviewed fine** (owner, Pixel and desktop). No boxes.
  `/after-merge`: the PR's 11 checks and `main`'s Gate green, deploy included. The script's live
  fetch failed once ("fetch failed"); curl straight after got `/running/` 200 with "Donate on
  JustGiving" and the menu script. The fundraising page's wrapped heading stays as it is (the owner
  saw nothing to change). Garmin reading the same day: training status Productive, predictions 5k
  19:31, 10k 40:31, half 1:30:00, marathon 3:16:47 (added to `manual-metrics.yaml`). Astro 7.4.7
  skipped: dev-server, i18n and on-demand image-endpoint fixes, none touching a static build.
- **2026-11-06** — **#124 merged** (Garmin reading of 6 Nov). No boxes; the PR's 11 checks and
  `main`'s Gate green, deploy included. `/after-merge`'s live fetch failed again ("fetch failed"),
  while curl and Node's fetch run straight after (foreground and background) got 200, with 3:16:47 on
  `/running/` and "6 Nov 2026" on `/running/health/`. So it's intermittent: `after-merge.ts` now
  retries three times, 10 s apart, and names the cause's code if all three fail.
- **2026-11-06** — **003 Phase 4** (T053–T060, the chapter list). Implement subagent about **272k
  tokens**, 131 tool calls, 80 min (Phase 1 352k, Phase 2 287k, Phase 3 291k), with `preview-state`,
  `section-page`, `tests`, `page-tests`, `gate-drill`, `pr-screenshots` and `pr-ready` loaded. A
  closed `<details>` "Chapters" under the title with a `<ul>` of names, and "Back to chapters" after
  each takeaway, both from four chapters (`CHAPTER_LIST_AT`), with no script of its own. The
  `four-chapters` preview is written last from its own seed, so every other state's files stayed
  byte-identical; `long` and `figures` (4 chapters) show the list too. The growth drill (SC-008) adds
  an earlier made-up chapter to a copy of the real site and proves every other file byte-identical
  and the first chapter's anchor unchanged. `dist/` byte-identical to `main`'s (250 files). The
  subagent broke every new check on purpose in one batch (52 Playwright and 4 unit failures), then
  restored them.
  - **Skill gaps applied in the same PR**: `preview-state` (add a state last, from its own seed;
    tests import `PREVIEW_STATES`), `section-page` (axe's `target-size` on short links under a
    `<summary>`: `display: inline-block`, and run axe with each `<details>` open), `pr-screenshots`
    (`screenshots.ts` gained `,open`, which opens every `<details>` before the shot).
  - **For the owner**: only the list's look, shown in the PR's screenshots (behaviour was settled by
    plan question 3 on #105).
- **2026-11-06** — **#125 merged** (003 Phase 4, the chapter list). Nothing visible until a chapter
  exists. `/after-merge`: the PR's 11 checks and `main`'s Gate green, deploy included; `/` and
  `/running/` answer 200 (the live fetch passed first time with the retries). Its one box, **the
  list's look** ("Chapters" between two thin rules, accent triangle, a bulleted list of names, "Back
  to chapters" in small text under each takeaway): **keep as is** (owner, at the next session start).
- **2026-11-06** — **Lesson harvest** (owner: all as proposed, and both new commands), as
  [software-factory#18](https://github.com/alexwebber/software-factory/pull/18), house-process
  0.15.0. All 75 *Upstream candidates* processed: about 65 into the topic skills (shell 8,
  windows-cloud 9, astro 4, ui-accessibility 8, testing 12, privacy-pipelines 4, github-actions 5,
  git, research and share-images 1 each), 5 into a new `tips-owner-content` skill, 5 into
  `implement-brief`'s *When it returns*, the stale-handoff lesson into the template `CLAUDE.md` and
  PLAYBOOK, and a warning in `upgrade-speckit.ps1` for a run from an empty branch. Six were already
  upstream (`pkill`, heredoc backslashes, `astro preview stop`, word-for-word briefs, the sharp
  cache, and the JustGiving staging detail, which stays here as project-specific). The skill
  candidates *question round* (9 times) and *Spec Kit upgrade* (11 times) became the house-process
  commands `question-round` and `upgrade-speckit`, so they leave `process/skill-candidates.yaml`.
  Charts (8 times) are built before the next chart work. The generic parts of `session-start.ts`,
  `after-merge.ts` and `pr-ready.ts` went to software-factory's `BACKLOG.md`. Auto-loaded files went
  from about 41 KB to 25 KB with the candidate list emptied.
- **2026-11-06** — **#126 and software-factory#18 merged.** `/after-merge 126`: 10 checks and
  `main`'s Gate green, deploy included; `/` and `/running/` answer 200; no boxes. **house-process
  0.15.0 reinstalled** with `upgrade-speckit.ps1` (Spec Kit stays 1.3.1; `git` 1.0.4 and
  `house-constitution` 0.1.2 unchanged, their diffs only timestamps and line endings). New skills:
  `question-round`, `tips-owner-content`, `upgrade-speckit`. `CLAUDE.md` takes the template's two
  changes: `owner-content` in the topic list, and fetching before reading the handoff.
  **Astro 7.4.5 → 7.4.7** (core framework, so adopted): 7.4.7 fixes the image endpoint's
  build-folder check on case-sensitive file systems (on-demand only; our site is static), 7.4.6 makes
  `astro check` fail when TypeScript or `@astrojs/check` is missing, plus dev-server and i18n fixes.
  It pins rolldown 1.3.0 beside Vite's 1.2.14, so the lockfile grows by a nested rolldown. Build,
  `astro check` and 1,062 unit tests pass.
- **2026-11-06** — **#127 merged** (house-process 0.15.0 and Astro 7.4.7). `/after-merge`: the PR's
  11 checks and `main`'s Gate green, deploy included; `/` and `/running/` answer 200; no boxes.
- **2026-11-06** — **003 Phase 5** (T062–T069, photos in a chapter). Implement subagent about **300k
  tokens**, 147 tool calls, 26 min (Phase 1 352k, Phase 2 287k, Phase 3 291k, Phase 4 272k), with
  `preview-state`, `section-page`, `tests`, `page-tests`, `gate-drill` and `pr-screenshots` loaded.
  The strip, rotate, resize and re-check steps moved to `scripts/lib/photo.ts`, given bytes, not a
  path; `add-race-photo.ts` is unchanged in behaviour (its tests pass unedited, and regenerated race
  preview photos are byte-identical). New `add-chapter-photo.ts` refuses a blank caption or alt
  text, a non-chapter target, a fourth photo, a source inside the repo and an existing name, and
  prints neither caption nor alt text. Chapter photos render as `<figure>`s with `Picture` (AVIF,
  WebP, JPEG; 640 and 1280 px; lazy, sized), a portrait one at most 24rem wide. The `photos`
  preview is written last from its own seeds; `long` gains photos in chapters 1, 5 and 9. Gate drill
  on a scratch copy: a photo added with the real script needs re-approval (validate-data stops on the
  hash); planted GPS EXIF stops scan-images naming the file; a missing caption or alt text stops
  validate-data naming the chapter and `photos[0]`; restored, the gate passes. `dist/`
  byte-identical to `main`'s (250 files). `screenshots.ts` now loads lazy images before a full-page
  shot (they came out as empty boxes).
  - **Skill gaps applied in the same PR**: `preview-state` (no `import.meta.glob` in `store.ts`;
    generated photos with planted EXIF and their own caption seed), `pr-screenshots` (lazy images,
    content far down a long page), `tests` (`Picture` in the container; regexes over attributes),
    `page-tests` (a photos recipe: layout shift, aborted image, metadata in built files),
    `section-page` (`Picture` settings, sizes per orientation, the image box).
  - **Kept without asking** (the agent's call, recorded here): a missing caption names the photo by
    its position (`photos[0].caption`), as every schema error does.
  - **For the owner**: the photos' look in the PR's screenshots (a portrait photo narrower than the
    text; small secondary-colour captions, as the race gallery's).
- **2026-11-06** — **#128 merged** (003 Phase 5, photos in a chapter). `/after-merge`: the one box
  ticked (the photos' look kept as is), the PR's 11 checks and `main`'s Gate green, deploy included;
  `/` and `/running/` answer 200. T070 ticked.
- **2026-11-06** — **Graduation review skill built** (skill candidate, 3 times by hand: #27, #46,
  #98): `speckit-house-process-graduation-review` in house-process 0.16.0
  ([software-factory#19](https://github.com/alexwebber/software-factory/pull/19)). It checks the
  graduation bar unit by unit with evidence, measures the quality bars, writes the adversarial
  review's attack questions before reading the code and proves each answer with a test, drill or
  output, triages findings (medium or worse fixed with a failing-first test; low left with a reason
  behind one owner checkbox), and sets the PR body's layout. `implement-brief` names it for
  graduation slices. The candidate is removed from `process/skill-candidates.yaml`.
- **2026-11-06** — **Spec Kit 1.3.2 and house-process 0.16.0 installed** (`upgrade-speckit.ps1`).
  1.3.2 is docs, catalog entries and a fix to uninstall manifests; the diff here is version stamps,
  the implement-brief line and the new skill. `extensions.yml` unchanged (reordered only, backup
  restored); the constitution template still resolves to the house preset.
- **2026-11-06** — **#129 merged** (Spec Kit 1.3.2, house-process 0.16.0). `/after-merge`: no boxes;
  the PR's 10 checks and `main`'s Gate green, deploy included; `/` and `/running/` answer 200.
- **2026-11-06** — **003 Phase 6, graduation** (T071–T075, `003-slice-6`; implement subagent, token
  cost below). The graduation review skill's first use, on made-up text.
  - **Figures**: Lighthouse (mobile, local, the budget script's settings) gives the `long` preview
    100/100, LCP 0.91 s, 14.4 KB gzip HTML and CSS, no script, no third-party request (median of
    three runs, all 100); `photos`, `figures` and `one-chapter` 100 too; the landing page 100, LCP
    1.13 s, 13.0 KB, on a deploy build. `scripts/lighthouse-budget.mjs` gains the `story` page type
    (skipped until the page exists) and `--path=` for previews, so preview figures come from the
    script, not by hand. Zero axe violations in every preview state, light, dark and forced colours,
    the list closed and open; a new test has Tab reach every link and control in every state.
  - **Review findings, fixed with failing-first tests**: (1) medium: `*word*` (Markdown emphasis) at
    the start of a YAML value is an alias naming no anchor, and the YAML library threw on it, quoting
    the word, so validate-data, the build and approve-story crashed with a stack trace holding a word
    of story text (FR-035). `parseDataFile` (shared storage) now reports it by line; approve-story
    refuses it. (2) medium: an empty or all-comment journey file passed validate-data as "no data
    yet", then stopped the build with a misleading message, or none naming the file; the loader now
    refuses it. (3) medium: a chapter id repeating another element's id on the page (`main`, the
    list, the closing heading, another chapter's `-title`/`-learned`) wasn't refused, and ids are
    permanent; validation now refuses it, and a page test fails if the page gains an id validation
    doesn't know. (4) low, fixed: a photo beside a chapter that doesn't list it now warns, as race
    photos do.
  - **Left, with reasons (one owner checkbox)**: a stored weight figure's expected scale is today's
    `garmin_devices.scale`, so a scale change would demand the new name for old readings (backlog
    entry; one scale so far, and the changing PR's own gate stops it); a cited run or health point
    that the bot later unpublishes stops every refresh at validate-data until the chapter is edited,
    with no alert (drilled; added to the *Alert on publish failures* backlog entry); a plain
    `astro build` that fails on a render-time check (note missing, a bad link) leaves `dist/`
    partly rewritten, unlike the loader's checks (the gate's validate-data stops both first).
  - **A shared-code change**: the alias fix is in `src/shared/storage/files.ts`, so T072's "`src/shared`
    untouched" doesn't hold; `check-boundaries` passes. Behaviour changes only for a file that used to
    crash the loader. Own checkbox in the PR.
  - **Gate drill** (`spikes/graduation/out/drill.ts`, not kept): every "can it deploy" fault stopped at
    the step it should, naming the file, with a sentinel word in every text field found in none of 22
    messages; SC-013's future `video` field, added to a copy's schema and an approved chapter, passed
    the full gate with the approval untouched.
  - **Tests**: Vitest 1,083 (43 files); Playwright desktop 433 passed (59 skipped by design),
    mobile-360 459 passed (33 skipped); `astro check` clean; every gate command green on the deploy
    build; `dist/` 250 files identical to `main`'s; `pr-ready`: no private-term match. pytest not run
    (no ingest or schema change).
  - **Cost**: implement subagent about **302k tokens**, 172 tool calls, 34 min (Phase 1 352k, Phase 2
    287k, Phase 3 291k, Phase 4 272k, Phase 5 300k), with `graduation-review`, `page-tests`,
    `gate-drill` and `tests` loaded.
  - **Skill gaps applied**: `gate-drill` here (snapshot `dist/` before each build, since a
    render-time failure leaves it partly rewritten; the fault-matrix pattern; a fresh copy path when
    schemas change), and `page-tests` here (the keyboard sweep; check a focused link's box within a
    pixel). The new `graduation-review` skill's gaps (measuring previews with the budget script, a
    fix in shared code gets its own box, five new attack questions, time zones, the questions
    listed in the PR in the order written) and `tips-shell`'s (`TZ` and `--path=` under Git Bash) go
    upstream in software-factory#20 (house-process 0.16.1), taking the `TZ` upstream candidate with them. No new skill candidate: the three tasks done by hand are now
    a script option (`--path=`), a test and the `gate-drill` matrix.
- **2026-11-06** — **#130 and software-factory#20 merged** (003 Phase 6, graduation; house-process
  0.16.1). `/after-merge 130`: both boxes ticked (the shared-storage alias fix accepted; the three low
  findings left as described), the PR's 11 checks and `main`'s Gate green, deploy included; `/` and
  `/running/` answer 200. T076 done: Phase 7 written into *Next session*; the standing follow-ups'
  triggers placed, T090 (a new chapter after Brighton) as a dated trigger from 2027-04-05 and T089,
  T091, T092 (each waiting on an event) in *Next session*. T071's nightly Quality read waits for the
  first scheduled run after the merge (03:41 UTC, 7 Nov).
- **2026-11-06** — **Lesson harvest (003 T077)**, the owner's pick: send all.
  [software-factory#21](https://github.com/alexwebber/software-factory/pull/21) (house-process 0.16.2)
  takes eight candidates into `tips-testing` (lazy images and `decode()`, screenshots and lazy
  loading, `toBeInViewport` on focused links), `tips-astro` (render-time failures partly rewrite
  `dist/`, `import.meta.glob` outside Vite), `tips-shell` (`node -e` quoting, `--ignore-cr-at-eol`
  after a generator) and `tips-privacy-pipelines` (unresolved YAML aliases throw). The ninth (a fresh
  copy path when a drill edits schemas) stays here, already in `gate-drill`. Skills review: Phase 6's
  gaps were applied in #130 and software-factory#20; no skill unused or out of date; the
  skill-candidates counts are unchanged (no task done by hand this session). Auto-loaded files 28 KB.
  House-process 0.16.1 isn't installed yet: one upgrade to 0.16.2 after #21 merges.
- **2026-11-06** — **#131 and software-factory#21 merged** (the Phase 6 handoff; house-process
  0.16.2). `/after-merge 131`: no boxes, the PR's 10 checks and `main`'s Gate green, deploy included;
  `/` and `/running/` answer 200.
- **2026-11-06** — **House-process 0.16.0 → 0.16.2 installed** (covers 0.16.1 too) with
  `upgrade-speckit.ps1`; Spec Kit stays 1.3.2 (latest), git extension 1.0.4 and the
  `house-constitution` preset 0.1.2 unchanged, `extensions.yml` the same content, the constitution
  template still resolves to the house preset. The diff is the two releases' skills only:
  `graduation-review` (0.16.1's gaps from Phase 6) and `tips-testing`, `tips-astro`, `tips-shell`,
  `tips-privacy-pipelines` (0.16.2's harvest). No project skill wraps them, so nothing else to
  change. Nothing held.
- **2026-11-06** — **#132 merged** (house-process 0.16.2). `/after-merge 132`: no boxes, the PR's 10
  checks and `main`'s Gate green, deploy included; `/` and `/running/` answer 200. The Martlets story
  reviewers haven't replied yet (owner, asked at session start).
- **2026-11-06** — **003 Phase 7, the content PR: the owner's question rounds** (T078–T082; their
  words, the approved text and the drafts stay in the private notes, FR-036). Every pick was the
  recommended option.
  - **The note and the page wording** (T078; plan open question 5): one draft set of two to three
    options each, from the approved text, in the owner's voice; the owner picked one of each and then
    answered "Approve all as written". Approved 6 Nov 2026, so launch is no longer held back.
  - **Dates the schema can't show** (T079): four approved chapters had a year, or "late" a year, as
    their date line, which `when` can't hold (a day, a month or a range). The owner chose month ranges
    taken from their answers and the Garmin export over teaching the site plain years (a code and
    spec change, and one chapter would still change). Those chapters' words are unchanged; their date
    lines are approved afresh.
  - **Figures** (T079): the three weights (the owner's figures, from the Index S2, before the stored
    series begins on 21 Oct 2025), a run distance (a stored run), and three calorie figures (the owner's,
    Garmin estimates). Every other number in the prose is a target, a limit or an expression, so
    stays prose (data-model.md §3; FR-077 note confirmed). One chapter gains the word "calories"
    after its second range, because a figure carries its unit. Chapter 9's link is words already in
    the sentence.
  - **The rendered look** (T081, desktop; the phone check waits for the live site, as the preview
    couldn't be reached from the owner's phone): one sentence in chapter 1 reworded at the owner's
    request, towards what was missing rather than a fault (now in `VOICE.md`). Then "Approve as
    shown". Dates: four files keep 4 Nov 2026 (words unchanged); six chapters, the note and the page
    wording carry 6 Nov 2026.
  - **SC-005** (T080): on a scratch copy in the session's scratchpad, every file approved, the full
    gate (validate-data with every `ref` and `garmin` checked, a deploy build, check-links,
    scan-privacy) passed, and the built page's words compared with the approved text found exactly
    the seven agreed differences and no others. The copy needs a `node_modules` junction, as copies
    outside the repo can't resolve packages; the junction is removed on its own before the copy.
  - **Menu order** (owner): "Story" moves from last to second, after Overview. On a phone the menu
    is one sideways-scrolling line, so the last items start off-screen. This replaces the #101 choice.
    The Overview gets no Story tile: the story panel above already leads there (data-model.md §9,
    unchanged).
- **2026-11-07** — **A health detail in an approved chapter may be published** (owner). `pr-ready`'s
  private-term search matched an illness named in chapter 3's approved text. The term had gone on the
  private list on 5 Nov, before the approval, under a heading that no privacy rule in the private
  notes backs. An illness isn't a public-by-intent category (constitution Principle VI), so the owner
  was asked explicitly: "Yes, publish it as approved". The term is off the private list. Lesson: a
  term listed to guard unapproved text should say so, so the content PR knows to retire it.
- **2026-11-07** — **003 T084, the full checks on the real story**: the gate's six steps clean; Vitest
  1,083 passed; astro check and pytest passed; Playwright on a `SHELL_PREVIEW=1` build, desktop 433
  passed and phone 459 passed, none failed, the `story-none` and `story-launch` drills included;
  Lighthouse (mobile, deploy build) `/running/story/` 100/100, LCP 0.91 s, 9.0 KB gzip, no script,
  and `/running/` 100/100, LCP 1.11 s, 13.1 KB. A new axe check on the real page (light, dark, the list
  closed and open, forced colours) found no violations, and stays in the suite.
- **2026-11-07** — **003 Phase 7 handoff**: no subagent; the main conversation ran the phase with the
  owner (question rounds need them). PR #133 raised with T078–T086 done; T087 and T088 wait for the
  merge. Skills: `gate-drill` gains the junction note for a copy outside the repo; `pr-screenshots`
  and `scripts/process/screenshots.ts` label real pages as real (the table always said "made-up
  data"). One skill candidate added (the owner-approved content PR), with the Martlets story as its
  `next`. Missed: `page-tests` already says the suites need a `SHELL_PREVIEW=1` build; not loading it
  cost one 10-minute run against a deploy build.
- **2026-11-07** — **#133 merged; the journey story is live (003 T087)**. `after-merge`: the PR's 11
  checks green, `main`'s Gate for the merge commit green with its deploy, `/running/` (with the panel
  label) and `/running/story/` answering 200. The live checks, scripted against
  https://alexanderwebber.com: nine chapters, the closing section and the note; "Story" second on all
  211 Running pages and current on its own; the panel with the approved label and no Story link below
  it; `/og/running-story.png` loads, with no digit (looked at); the sitemap lists the page; on a
  360 x 780 phone Donate sits at 538–582 px; no Running page scrolls sideways at 320 px. #133's one
  unticked box (the phone check) is answered by the guided review below; `SETTLED` in
  `session-start.ts`.
- **2026-11-07** — **Guided review of the live story (003 T088, T089; 002 T119)**, owner on a phone
  and a desktop, dark mode included. Phone: fine as it is. Desktop: the title and menu spanned the page
  while the text stopped at 66ch, which looked askew. Options were one column (the title wraps at the
  text's 66ch, one left edge under the menu), a centred column (even space, but the left edge leaves
  the menu's), a chapters sidebar (uses the space; a bigger design change), or leaving it. **Owner:
  one column.** Built as `SectionLayout`'s `narrow` prop (header held to 66ch in the body's font), used
  only by the story page; phones are unchanged, as 66ch is wider than a phone. T089, the reader test:
  offered once, **the owner skipped it**, as with earlier usability checks. T119: the site's
  fundraising figures match JustGiving, **tally 2 of 10**. Martlets reviewers: not replied yet.
- **2026-11-07** — **Playwright stops on a stale or deploy `dist/`** (`tests/global-setup.ts`). Two
  sessions running, page tests ran against a `dist/` that didn't hold the change (the `page-tests`
  skill already said to build with `SHELL_PREVIEW=1`, but wasn't loaded). Instead of noting the lesson
  a third time, the global setup now refuses a missing build, a deploy build (no `/shell-preview/`),
  or one older than any file under `src/` or `data/` or `astro.config.mjs`, naming the newer file and
  the rebuild command. CI and `pr-ready` build just before the tests, so they pass it.
  `PW_SKIP_DIST_CHECK=1` skips it for a run that uses only its own scratch build.
- **2026-11-07** — **#134 merged and live; the story's desktop frame narrows (owner)**. `after-merge`:
  11 checks green, `main`'s Gate and deploy green, `/running/story/` 200 with the narrow header. On
  the live page on a wide screen, the owner found the whole column "slightly left aligned": the
  70rem frame is centred, but the 66ch column filled only its left 60%. Measured on the live page:
  the site name and menu need 664 px on one line, the column is 569 px, so the frame can't simply
  shrink to the column. Two options rendered on the live page at 1680 px and shown to the owner:
  A, the story's whole frame (header, main, footer) narrows to 48rem and centres, so the site name,
  title and text share one left edge; B, the menu stays put and the column centres below it.
  **Owner: A**, knowing the menu then sits further right on Story than on other Running pages on wide
  screens. Built as `Base`'s `frame="narrow"` (`--content-narrow: 48rem`), set by `SectionLayout`'s
  `narrow`. A test holds the site name and menu to one line on the story page, so a new menu item
  that would wrap it asks for a decision. #134's box answered by this.
- **2026-11-07** — **The story's frame is 52rem, not 48rem**. #135 merged with its `playwright` check
  red, and its Gate and deploy green, so 48rem went live. The new check failed only on CI, on desktop:
  the menu wrapped below the site name. Measured with the fonts injected into the live page, the site
  name, menu and gutters need 45.6rem in Segoe UI (Windows), 45.2rem in Roboto (Android) and 51.1rem in
  DejaVu Sans (CI's Linux, and Linux desktops). `--content-narrow` is now 52rem, and all three fonts
  keep one line. The column still centres; the gap right of the text inside the frame grows by about
  64 px. `pr-ready` missed it because it treated a merged PR as "no PR yet"; it now reads the checks
  of a PR merged at the current commit.
- **2026-11-07** — **#136 live; the story reads at 18 px on a wide screen (owner)**. `after-merge`: 11
  checks green, Gate and deploy green, the live frame 832 px. At 1680 px the text column was 570 px in
  the middle of the screen, which the owner worried looked like "a narrow column in the middle".
  The column's width comes from FR-072 (66ch, lines of at most about 75 characters), so the option
  offered was larger text on wide screens. **Owner: larger desktop text.** From 75rem (1200 px) the
  story's `<main>` is 18 px (`story.css`): the column grows to about 640 px with the same words per
  line, the header's 66ch follows, and the smaller and label sizes become relative to the text there,
  so "What I learned" isn't smaller than its words. Rem headings and the menu keep their sizes, so the
  menu matches the other Running pages. Phones are unchanged. #136's box answered by this.
- **2026-11-07** — **The story's chapters sit beside the text on a wide screen (owner), replacing the
  narrow frame**. At 18 px (#137's first version) the owner still saw the same narrow column on a 14"
  laptop (about 1650 px wide) and asked for something that works at every size. Two options rendered on
  the live page at 1366, 1680 and 1920 px: A, text that grows with the screen (16 to 20 px, lines to
  72ch; the column 40–52% of the screen); B, the chapter list open beside the text, sticky, with 18 px
  text and the Running pages' usual 70rem frame. **Owner: B**, after seeing it on a local preview
  ("that looks good!"). From 64rem `ChapterSidebar.astro` (a `<nav>` named "Chapters", first in the
  source so Tab reaches it before the story) shows in a 15rem column beside the 66ch text, and the
  closed list and "Back to chapters" are hidden; below 64rem nothing changes. #135's narrow frame
  (`Base`'s `frame`, `--content-narrow`) is removed, so the menu no longer moves between Story and the
  other Running pages; the shared files are back as they were before #135. Like the closed list, the
  sidebar shows from four chapters: with fewer, a wide screen shows the column alone. FR-052 and
  `contracts/routes.md` note the wide-screen form.
- **2026-11-07** — **#137 merged and live; the first nightly Quality run with the story passed**.
  `after-merge`: 11 checks green, its box ticked (the owner: the sidebar "looks good"), `main`'s Gate
  and deploy green, the live story page with its sidebar. Quality's scheduled run (started 10:39 UTC,
  on #135's merge) measured every page type on the live site, the story included: all 100/100 for
  performance and accessibility, no script on any page, LCP 0.82–1.39 s; the story 0.92 s, 9.1 KB. The
  race page type is skipped until it's built. 003 T071's watch is done.
- **2026-11-07** — **The CV comes next; the family-admin tool moves to its own repo** (owner answers,
  two question rounds at session start):
  - **Order:** the CV, then the family-admin tool, then the blog. The owner moved the CV first
    (their priorities). The blog becomes its own spec (recommended option).
  - **The family-admin tool goes in another repo, not this site**, so this constitution needs no
    amendment for it: Principles V and VI stay. Both parents sign in with their own logins, and its
    first slice is scheduling. Details in the agent's local memory.
  - **A CV document first, the site page next** (recommended option): a Word and PDF CV, approved
    line by line, then the CV page as its own spec, built from the approved text.
  - **One single source of truth for the career** (the owner's idea): an exhaustive record that
    feeds the CV document, the site's CV page and a LinkedIn profile. It lives in a **private repo**,
    `alexwebber/career` (recommended option), so unapproved text and work sources never reach this
    public repo (Principles VI and VIII). Only approved text comes here.
  - **Sources:** work commit history, reviews and promotion documents, design docs, tickets and
    talks, and the HR record and education, through briefs the owner runs with agents at work. The
    owner expects them to be "quite bitty", so a **role-by-role interview** (recommended option)
    builds the full story, as for the journey story.
  - **Framing for the first CV:** "Engineering Leadership with specifics around agentic AI processes
    and agentic software factory type stuff" (the owner's words; "AP" in the answer was a typo for
    AI, the owner confirmed).
  - **The CV page is unlisted at first** (recommended option): live at a link the owner shares, not
    indexed and not linked from the site, until one switch makes it fully public.
- **2026-11-07** — **#139 merged** (the CV next; family-admin in its own repo): `after-merge` found
  10 checks green, no boxes, and `main`'s Gate and deploy green (42371101843), with `/` and
  `/running/` answering 200. The private career repo (`alexwebber/career`) was opened with the SSOT
  skeleton, the work-source briefs and the first interview round (its PR #1).
- **2026-11-07** — **#140 merged** (the CV framing's "AP" was a typo for AI): `after-merge` found 10
  checks green, no boxes, and `main`'s Gate and deploy green (42372054822), with `/` and `/running/`
  answering 200.
- **2026-11-10** — **The Martlets story is live (#141 merged; 002 T113–T115, 003 T092).** The family
  sent their passage, and the owner approved the full text the same day, after confirming two things:
  the family's names may appear publicly (on the site and in this public repo), and the dropped line
  about Brighton being her home was the family's choice. Martlets' figures were re-read on its site
  that day. `after-merge` found 11 checks green, the box ticked, and `main`'s Gate and deploy green
  (42817459398). The live page's story matched the approved text paragraph for paragraph. The owner
  then pasted it into JustGiving and retitled the page. The PR also fixed a 1 px sideways scroll at
  320 px on `/running/` (bar-chart labels widening the chart under Linux's font; `contain:
  inline-size`).
  - **An anonymised story example may be kept for the eval suite** (owner, ticked in #141;
    recommended option): the points the draft asked for, the draft and the approved text, names
    removed, become the first example pair for the drafting eval suite (Principle II(b)) when the
    CV & Blog work specifies it. Until then the draft stays in `C:\temp\story-draft.md`.
  - **The JustGiving photo is the owner's call with the family**: a photo of the owner is the usual
    choice; the family may prefer one of the person the page remembers. It doesn't touch the site.
- **2026-11-11** — **The career record's work sources are complete** (private repo, career#4 and
  #5 merged). The owner's choices: brief 04 became a general summary of two named repos, at the
  owner's suggestion, because specific headings invite the other agent to fill gaps; brief 02 isn't
  run (it would add nothing); the CV mention was removed from the prompt; and nothing is pulled from
  the main project of 2026, which is a company project. Interview rounds 4 and 5 settled how the
  platform work is described (built alone; a trust ladder with its first stage delegated;
  retrospectives feeding a lessons register; results shown qualitatively plus the owner's own
  observation). The owner's reviews came in as files and stay outside every repo. No subagents ran;
  the session's cost was the main conversation only.
- **2026-11-11** — **#143 merged** (the CV session's notes and handoff): `after-merge` found 10
  checks green, no boxes, and `main`'s Gate and deploy green (43054716412), with `/` and `/running/`
  answering 200.
- **2026-11-11** — **The CV's career interview is complete** (round 6, career#6), and the first CV
  draft is written for the owner's read-through (outside every repo). Settled with the owner: the CV
  names no internal systems (they're described generically); software-factory will go public once
  the owner has evolved it with another project, after an agent privacy pass, so until then the CV
  describes it without a link; incidents get one generic line. Spec Kit 1.4.0 (core) is next as its
  own short session; Astro 7.4.8 to 7.4.10 and maplibre-gl 6.17.0 were skipped as routine (no
  security fixes). No subagents ran beyond one failed page fetch.
- **2026-11-14** — **The CV becomes three outputs, and the work goes parallel.** The owner read the
  first draft's open points: the CV will be a single-page, visual hard copy with a plain twin for job
  sites, an interactive CV on this site (spec 004) that the hard copy links to, and a LinkedIn
  profile, all from the private SSOT, content first and then the redesign. He also asked to run
  several workstreams in parallel, coordinated from a new private repo rather than this one; the next
  session sets it up, with this repo's Spec Kit 1.4.0 upgrade in a second session as the first test.
  Costs get attention too: a strategy for AI usage, and a daily spend view with limits and alerts for
  the services in use, tracked from the new repo. Details stay private (the career SSOT, the agent's
  local memory).
- **2026-11-14** — **Spec Kit 1.4.0 installed** (`upgrade-speckit.ps1`, from 1.3.2, skipping nothing:
  1.3.3's fixes come with it). Neither release breaks anything the house preset or extension
  overrides: 1.3.3 is preset-removal and workflow fixes, 1.4.0 hardens file and URL handling, adds
  workflow pipe filters and maps reasoning effort for Claude Code workflow steps (we use no Spec Kit
  workflows). The diff here is version stamps and install times only: every skill, script and
  template is unchanged apart from line endings. `extensions.yml` unchanged (reordered only, backup
  restored); git extension 1.0.4, house-process 0.16.2 and house-constitution 0.1.2 stay; the
  constitution template still resolves to the house preset. Run in its own worktree
  (`C:\Projects\alexanderwebber.com-speckit`) so the parallel HQ session's checkout kept its branch:
  the first test of two sessions at once.
- **2026-11-19** — **Goals follow-up done** (the trigger of 2026-11-03): `half-sub-1-40`,
  `vo2max-52-5` and `10k-sub-43` are unfeatured now that their "New" windows have ended (16 and
  18 Nov), and `featured_goal_limit` is back to 7. The landing page shows the seven active goals;
  the three achieved ones stay on the Goals page. Spec Kit 1.4.2 (core) is out and comes next, in
  its own PR; astro 7.4.13 and maplibre-gl 6.19.0 are routine bumps with no security alert: skipped.
- **2026-11-19** — **Body fat paused while the scale is recalibrated** (owner). On 6 Nov Garmin's
  body composition was set to 18% from a photo estimate, and the Index S2 has read about 17% since,
  down from 25.6% the day before, so the site showed the 17.5% goal "achieved" on 12 Nov. The owner
  trusts neither level. Readings from 6 Nov are set aside with a new open-ended exclusion
  (`onwards: true` in `health-exclusions.yaml`, FR-067 amended), the goal is back to "working
  towards" and its card says why (a goal's description now shows on compact cards too; no other goal
  has one). Next, in its own session: research a better reference (tape measurements, photos, the
  lab/DEXA file the site already supports), then recalibrate the whole history to it, as the owner
  suggested, and remove the exclusion.
- **2026-11-19** — **Brighton target tightened to sub-3:10** (owner), from sub-3:15, after
  Garmin's prediction reached 3:14:00 and its projection for the end of December about 3:11. As
  before, both places changed together: the goal (now `brighton-sub-3-10`; no other file used the
  old ID) and `upcoming-races.yaml` `target_time: "3:10:00"`. Garmin's predictions read on
  2026-11-19: 5k 19:24, 10k 40:20, half 1:29:12, marathon 3:14:00 (`manual-metrics.yaml`).
- **2026-11-19** — **Elevation levelled to the watch's own totals** (owner). Every run's elevation
  chart sloped downhill: the watch's barometric altimeter drifts during a run (the 18 Nov loop's
  trace ended 10.6 m below its start). The owner first picked "level out loops" (a run that starts
  and ends in the same place). The archive showed most of his runs end 150–700 m from where they
  started (60 outdoor runs, Aug to Nov), so a same-place test would catch about a quarter of them,
  while the watch's gain and loss totals leave the drift out (on true loops gain minus loss was
  within about 1 m of zero, the trace 8–11 m out). His pick on that evidence: **every outdoor run
  is levelled to end at its start plus (gain − loss)**, the difference spread evenly over the
  elapsed time between the first and last altitude readings (`ingest/.../process/elevation.py`).
  The series, the splits' elevation changes and a race's course profile all come from the levelled
  trace; Garmin's gain and loss figures are unchanged. A run publishes `elev_drift_m` (left out
  under 1 m) and its elevation chart says so in a note. `PROCESSOR_VERSION` 6 republishes every run
  at the next Refresh. Treadmill runs and runs without both totals stay as recorded.
- **2026-11-19** — **Spec Kit 1.4.3** (core), from 1.4.0, with `upgrade-speckit.ps1` in its own
  worktree. 1.4.2 and 1.4.3 bring what this Windows set-up uses: the PowerShell helpers write their
  `-Json` output as ASCII and the git extension (1.0.4 → 1.0.8) reads its inputs as UTF-8 under
  Windows PowerShell 5.1 and handles non-ASCII branch names. Generated skills now carry a version
  stamp; `speckit-tasks` cites `data-model.md` fields (`Entity.field`) instead of copying their
  constraints into tasks; a new `markdown_sections.py` backs presets' bounded section replacement.
  `extensions.yml` unchanged (reordered only, backup restored); house-process 0.16.2 and
  house-constitution 0.1.2 stay, and the constitution template still resolves to the house preset.
- **2026-11-19** — **The site's `main` is checked, not locked** (owner). A PR requirement on `main`
  would block Refresh, which commits data with its `GITHUB_TOKEN`, and GitHub refuses GitHub Actions
  as a ruleset bypass actor on a personal-account repo ("Actor GitHub Actions integration must be
  part of the ruleset source or owner organization", tested on a throwaway branch's ruleset; nothing
  was created). A deploy key or the owner's own GitHub App would work, at the cost of a secret and
  loop guards in Refresh. The owner chose a check: `/session-start` now flags any commit on main's
  first-parent line that is neither GitHub's merge of a PR nor a Refresh data commit touching only
  `data/running/published/` (the two bootstrap commits of 2026-09 are allowed). The ruleset still
  blocks deletion and force-pushes. Revisit with the site-upkeep task if background agents get
  site access.
- **2026-11-20** — **Elevation corrected from repeat passes** (owner), replacing the 2026-11-19
  levelling as the default. The levelled charts still sloped downhill mid-run: on laps of a park,
  readings at the same spot 30–60 min apart were 4–15 m lower the second time, and Garmin
  Connect's own chart shows the same trace, so the drift is in the recording. Across the archive the
  watch drifted about 2 m an hour from January to May 2026, then 17–22 m an hour from July to
  November, starting between the runs of 31 May and 2 June on the same Venu X1. Levelling start to
  finish can't see drift that comes back before the finish (11 Nov: none seen, 11 m in the middle).
  Now, wherever a run passes the same spot again (within 12 m, at least 3 min later), the reading
  difference is taken as the drift between those moments. The drift is fitted as a piecewise-linear
  curve in time (a knot every 2 min, lightly smoothed, held level outside the repeat passes) and
  subtracted (`ingest/.../process/elevation.py`, no new dependency). On the November runs,
  same-spot readings 30–60 min apart now agree to 0.2–0.4 m, also on passes held out of the fit.
  154 of the 158 outdoor runs have enough repeat passes; the rest keep the gain-and-loss levelling
  as the fallback. A run publishes `elev_drift_m` (now the largest drift, signed) and
  `elev_drift_method` (`repeat-passes` or `totals`), and the chart's note says which.
  `PROCESSOR_VERSION` 7. Alternatives: a downloaded terrain model (most accurate everywhere, but
  a large data file and a new dependency), or waiting to see if cleaning the watch fixes new runs
  (the runs since June would still need correcting). The owner asked for this to be re-evaluated
  once it has been live for a while.
- **2026-11-24** — **Spec Kit 1.4.4 installed** (`upgrade-speckit.ps1`, from 1.4.3), before spec 004
  starts on it. The release fixes what we'd hit on Windows: non-ASCII preset paths in the PowerShell
  template resolver (#5502) and UTF-8 git output in the Python helpers (#5506). The diff here is those
  two fixes (`common.ps1`, the git extension's Python scripts, git extension 1.0.8 to 1.0.9) plus
  version stamps and install times. Templates, `extensions.yml` and the constitution are unchanged;
  house-process 0.16.2 and house-constitution stay.
- **2026-11-24** — **#155 merged** (Spec Kit 1.4.4): `after-merge` found 10 checks green, no boxes,
  and `main`'s Gate and deploy green (45488448469), with `/` and `/running/` answering 200.
- **2026-11-24** — **Spec 004, the interactive CV** (three question rounds; every pick the
  recommended option unless noted). The CV now exists as a plain text CV and a single-page visual
  CV (a landscape swimlane timeline), both in the private career repo; this spec makes the third,
  interactive form at `/cv`.
  - **The whole CV on one page, the timeline at its heart:** pitch, the interactive timeline, the
    other approved blocks, contact and downloads, so a reader arriving from a paper CV's link lands
    on something complete.
  - **Tapping a change opens a short card with its "why"** (one to three sentences on the problem it
    solved and what it changed), drafted and approved in the career repo before go-live; value
    changes link to their full story.
  - **The timeline draws itself on first view** (about 3 s, skippable, none with reduced motion);
    drills animate after that.
  - **On a phone held upright, time runs down the page**; landscape swimlanes from tablet width up.
  - **Email and LinkedIn, no phone number**, on the page.
  - **Both PDFs as downloads**, without the phone number (owner, not one of the options offered: "I
    think we can offer both as their initial version, but we'll want to polish both, possibly
    incrementally (i.e. more than once)"). So each new approved version replaces the old at the
    same link (FR-020).
  - **Built now, real text later:** the page is built and tested with made-up text; the real text
    comes in only after the owner's sharing rules are re-checked with them (FR-023).
  - **The visual CV's look carries over** to the page.
  - **Weekly view and download counts from server-side data**, no script on the page, if
    Cloudflare's free plan gives them per page (checked in the plan; dropped if not).
  - **The 2026-11-23 career trigger is removed**: what it asked for is now tracked outside this
    repo, with the owner.
- **2026-11-24** — **Body fat joined across the scale's reset; the goal stays paused** (owner).
  The 6 Nov 2026 drop was the scale, not the body: Garmin estimates every
  weigh-in from the *Set Body Composition* reference, which was set to 18% from a photo estimate.
  At the same weight the Index S2 read a median of 25.8% (28 Oct-5 Nov, eight readings) and 17.35%
  (10-19 Nov, ten), means 25.81 and 17.29: a step of 8.45 to 8.52 points, taken as 8.5 so every
  reading keeps one decimal. A new owner file, `health-steps.yaml` (FR-062a), adds the shift to
  every reading from the step's date on, after exclusions and before any average; the open-ended
  exclusion of 2026-11-19 goes, and the three days the scale was settling (6, 7 and 9 Nov: 18.2,
  13.5, 12.9) are excluded singly. Joined, the readings run 25.4-26.2% from 10 Nov with no visible
  step; the 7-day average is 25.7% on 19 Nov. Additive, not proportional: the two differ by under
  0.1 points over the month of evidence, and the later DEXA design is an offset too. The chart's
  note says the level is the scale's own until a lab scan has checked it. The 17.5% goal stays
  paused (`status_override: active`, its card says so) until the DEXA. **The owner's picks for
  what comes next:** a DEXA scan at about 93 kg, not before (T142 says so); then the scale's
  reference is set to the DEXA figure (one more step in `health-steps.yaml`), and the DEXA anchors
  the level: an offset per scan, sliding linearly between scans and held before the first and
  after the last, built when the first result comes. Nothing short of a lab scan sets the level.
- **2026-11-25** — **`/pr-ready` runs only the touched files' tests by default** (owner,
  2026-11-24). The full suites were slow on the owner's laptop, and the PR's checks run them on
  GitHub anyway (`tests.yml`, `gate.yml`). Without `--suites`, `pr-ready.ts` now runs the private
  terms, `vitest related` over the changed files, ingest's pytest for the changed test files and
  the tests that are named after or import a changed module (`touchedTests` in
  `scripts/process/lib.ts`), and the dist/ comparison, and names the suites it leaves to the PR's
  checks; screenshots stay with `/pr-screenshots`. `--suites` is kept for what CI can't cover: a
  suite the change needs that `tests.yml`'s path filters skip (no Vitest in CI for a `data/`-only
  change), or a red check to reproduce before fixing it. "Ready" still means every PR check green.
  Vitest loads under Node 24 from PowerShell on the laptop (checked 2026-11-25; it failed at load
  on 2026-11-19), so the default runs on the local Node and prints a note when it isn't `.nvmrc`'s:
  the PR's check on Node 22 decides.
- **2026-11-25** — **SC-002 met: every synced run was live within 3 hours** (001 T149). From
  go-live to 24 Nov, 19 runs reached intervals.icu, and all 19 appeared on the site within 3 h
  (target 95%): median 1.1 h, slowest 2.0 h (9 Nov, synced just after a Refresh). Measured per
  run from intervals.icu's `created` (when the run reached it) in the raw archive's `detail.json`,
  to the end of the Refresh run that made the commit first adding the run's published file (its
  deploy included). The Refresh run list alone, as T149 first said, can't give the sync time.
  The margin is one missed Refresh: the Worker's cron dispatches every 2 h, so a run synced just
  after a Refresh waits up to 2 h, and one failed Refresh makes that about 4 h. The backup schedule
  (every 6 h) and the `refresh-trigger-failing` issue cover a cron that stops; a single failed
  Refresh is what would breach SC-002, and session start already flags one that isn't green.
- **2026-11-25** — **Spec 004's plan** (`specs/004-interactive-cv/plan.md`, with a question round and
  three phone mock-ups, made-up labels on the real record's shape; every pick the recommended option
  unless noted).
  - **Landscape from 1024 px**; below it, the phone form. Tablets held upright get the phone form with
    two columns of tiles.
  - **The phone form is a drill-down** (owner, not one of the options offered). Both swimlane takes for
    phones were rejected: with every change labelled, "too cluttered and it's very hard to determine what
    all the lines mean"; with marks only, "you can only see 1 thing at a time and thus it's pretty
    pointless". The owner's direction: start from the themes on the first screen, drill into one to see change
    over time, with a clear trail of where you are and an easy way back out; more at the first level on
    wider screens. The third mock-up did that and the owner took it as it is. FR-007, FR-008 and US1 to US3's
    phone wording are amended to match.
  - **Roles (hats) are first-class** (owner): on the phone a theme of their own; on the landscape form,
    the bars along the top, and the way to zoom (by role).
  - **Cards: 280 characters.** Other budgets are the plan's, for confirmation in the PR.
  - **Fonts: the lean set** (Space Grotesk 700, Inter Tight 400 and 600, about 58 KB measured), self-hosted
    through Astro's Fonts API, over the visual CV's full set (about 160 KB) or system fonts.
  - **Use counts (US6) stay out of this repository**: the owner's private tooling reads them with a
    read-only token, because a workflow here would publish them. Cloudflare's documentation doesn't say
    whether the free plan allows the path field, so one test query settles it; if not, US6 is dropped.
  - **New dependencies**: `unpdf` (PDF text for the phone check), `@fontsource/inter-tight`,
    `@fontsource/space-grotesk` (research.md R17).
- **2026-11-25** — **House-process 0.16.2 → 0.17.0 installed** (software-factory#22, the lesson
  harvest) with `upgrade-speckit.ps1`; Spec Kit stays 1.4.4 (latest), git extension 1.0.9 and the
  `house-constitution` preset 0.1.2 unchanged, `extensions.yml` the same content, the constitution
  template still resolves to the house preset. The diff is the release's skills only: the harvest's
  edits across the tips and commands, and two new topic skills, `tips-data-analysis` and
  `tips-background-agents`, now in CLAUDE.md's topic list. The project skills that name tips
  (`page-tests`, `section-page`) point at ones that still exist. Nothing held.
- **2026-11-25** — **Spec 004's tasks** (`specs/004-interactive-cv/tasks.md`: 119 tasks in seven slices,
  each its own PR; tasks subagent about 271k tokens, analyze subagent about 184k). The plan PR's seven
  answers are taken in as given, but the owner picked them before he could see anything, so the four
  judged by eye each get a show-and-confirm task in the slice that first shows them: the email in words
  (T067, slice 2), zoom by role (T082) and the label fallback (T083, slice 3), "Last updated" only beside
  the downloads (T095, slice 5). Each PR shows the thing itself and asks keep or change; a change is made
  on that branch before it merges. `/speckit-analyze` found no critical issue; its 2 high and 12 medium
  findings are fixed in the spec, plan, data model, contracts, quickstart and tasks. The owner's answers
  in a question round (recommended option each time):
  - **The page's data date** (constitution Principle V) is the timeline axis's last tick, the `as_of`
    month in words, so "Last updated" stays beside the downloads only. A test pins it.
  - **FR-010 is per kind**: a change shows label, dates, lane and thread; a role label and dates; a
    "next" item its title. Next items get no dates, which would have been new text to approve.
  - **Page title <= 60 characters, description <= 160**, failing the import like the other budgets (the
    title is also drawn on the share image).
  - **A thread with one change is refused** by the import and the build rather than quietly dropped, so
    approved text never vanishes from the page unnoticed. The spec's edge case is reworded.
  - Fixed without a decision: one definition of a PDF's approval hash (over kind, file, title and the
    bytes' sha256); the compared fields for `compare-cv`, one marked occurrence per item; back and Escape
    go to the parent level and never leave the page from a shared link; the landscape SVG is sent at
    every width and hidden by CSS; zoom is reached from a role's card ("Zoom to these years"), one step
    more than the plan's question described, which T082 says; Escape's order (card, thread, zoom); the
    no-script thread link is `#thread-<id>`; schema fixtures in `schemas/fixtures/cv/`; scripts run with
    `node`, not `npx tsx`; `dist/_headers` is appended to at build, never overwritten.
- **2026-11-26** — **Spec 004 slice 1, files and checks** (T001–T038, made-up text only; nothing a visitor
  sees changes). Choices made while building it, none needing the owner:
  - **The CV schemas share one set of `$defs`** (`id`, `line`, `when`, `approval`) in `cv/timeline`, by
    reference, rather than T004–T008's approval block written out in each file. json-schema-to-typescript
    declares a referenced object in every file that uses it, titled or not, so any copy clashed in the
    generated index (TS2308). `scripts/gen-types.ts` now exports each name once and stops if two
    declarations of one name differ; the owner-data-file skill's pitfall is corrected.
  - **All CV text is one line**: a block's paragraphs are a list of one-line strings, as the import writes
    them (`lineWidth: 0`), so a line break in approved text is refused by the schema, never reflowed.
  - **`whenText` (the *Shown as* words) came forward from T041** to slice 1, because `compare-cv` compares
    `when` as words; durations and `<time>` values stay with T041.
  - **compare-cv's markup**: the header is `data-cv-item="page:page"`, a block's paragraphs are
    `paragraphs.0`, `paragraphs.1` … (from 0), the email is `data-cv-field="email"` with `data-user` and
    `data-domain`, LinkedIn is `data-cv-field="linkedin"`'s `href`. Slice 2 marks the page this way.
  - **The import checks the files as they'd be written before writing any** (the CV's own schemas and the
    rules across items, besides the export's), so a refused import leaves `data/cv/` untouched; it also
    removes a PDF the new export no longer lists, which the store would otherwise refuse as unlisted.
  - **No `page.yaml` means no CV** whatever else is in `data/cv/`; with it, `blocks.yaml` and
    `timeline.yaml` are required and `downloads.yaml` may be absent (no downloads).
  - **Phone numbers**: 10 to 15 digits with single spaces, dots, hyphens or brackets between them (8 or more
    after a `+`), not against a letter or digit, and any `tel:` link; a run of four-digit years isn't one.
    Two numbers separated only by spaces are both found.
  - A schema message's leading value is dropped as the shared messages write it (raw, in quotes), not as
    JSON: the sentinel test found a two-line card quoted back before the fix.
- **2026-11-27** — **Spec 004 slice 2, the page and the phone form** (T039–T066, made-up text only; nothing a
  visitor sees changes: a deploy build has no `/cv/`). Choices made while building it:
  - **Fonts** (T039): `@fontsource/inter-tight` and `@fontsource/space-grotesk` 5.3.0, both still the
    current release on 27 Nov (published 19 Jul 2026, OFL-1.1; the fontsource repo pushed 9 Nov, not
    archived), installed exact. Through Astro's Fonts API (stable since Astro 6, the local provider
    pointing at the packages' latin WOFF2 files): Space Grotesk 700 12.8 KB, Inter Tight 400 22.0 KB and
    600 22.7 KB, 57.5 KB in all. Astro generates the metric-matched fallbacks (Arial, from
    `sans-serif`); `<Font />` is only in `CvPage.astro`, so only CV pages load or preload them (Space
    Grotesk preloaded). Astro copies the three files to `dist/_astro/fonts/` in every build, CV or not:
    the only change a deploy build shows against `main`.
  - **The palette** (T040; FR-006, research.md R5): the visual CV's own colours, from the timeline the
    owner signed off (career repo `cv/design/timeline`, take 1, bars): ink `#171b22`, soft `#5b6370`,
    rules `#cfd5dd`, the teal accent `#0f6b6b`, the roles' slate `#2b3340`, and its five lane colours as
    `lane-1` to `lane-5` in its order (`#0e7c86`, `#b06d00`, `#cf4636`, `#7a4fb5`, `#2c4fd1`). Colours
    only; none of its text. The subagent couldn't read the private repo and drew a blue palette of its
    own; the main conversation swapped these in before the PR. `lane-6` to `lane-8` (`#b83b78`,
    `#4d7a1c`, `#7a6142`) and the dark set (the visual CV page's dark surfaces with lighter lanes) are
    new. All checked by `tests/unit/design-tokens.test.ts`: text at 5.66:1 or more, lanes at 3.89:1 or
    more, light and dark.
  - **The page item for `compare-cv` is a wrapper**, not the header: `data-cv-item="page:page"` sits on
    the `div.cv` holding the whole CV, so the contact block's email and LinkedIn fields (far from the
    header) belong to it; every other item inside carries its own `data-cv-item`. Slice 1's markup
    otherwise as recorded (paragraphs from 0, `email` with `data-user` and `data-domain`, `linkedin`'s
    `href`).
  - **The career scale**: the years before `as_of`'s year share four fifths of the width, January to
    `as_of`'s month the last fifth. At narrow widths the latest year's tick label is hidden where it
    would meet the last tick ("Nov 2026", the data date), which always shows.
  - **Packing** leaves a gap of a quarter of the minimum mark (8 px at 320 px) between marks in a row,
    so back-to-back periods read as two bars; a rough point draws as a ring in a strip, and with a
    dashed edge in a list or card.
  - **The drill's history**: tiles, rows, "Follow this thread" and the trail push an entry; previous and
    next replace it, so the browser's back always goes up a level. On back and forward the browser
    focuses the address's heading after the script runs, so the script puts focus back on the row that
    led in a moment later. `cv-js` is set on `<html>` by one inline line in `<head>`, so with scripts
    the levels never flash in reading order first.
  - **A thread's panel and its previous and next are in the card's HTML, hidden**, and shown by the
    script inside the thread; their links point at `#change-<id>` and carry `data-to` with the
    `-in-<thread>` address the script swaps in, so every `href` in the HTML resolves.
  - **UI words** not from the career record: "Timeline", "Also", "Roles", "Threads", "Where next",
    "Changes that led from one to the next", "Where the work is heading", "N directions", "Added value",
    "Follow this thread", "See it in <theme>", "Back to themes", "Previous", "Next".
  - **The launch drill caught a real fault**: the star's SVG path read as a phone number to `scan-privacy`;
    the path was rewritten and `cv-page.test.ts` checks the whole HTML, markup included.
  - **Cost**: implement subagent about **477k tokens**, 232 tool calls, 68 min (slice 1 inline; 003's
    phases 272–352k; 002's slices 353–471k): the largest slice so far, with five browser specs and two
    drills. The skill gaps it found are fixed in the same PR (`pr-ready`'s verdict when the term search is
    skipped; `page-tests`, `gate-drill`, `preview-state`, `pr-screenshots`), and the Chart candidate
    counts up to 9 (the strips and axis rows, by hand).
- **2026-11-28** — **Slice 2's three boxes kept** (#164, merged with them unticked). The owner, at the
  next session's start: "SOrry, I mean to check them, so yes keep your recommendation" So the email
  stays in words without scripts and a link with them, never joined in the HTML (Q4, T067); the visual
  CV's palette stays the CV's own, with the three extra lane colours and the dark set; and the page's own
  words stay as listed in the slice 2 entry above. `session-start.ts` lists #164 as settled.
- **2026-11-28** — **Chart skill built** (skill candidate, 9 times by hand: the shared line, XY and bar
  charts, the progress bar, and the CV's strips and axis rows): `.claude/skills/chart/`. It picks the form
  from the precedents, keeps colour to the tokens (the dataviz series, the CV's lanes) with a contrast
  test for each new one, places labels at build (HTML by percentage over a stretched SVG, or SVG text from
  measured advance widths, deliberately wide), and makes the browser's overlap check the guarantee. Built
  before spec 004 slice 3, whose brief names it. The candidate is removed from
  `process/skill-candidates.yaml`.
- **2026-11-28** — **Spec 004 slice 3, the landscape form** (T069–T081, made-up text only; nothing a
  visitor sees changes: a deploy build has no `/cv/`). Choices made while building it:
  - **Font metrics read from the font files** (T069): `scripts/gen-cv-metrics.ts` reads the installed
    Inter Tight 400 and 600 WOFF 1 files with Node's zlib (`head`, `hhea`, `hmtx`, `cmap`), so no font
    library and no browser is needed. None is a dependency of this project (`fontkitten` and
    `opentype.js` in `node_modules` belong to other packages), so measuring in Playwright's Chromium was
    the other way, and wasn't needed. Kerning is left out (it mostly narrows) and each estimate is widened
    by 6% plus 2 units. `metrics.json` holds 231 characters at the label size, 13; a unit test fails while
    it differs from what the script writes.
  - **One SVG, 1000 units wide, stretched to the timeline's width** (about 950 to 1056 px from 1024 px
    up), so text and marks scale together and the build's placement holds at every width. The time axis
    runs from 8 to 850, "Where next" is a column from 878. The roles' lane comes first, then one per theme,
    each with its name on a line of its own, 22-unit rows, and one spare row at its bottom for labels.
  - **Labels where they fit** (owner decision 3, provisional until T083): in the mark's own row just after
    it, kept 12 units clear of the next mark; otherwise as a caption in the row below, under the mark's
    start, with nothing in that row from 24 units before it; otherwise no room, and the label shows one
    row up on hover and focus (and is on the card and in the lists). The data model's "first row in its
    lane" is read as those two rows: a label further away reads as another mark's. On the made-up
    previews half of `typical`'s labels show on the whole career (29 of 58) and few of `stress`'s 72-character
    ones, as that state means them to.
  - **A role's zoom is a layer of its own, built at build** (owner decision 2, provisional until T082):
    marks, labels and ticks for each role's years, and the script only swaps which layer shows. That
    replaces T071's per-role positions as data attributes: the script holds no geometry at all, and the
    browser's overlap test checks every layer. A zoom keeps the whole career's rows (zooming only widens
    the gaps), so the picture's height stays; marks outside the role's years are left out, those crossing
    an end are cut there.
  - **Marks are filled rectangles and circles** with a clear rectangle the height of their row behind them
    as the pointer's target. An SVG element's box leaves out its stroke, so a stroked line or a zero-length
    round-capped dot (the strips' way, right for a stretched SVG) has no box for the tests to click or
    measure; this SVG scales evenly, so circles stay round.
  - **The keyboard**: the picture is one Tab stop (a roving tabindex) entered at the first role; left and
    right move along a lane in time, up and down to the nearest mark in the next lane, Home and End to a
    lane's ends; "Where next" is the last lane. The SVG carries `tabindex="-1"`: without it Chrome makes
    the SVG itself a Tab stop before its first mark.
  - **On the landscape form a card's parent is the picture**: the trail reads "Themes › <item>", and the
    back control, the trail's "Themes" and Escape close the card, focus back on its mark. The lists still
    open beneath the picture from their addresses. "Thread: <name>" with "Done", and "Whole career", sit
    at the right of the timeline's heading, so showing them moves nothing.
  - **Weight** (T072): `stress`'s built HTML is 44.4 KB gzip (589 KB raw), the SVG with its 13 layers
    18.5 KB of it; with its CSS and script 51.8 KB of the page budget's 150 KB. The script is 2.6 KB gzip of
    its 10 KB.
  - **UI words** not from the career record: "Zoom to these years", "Whole career" and "Done" (the tasks
    and contract), and the axis's month abbreviations ("Apr"); the rest were slice 2's ("Roles", "Where
    next", "Thread: <name>", "Themes").
  - **The review's fix**: in `stress` the year lines crossed the long lane names, since each layer drew
    them after the names. Each layer's lines are now a group of their own (`cv-sw-gridlayer`, switched
    with the layer) before the lanes, and the names carry a halo in the page colour.
  - **Local Vitest broke during the review** (Node 24.15.0, Vitest 5.0.5): every unit file failed before
    its first test with "Cannot read properties of undefined (reading 'config')", on `main`'s code too, a
    few hours after the subagent's unit runs passed. Not this branch: the PR's checks (Node 22) decide,
    and the local fault is left to the next maintenance session.
  - **Cost**: implement subagent about **502k tokens**, 219 tool calls, 60 min (slice 2: 477k, 68 min).
    The skill gaps it found are fixed in the same PR (`chart`: filled marks with hit rectangles, one
    `<text>` per wrapped label, the roving tabindex and `tabindex="-1"` on the SVG, hidden text in the
    overlap check, a band for the current mark, year lines before text; `page-tests`: a page with a
    second form from a breakpoint; `pr-screenshots`: the new options).
- **2026-11-29** — **Spec 005, Writing** (`specs/005-writing/spec.md`). The blog becomes **Writing**, a
  professional section built alongside the interactive CV rather than after it, and public as soon as
  possible (owner, 2026-11-27: "a simple construct to build, so let's get cracking and aim for it being
  public ASAP"). Its first strand is *Agentic Perspectives*: a weekly brief and a living "where it's
  heading" page revised monthly, with the owner's own posts beside them. The design was settled on
  27 Nov: the agent drafts and the owner approves (Principle VIII); a script with no AI fetches an
  allowlist of sources into a store, and the drafting agent reads only that, has no web tools and can
  only open a PR; the agent researches the sources, the owner prunes them, and the pipeline reviews
  them monthly. Two question rounds on 29 Nov, every pick the recommended option:
  - **First public:** the section, a short intro and the first brief, drafted in a local session; the
    weekly schedule next, the living page within the first month. The owner added: the strand should
    keep them learning what the industry is doing and turn up chances to improve their other projects
    (software-factory, their CV), "looking for opportunities to bring my various workstreams together".
  - **Where those chances go:** privately, outside this repository: a merged brief is read there for
    what it could mean for their projects. When they adopt something, a later brief may say so in a short
    public *What I'm trying* line (FR-014).
  - **A plain note on every brief** that an AI agent drafted it from the listed sources and they edited and
    approved it (FR-013).
  - **Their take on every brief:** the agent proposes one, flagged for them to rewrite in their words, and
    the brief can't publish until they have (FR-012).
  - **Following:** a feed, and a LinkedIn post drafted with each brief. The LinkedIn post waits for their
    profile, which isn't set up yet ("phase 2 / blocked until that's ready"; FR-031). No email list.
  - **Rhythm:** the draft lands early Friday; a draft still open when the next is drafted is closed and
    its still-relevant items carry over (FR-017, FR-018).
  - **Size:** three to five items, about a five-minute read, each with what happened, why it matters
    and its sources (FR-008, FR-009).
  - **The agent's call, not asked:** the fetched text is kept privately, outside this repository and
    the site (FR-025). The repository is public (Principle VI) and the text belongs to its authors, so
    the site publishes only the approved pieces, quoting at most 30 words from any one source in a brief
    (FR-011). The plan picks the private store. Writing is listed on the home page and open to search
    engines from launch, has the CV's look, and has no comments.
  - **Spec order:** Writing now runs beside spec 004, ahead of the family-admin tool (which lives in its
    own repository anyway).
- **2026-11-29** — **Spec Kit 1.4.4 → 1.4.5; TypeScript stays on 6.0.3** (a version check flagged
  both).
  - **Spec Kit 1.4.5** (released 25 Nov) is UTF-8 and BOM fixes in the CLI's extension, preset and
    script handling, which matter on Windows. `upgrade-speckit.ps1` changed only version stamps and file
    hashes here; the git extension (1.0.9), house-process (0.17.0) and the preset (0.1.2) are unchanged.
  - **TypeScript 7.0.2 is not adopted.** The pin of 2026-10-04 holds, for a firmer reason. `@astrojs/check`
    0.9.12 (latest) still peer-requires `^5 || ^6`, and since withastro/astro#18053 (merged 17 Sep 2026)
    `astro check` refuses TypeScript 7.0 on purpose, telling users to install TypeScript 6. Astro says
    `astro check` will be deprecated, and that type-checking `.astro` files with TypeScript 7 is
    experimental, through TypeScript 7.1 (beta since 20 Oct) and `@astrojs/ts-content-mapper`. So
    leaving 6.x means replacing the build's `astro check` step, not bumping a version. **Revisit when
    TypeScript 7.1 is stable** and the content mapper is out of experimental: session-start shows the
    latest TypeScript beside the hold.
  - **The local Vitest fault (slice 3's review, 2026-11-28) is Windows drive-letter casing**, not Node 24:
    started from `c:\...` (Git Bash after `cd /c/...`, or a terminal VS Code opened in `c:\`), Vitest
    loads two copies of its runtime and every file fails before its first test with "failed to find the
    current suite" or "reading 'config'" (vitest-dev/vitest#11872, open since 4 Nov; its fix, #11871, was
    closed unmerged). From `C:\...` everything passes, which is why it came and went. An upper-case
    `root` in the config doesn't help, so `npm test` and `pr-ready` now start Vitest through
    `scripts/process/vitest.ts`, which passes it an upper-case path (a no-op on Linux). From `c:\` the
    full suite then passed: 56 files, 1,631 tests. A bare `npx vitest` from `c:\` still fails. Remove the
    wrapper once Vitest ships a fix.
  - **The landing test "Donate is on a 360 x 640 first screen" no longer depends on the data's age.** It
    failed whenever a branch was built on data over 12 hours old (slice 3's first run, 28 Nov): the
    built-in out-of-date notice pushed Donate to 625–669 px. The test now answers the live freshness
    check with a fresh time and waits for the notice to hide, as it does on the real site, then measures.
    Checked on a build with two-day-old data: it fails without the change and passes with it.
  - **The live site did show the notice on 28 Nov:** PR #164's merge deployed at 20:18 UTC from a
    `refresh.json` last updated at 08:17:27, just over 12 hours, so until the 00:20 data deploy every
    Running page's HTML carried "These figures may be out of date". The freshness script hid it for
    visitors with JavaScript once its call returned (Refresh kept succeeding); without JavaScript, or
    before the call returned, it showed. Any deploy more than 12 hours after the last data commit does
    the same.
  - **Owner's pick (29 Nov): deploy builds take the last success from the live freshness endpoint**, so a
    merge never ships a false notice, while a real outage (Refresh failing for over 12 hours) still shows
    it and moves Donate down. Not "notice below Donate" or both: a real outage should be seen first.
    Built in a later maintenance session.
- **2026-11-29** — **Slice 3 merged (#165) with both boxes kept**: zoom by role (Q2, T082) and labels
  where they fit (Q3, T083), as recommended; the roles' labels are judged again on real text in slice 7.
  After the merge: 11 PR checks and main's Gate and deploy green, `/` and `/running/` answer 200 (nothing
  live changed: previews only).
- **2026-11-29** — **Spec 004 slice 4, motion** (T085–T087, made-up text only; nothing a visitor can
  reach changes). Built in the main session, not a subagent: four tasks in four files.
  - **The finished picture stays the resting state** (R10): the script only adds classes, `cv-drawing`
    for the draw-in, `data-cv-dir` while a level slides or a card rises, `data-cv-zoomed` after the first
    zoom; every movement is CSS inside `prefers-reduced-motion: no-preference`, and with reduced motion
    the script adds none of them.
  - **What skips the draw-in** (put to the owner as a box in the PR): a mouse press, a tap (a finger
    lifted without panning), a key press other than a held key's repeats, or the timeline leaving view.
    Not a wheel or a touch pan, which T086 listed: they are how a reader scrolls down to the timeline, so
    the draw-in would flash and vanish. FR-015's "a tap, scroll past or key press" holds.
  - **When it starts**: once the shown form is well in view (half of it, or 40% of a screen it's taller
    than), only from the overview; a page opened on a card doesn't draw. The landscape form watches the
    picture's wrapper, not the SVG: Chrome counts an element's own clip-path, so the sweep's first frame
    read as out of view and ended it.
  - **Timing**: the landscape sweep is 2.5 s, linear (it moves through the years), each label's 0.3 s fade
    starting at its place across the picture x 2.2 s, so the last is in by 2.5 s; the phone's strips grow
    over 0.9 s each, staggered so the last starts at 0.6 s (1.5 s in all, whatever the number of tiles).
    Both places are set at build (`--at`, `--cv-delay`), so nothing is measured in the browser. Measured
    in `tests/e2e/cv-motion.spec.ts` from the first frame drawn after the scroll: landscape 2.55 s, phone
    1.52 s (SC-002: 3 s). The phone emulation's frames can come 0.25 s apart, so the test doesn't count
    from the scroll call.
  - **Slides and zooms**: a level slides 24 px and fades in 0.2 s (from the right going in, the left
    coming out, "Previous" counting as out); `.cv-levels` clips sideways only while it slides (a timer
    takes the marker off at 0.4 s), so the page never scrolls sideways and no focus ring stays cut. On the
    landscape form a card rises 8 px in 0.3 s, a thread's dimming takes 0.3 s, and a zoom fades its layer
    in over 0.3 s: marks don't glide to their new places, since each zoom is a layer built in advance.
    Closing a card doesn't animate (FR-017 is a SHOULD; it would need the card kept on screen after it
    closes).
  - **Weight**: the script is 3.2 KB gzip of its 10 KB (2.6 KB after slice 3).
  - **PR screenshots now use reduced motion** (`scripts/process/screenshots.ts`), so a still never
    catches the draw-in half-way.
  - **A preview server on port 4321 from the main checkout** (started 28 Nov) answered Playwright's
    `reuseExistingServer`, so the first test run tested `main`'s build. This session's runs used a
    temporary config on another port; worth a check in `pr-ready` that the server on 4321 serves this
    checkout's `dist/`.
- **2026-12-01** — **Deploy builds take freshness from the live site** (the owner's pick of 29 Nov, built).
  - **How:** the gate action has a `live-freshness` input, on for the two builds that deploy (Gate on a
    push to `main`, Refresh's publish job) and off for PRs. It runs `scripts/live-freshness.ts`, which
    reads `/running/api/freshness` and `/running/api/fundraising-freshness` (three tries each), keeps
    each value only if it is a UTC timestamp no more than 5 minutes in the future, and writes them to a
    file named in `LIVE_FRESHNESS_FILE`. The Running loaders (`data/live.ts`) then take the later of the
    committed value and the live one, for "Last updated" and for each campaign's "Figures updated".
  - **Why it's safe:** these are the same values the pages' own scripts fetch after load, so the HTML now
    says what a visitor with JavaScript sees a moment later. A real outage leaves the live value old too,
    so the notice still shows and moves Donate down. A route that doesn't answer leaves the committed
    value, with a notice in the run's log; the step never fails the gate.
  - **Fundraising too:** the owner's pick named the running notice, but "Figures updated" and its notice
    lag the same way (a read that matches makes no commit), so the change covers both.
  - **Checked:** a build with the committed times aged 14 hours (running) and 28 hours (fundraising)
    carried both notices visible without the live file, and both hidden with "Last updated 1 Dec 2026,
    12:17" and "Figures updated 1 Dec 2026, 12:17" with it. Unit tests cover the parsing, a failing
    route and the loaders; the SC-003 stale drill builds without the file, as before.
- **2026-12-01** — **T118 done: fundraising's SC-002 met over November** (99.7% within 3 hours).
  - **Measured from the Refresh history**, since the owner mentioned no donation times in reviews: for
    every minute of 1–30 Nov (UTC), the wait until a donation made then would show, taken as the end
    of the deploy of the first Refresh run whose JustGiving read started after that minute and
    succeeded (a changed figure commits and deploys in that run). From each run's jobs (`gh api`): 466
    completed runs, 386 with a successful read, 80 skipped by the guard. No read-failure or Refresh
    alert issue was raised in November.
  - **Result:** within 3 hours 99.71% of the month (the bar is 95%); median wait 1.0 h, 95th
    percentile 1.9 h. The only waits over 3 hours came from two 4-hour gaps between reads (9 Nov
    16:17–20:17 and 12 Nov 20:17–00:17), the longest wait 4.05 h. The 30-minute "refresh now" limit was
    met on 1 Nov (1 min 56 s). The trigger is removed and T118 ticked.
- **2026-12-01** — **#168 merged (spec 004 slice 4, motion):** the owner kept the box as recommended (a wheel
  or a touch pan doesn't skip the draw-in). The PR's 11 checks, `main`'s Gate and its deploy were green; `/`
  and `/running/` answered 200 (`/after-merge 168`).
- **2026-12-01** — **Spec 004 slice 5, downloads** (T089–T094, made-up text only; nothing a visitor can
  reach changes):
  - **`unpdf` 2.2.3** (26 Nov 2026, MIT, unjs): read on the registry and GitHub that day, four releases in
    November, 0 open issues, not archived, its peer dependencies (`pdfjs-dist`, `@napi-rs/canvas`)
    optional. One patch past research R9's 2.2.2 ("no significant changes"). Pinned exactly, in
    `dependencies` beside `ajv` and `yaml`, since the build runs it.
  - **What is read:** every page's text and every metadata value, the Info dictionary and any XMP; the
    phone patterns of `domain/phone.ts` apply to each. A value that is wholly a PDF date
    (`D:20261124105008+00'00'`) is skipped: every writer puts one in CreationDate and ModDate, its digit
    run read as a phone number, and only a run over real generated PDFs (locally; nothing of them comes
    here) showed it. A number planted beside a date still fails. An unreadable file is an error; a
    missing one stays a warning with its download hidden.
  - **Async, kept apart:** unpdf is async, and `validateData` is called synchronously by a dozen of
    Running's tests, so the PDF half is its own function (`validateCvPdfs`, `validatePdfs`). The
    `validate-data` command runs both, the build's first hook runs the PDF half (FR-019 says the build
    refuses), `importCv` refuses the same, and the drills' `runGate` runs it as the gate does.
  - **The block:** after the contact block, each title as a plain link (the browser's PDF viewer, which can
    save it; no `download` attribute), then "PDF, 12 KB" and "Last updated 1 Dec 2026", each kept on one
    line, wrapping under the title on a phone. The size is the file's, rounded to whole KB (at least 1).
    Previews serve their own made-up PDFs at `/cv-preview/<state>/<file>` (`downloadBase`). The made-up
    titles dropped "(PDF)", since the block says it.
  - **The focus race from slice 3** (failed #168's first CI run once): after Escape closes a card through
    `history.back()`, the history handler's deferred refocus put focus back on the mark even when a Tab
    had already moved it on. It now undoes only the browser's own move (to the address's element, or to
    nowhere). Its test pauses the page's clock (Playwright's `clock.install()` alone lets time flow, and
    the race went either way): 18 of 18 runs failed without the fix and passed with it.
- **2026-12-01** — **#171 merged (spec 004 slice 5, downloads):** the owner kept Q7 as recommended ("Last
  updated" only beside the downloads). The PR's 11 checks, `main`'s Gate and its deploy were green; `/` and
  `/running/` answered 200 (`/after-merge 171`).
- **2026-12-01** — **Spec 004 slice 6, polish and graduation** (T097–T105, made-up text only; nothing a
  visitor can reach changes):
  - **The share image draws itself, not through `ogEndpoint`.** T097 named the shared endpoint, but its
    card is words only, in Inter, and the plan keeps `src/shared/` unchanged for this feature (plan.md
    *Structure Decision*, T102). `src/sections/cv/og/card.ts` renders the same way (satori, then sharp, at
    the shared 1200 x 630) with Space Grotesk 700's WOFF from its package: the approved title above one
    strip per theme and the roles' strip, packed as on the phone overview, in the section's light colours
    (a test checks them against `cv.css`). No other words, not even the site name (R12). Rows are sized
    for a two-line title and the strips sit in the middle of the room left; a rough point is a ring
    drawn a little wider than a dot, so both read the same size (looked at in a zoomed crop). The
    previews get `/og/cv-preview-<state>.png`. The page's image alt is the title "above a strip of
    changes for each theme of the career on one time scale".
  - **The unlisted switch** (`src/sections/cv/unlisted.ts`): `cvSettings()` reads `listed` from
    `data/cv/page.yaml` while the config loads (a file it can't read counts as unlisted; the build's
    first hook refuses it anyway); the sitemap's `filter` drops `/cv/` and anything under it; the last
    build hook appends `X-Robots-Tag: noindex` rules to `dist/_headers`, creating it if absent and
    keeping anything copied from `public/`. **Cloudflare's docs, read 2026-12-01**
    (developers.cloudflare.com/workers/static-assets/headers/): a `_headers` file in the assets
    directory applies to responses served straight from assets, not to ones the Worker makes ("If you
    use ... `assets.run_worker_first`, or otherwise use a Worker script, you will likely need to attach
    any custom headers ... within that Worker script"), and "will not itself be served as a static
    asset". Only `/running/api/*` runs the Worker first, so the PDFs are served from assets and the
    rules apply; one splat per rule, 100 rules, 2,000 characters a line. T116 checks the live header
    with `curl.exe -sI` after the content PR.
  - **The graduation review added `/og/cv.png` to the unlisted rules**: its only words are the page's
    title, and while the page is unlisted nothing else stopped an image search indexing it.
  - **Print** (`cv.css`, `@media print`): every level in reading order whatever the script had open, the
    swimlanes in the overview's place at any paper width (a printed page is narrower than the screen's
    1024 px switch), no trail, back links or controls, no motion, each PDF's address after its title,
    and under the header, only on paper and only with downloads, "The CV is also a PDF made for paper:
    see Downloads at the end." No `break-inside: avoid` on the picture: it would carry one that fits a
    page over to page two.
  - **Lighthouse**: the `cv` page type joins the nightly budget, skipped until `/cv/` exists.
  - **T102 over every state**: the drill's and the no-script axe sweeps now run over `minimal` too;
    `unlisted-off` is `typical`'s text with the switch on, and `minimal` has no thread or role for the
    landscape scenes.
- **2026-12-03** — **#169 and #170 merged (1 Dec, 13:31):** each PR's 11 checks, `main`'s Gate and its
  deploy were green (`/after-merge`). #169 (Astro 7.4.13, MapLibre GL 6.20.0): `/running/races/` answered
  200. #170 (deploy builds read the live freshness): the merge's Gate printed `live-freshness: running
  2026-12-01T12:17:26Z; campaigns brighton-2027 2026-12-01T12:17:22Z`, and on 3 Dec `/running/` and
  `/running/fundraising/` answered 200 with the out-of-date notice in the HTML but `hidden`.
- **2026-12-03** — **Spec Kit 1.4.5 → 1.4.7** (1.4.6 on 1 Dec, 1.4.7 on 2 Dec) with `upgrade-speckit.ps1`;
  git extension 1.0.9 → 1.0.10, house-process 0.17.0 and the preset 0.1.2 unchanged, `extensions.yml` the
  same. The scripts' changes match the notes: `setup-plan.ps1` and `create-new-feature.ps1` fill `[DATE]`,
  the git extension commits through a message file (PowerShell 5.1 split a message with double quotes),
  and `markdown_sections.py` keeps the next heading on its own line and accepts trailing spaces on the
  front matter's end. **1.4.7 announces the end of Windows PowerShell 5.1 support** (github/spec-kit#5661):
  deprecated in the next point release, removed in the one after. Microsoft deprecated 5.1 on 17 Nov 2026
  (KB5137172): still supported with security updates, but Windows 11 26H2 is the last version with it on
  by default. This project's Spec Kit scripts are the `ps` flavour, run from 5.1 on the owner's laptop.
- **2026-12-03** — **The keyboard-path test settles after Escape** (`cv-landscape.spec.ts`): it failed once
  in #170's CI (typical at 1920 px, a Tab after Escape stayed in the picture) and passed on re-run. Escape
  goes back through history; the handler focuses the mark, the browser then moves focus to the address's
  element, and a timer puts it back. A Tab in the middle went from the address's element into the picture.
  The test now waits for focus on the mark and for the page's timers before its Tab, as a reader's next key
  would; the Tab before the timer stays the next test's (paused clock).
- **2026-12-03** — **#173 merged (3 Dec, 16:22):** its 10 checks, `main`'s Gate and its deploy were green
  (`/after-merge`); `/` and `/running/` answered 200, and nothing on the site changed. The owner's laptop
  now has PowerShell 7.7.0 beside 5.1, and Claude Code's PowerShell tool runs 7.7.0, so the next Spec Kit
  upgrade runs under `pwsh`.
- **2026-12-03** — **Lighthouse 13.5.0 → 13.7.0 for GHSA-37g9-w4hg-h9qr** (`ws`, a memory-exhaustion DoS
  from unbounded automatic pong replies; 8.x before 8.23.0 and 7.x before 7.5.14, published 1 Dec).
  Lighthouse 13.5.0 brought `ws` 7.5.13 itself and 8.22.0 through puppeteer-core 25; 13.7.0 (2 Dec) drops
  its own `ws` and uses puppeteer-core 26, which needs `ws` ^8.23.0 (8.23.1 installed). `npm audit` lists
  all three copies under `nodes`, but its summary shows only the Wrangler chain: the exact pin keeps it
  from offering Lighthouse's update, so read `nodes`, not the summary. **Still open:** Wrangler's local simulator,
  Miniflare, pins `ws` 8.21.0 in every release so far (Miniflare 4.20260730.0 and 5.20261129.0-beta;
  Wrangler 4.170.0). It is a dev tool that talks to a local process, so it waits for a Miniflare
  release rather than an `overrides` pin. Lighthouse runs only in the non-blocking Quality workflow.
- **2026-12-03** — **#174 merged (3 Dec, 16:33):** its 11 checks, `main`'s Gate and its deploy were green
  (`/after-merge`); `/` and `/running/` answered 200, and nothing on the site changed. Miniflare still pins
  `ws` 8.21.0 that evening (4.20260730.0, 5.20261129.0-beta).
- **2026-12-03** — **Generated fixture YAML and JSON check out with LF** (`.gitattributes`). The CV preview's
  determinism test (`cv-validate.test.ts`) deletes and regenerates `tests/fixtures/cv-preview/data/`, which the
  import writes with LF; on a CRLF checkout (Windows, `core.autocrlf`) every run left its 16 YAML files
  "modified" with no content change. `text eol=lf` on the YAML and JSON under `tests/fixtures/*/data/` (by
  extension, so the trees' images and PDFs stay binary) and on `data/cv/` YAML, which the same import writes
  on the owner's laptop. The index was LF already: `git add --renormalize` changed nothing.

- **2026-12-03** — **#176 merged (3 Dec, 16:56):** its 10 checks, `main`'s Gate and its deploy were green
  (`/after-merge`); `/` and `/running/` answered 200, and nothing on the site changed.
- **2026-12-03** — **The Wrangler hold is lifted; Wrangler 4.152.0 → 4.171.0** (owner's pick, 3 Dec). The hold
  (#109, 5 Nov) waited for Miniflare 5 to become a stable release, but 4.152.0 already ran a Miniflare 5 beta
  (5.20261019.2-beta): every Wrangler since ships on that beta line, while Miniflare's `latest` tag stays
  4.x, so the hold kept the site on an older beta, not off one. That older beta pinned `ws` 8.21.0
  (GHSA-37g9-w4hg-h9qr, Dependabot alert 10). Wrangler 4.171.0 (3 Dec, published with SLSA provenance)
  brings Miniflare 5.20261201.0-beta with `ws` 8.23.1 and `undici` 7.30.2, so `npm audit` finds nothing and
  the `undici@7.29.1` override matched nothing: removed, with its line in `/session-start`. The release notes
  from 4.153.0 to 4.170.0 change nothing a plain `wrangler deploy` of this site uses (new commands and
  bindings, dry-run summaries, default compatibility dates for projects that set none). Wrangler now
  brings Cloudflare's API client (`cloudflare`, `@cloudflare/workers-utils`) and their helpers. From here
  Wrangler is adopted like the other core packages.
- **2026-12-03** — **#172 merged (1 Dec, 16:22; spec 004 slice 6, polish and graduation):** no boxes; the
  PR's 11 checks, `main`'s Gate and its deploy were green; `/` and `/running/` answered 200, and nothing a
  visitor can reach changed (`/after-merge 172`). T106 is done: Phase 8, the content PR, is written into
  `PROJECT_MEMORY.md`'s *Next session*, with the career record's export going to `C:\temp\cv-export\`,
  outside every repository (the agent's choice: HQ keeps the owner's documents under `C:\temp\`).
- **2026-12-04** — **Spec 005's plan: the sources pipeline, the runner and the store** (a question round at
  the start of `/speckit-plan`, every pick the recommended option). The owner had asked in the source-list
  review "we need to define what this new sources pipeline looks like", and offered to export pieces they
  like (Medium's `robots.txt` bars AI crawlers, so Medium is never read automatically) so the agent can
  "both use these pieces directly but then also ... capture the author and see if they write in other
  locations".
  - **Discovery is done by scripts only:** no agent ever reads the web. Candidates come from places the
    current sources link to often, from hand-ins' authors (their own pages' links, feed detection, a
    `robots.txt` check) and the places those pages link to; the script stores each candidate's terms page,
    and the agent without web access writes the monthly review from what was stored. Chosen over a
    separate search agent (finds more, but a page could steer what it proposes) and over no discovery.
    FR-028 amended.
  - **Hand-ins are issues in the private store's repository:** the link as the title, pasted or attached
    text as the body; the fetch script stores it and closes the issue. Works from their phone, no new
    service. Chosen over an upload folder and over email (a stored mail credential). FR-023 amended, and a
    *Hand-in* entity added.
  - **The weekly draft runs as a GitHub Actions workflow in the private store's repository** on their Claude
    Pro plan (`CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token`, which Anthropic's docs list for Pro on
    4 Dec): a step with no AI, Claude Code with file tools only, a step with no AI that opens the PR.
    FR-020's "no web, no way to merge" is then enforced by the setup. Chosen over a claude.ai scheduled
    task, whose tool limits don't remove GitHub's merge and push tools (HQ's cloud-sessions pilot), so the
    rule would only be a prompt. The spec's runner assumption is amended.
  - **The store is a new private GitHub repository** (text as files with full history, hand-ins as issues,
    the jobs in its Actions within GitHub Free's $12 a month of included compute, read 4 Dec). Chosen over
    Cloudflare R2 (no history, a second place to reach) and over the private HQ repo (its background runs
    would sit next to web text). The spec's store assumption is amended.
  - **Found while preparing it:** `main` here has a ruleset against deletion and force pushes only, so any
    token that can write contents could push to `main`. The plan keeps every token out of the agent step.
- **2026-12-04** — **Spec 005's plan** (`specs/005-writing/plan.md`, research.md R1 to R18; the agent's choices
  within the owner's answers above and below; the plan's *Settled at the plan* lists them):
  - **Briefs are YAML validated by JSON Schema**, one file per brief, as the story's and CV's text are; outside
    links come only from each brief's manifest of cited stored items (public metadata, FR-025), never from prose.
  - **The take carries `by: agent | owner`**; `validate-data` and the build refuse `agent` (FR-012), so a merged
    red PR still can't publish it. Approval is the merge; no approval hash.
  - **Copied text is checked where the text is**: the private repository refuses a draft with a 12-word run
    shared with a stored item outside a declared quote, and audits published briefs weekly; the Gate here counts
    quotes (30 words per source) and refuses long undeclared quoted spans.
  - **The runner calls the Claude Code CLI directly** (`--tools "Read,Write,Edit,Glob,Grep"`,
    `--disallowedTools "mcp__*"`, `--strict-mcp-config`, `--permission-mode dontAsk`, `--max-turns`) in a job with
    no GitHub permissions and only the OAuth token, and checks the session's init event on every run. Chosen
    over `anthropics/claude-code-action` (v1.0.294), which always gives the agent a GitHub token.
  - **A GitHub App opens the PRs** (site repository only, contents and pull requests), its token minted in the
    no-AI job alone. Chosen over a fine-grained PAT (acts as the owner, needs renewing).
  - **Fetching** with `feedsmith` 3.1.0, `@mozilla/readability` 0.6.0 on `jsdom` 31.0.1, `turndown` 7.2.5 and
    `robots-parser` 3.1.2, in TypeScript on Node 24; `rss-parser` (no release since 2023) and
    `@extractus/feed-extractor` (fetches for itself) were weighed. A page barred to Anthropic's agents in
    robots.txt is never read. The feed here uses `@astrojs/rss` 4.0.20.
  - **The allowlist is the owner's 30 ticked sources** (15 labs and tool makers, 15 writers); their terms are
    checked in a local session before the first fetch and recorded in the private allowlist.
  - **Slice 1 ships only what SC-001 needs by Sun 13 Dec**: the section, the intro, the brief, the feed and share
    images, the Gate's checks, and the private repository with one local fetch; the first brief is drafted by the
    same locked-down command, locally, for the first usage figure.
- **2026-12-04** — **Spec 005's plan, second question round** (after the plan was drafted, so the PR carries no
  open boxes):
  - **The PR's credential: a GitHub App** on the site repository only (recommended).
  - **robots.txt: read a page only if both the fetcher and Anthropic's crawlers are allowed** (recommended).
  - **The weekly draft's model: Opus**, not the recommended Sonnet (lighter on the Pro plan's limits). The first
    brief uses Opus too, so the eval baseline matches; usage is logged per run and reviewed with the owner after
    the first three Fridays.
  - **The owner's time for the first brief: Saturday 12 December** (recommended), about 45 minutes, leaving
    Sunday 13 for the merge, the deploy and a guided look (SC-001).
  - **The agent's calls, said in the PR:** the repository name `alexwebber/writing-sources`, the fetcher's user
    agent with the intro page's address and no personal details, each brief at its Friday's date, the take
    confirmed by `by: owner`, and fewer than three items a warning rather than a refusal.
- **2026-12-05** — **Spec 005's tasks** (`specs/005-writing/tasks.md`: 139 tasks, one PR per slice and
  repository: Phase 1 setup 5, Phase 2 foundational 25, Phase 3 the pages 28 (slice 1a, one PR), Phase 4 the
  private store 23, Phase 5 the content PR 14, Phase 6 the weekly brief 19, Phase 7 the longer view 13,
  Phase 8 posts 7, later follow-ups 5; tasks subagent about 260k tokens, analyze subagent about 194k).
  `/speckit-analyze` found 1 critical, 4 high, 14 medium and 10 low issues, all fixed in the spec, plan,
  research, data model, contracts, quickstart and tasks. The owner's answers in a question round
  (recommended option each time):
  - **Draft PRs stay public, and the constitution says so.** The weekly draft is an open PR in this public
    repository before he has read it, which Principle VI's "nothing may be committed that is not already
    intended to be public on the site" didn't plainly allow. The whole design (the Gate on the draft, his edits
    in the PR, the merge as approval) rests on that PR, and the draft holds only the agent's own summaries,
    public metadata and checked quotes, never fetched text. **Constitution v1.1.0** (MINOR, via
    `/speckit-constitution`): Principle VI gains a bullet that an open PR may carry draft text meant for the
    site, clearly marked as a draft; the merge is publication, and Principle VIII's approval comes first.
    MINOR rather than PATCH because it permits something the old wording arguably ruled out and sets
    conditions on it; not MAJOR, since nothing is removed or redefined. The first brief's PR no longer keeps
    the unedited draft as its first commit: `VOICE.md`'s lessons are read against the private eval case.
  - **Any permission denial discards the draft.** A denial means the agent tried something outside its lane,
    most likely steered by a stored item, so a draft written under that influence never reaches him: no PR
    that week, a lock-down issue naming the window's stored-item ids (no text), and a rerun by hand that can
    leave a source out (`--exclude`).
  - **The jobs with no AI commit data straight to writing-sources' `main`** (the fetch, the run record,
    hand-ins, the review's apply step, the eval-case capture), as the site's Refresh does, rather than a PR a
    day for him to merge. They share one concurrency group and rebase and retry a refused push; a daily main
    check there raises an issue for any other commit.
  - Fixed without a decision: the setup token moves to slice 1-store (due Thu 10 Dec), and the first brief's
    local run uses it with `HOME` and `USERPROFILE` pointed at an empty folder, after a rehearsal over a
    made-up item that must show `mcp: none`; the drafting window is capped at 14 days; `active` and `stale`
    sources are fetched and listed, and a proposal to drop is no longer a stored status; the short-week
    sentence goes in `out/pr-notes.md`, checked like prose; the watchdog runs daily at 08:10 (the fetch's age,
    Friday's draft, from slice 3 the monthly runs, with day guards in the scripts because a cron line with both
    a day of the month and a weekday fires on either); the audit runs daily over open PRs and weekly over
    published briefs; `checkBrief` lives in its own file with no package imports, so writing-sources can run it;
    the eval reruns a failing case once, and a weekly job with no AI rechecks its stored cases against the site's current rules (so a site-side rules change is caught without spending plan usage); the pipeline is proven on a public scratch copy
    (`SITE_REPO`); SC-003 is a pair of checkboxes in each draft PR; budgets of 700 characters for an item's
    *what happened* and *why it matters*; Actions minutes re-estimated at about 357 a month (18% of the free
    allowance). Task numbers from T060 on moved: the settled status question (old T070) went, and the setup
    token (T060), the rehearsal (T076), the store PR's merge issue (T081) and the main check (T107) arrived.
- **2026-12-05** — **Spec 005 slice 1a, Phases 1–2** (T001–T030, made-up text only; nothing a visitor sees
  changes: `validate-data` and the build's first hook gain Writing's checks, which do nothing while
  `data/writing/` doesn't exist). Choices later work builds on, none needing the owner:
  - **`@astrojs/rss` 4.0.20**, installed exact: the registry's current release on 5 Dec (published
    2026-12-01; 4.0.19 was 2026-06-30), MIT, from the `withastro/astro` monorepo and published by the Astro
    core team, not deprecated, dependencies `zod`, `fast-xml-parser` and `piccolore`. Unused until T037.
  - **Messages** are `formatIssue`'s `<file>  <entry>  field <field>: <rule>`. The entry is `item <id>` or
    `source <id>` (a manifest entry, or a followed source in `sources.yaml`), or nothing for a file's own
    fields; the rule is quickstart.md §2's wording after the field, with its requirement (`is the agent's
    (FR-012): rewrite or confirm it and set by: owner`, `cites s9, not in sources (FR-009)`, `quotes from s1
    total 31 words (limit 30; FR-011)`, `has a 13-word quoted span at line 1, column 11: declare it as a
    quote (FR-011: …)`, `links outside the site (FR-010): a web address at line 1, column 16`). An id is
    printed only when it has an id's form (lower-case letters, digits, hyphens); otherwise `at position N`,
    since it could be any text. Over-budget schema messages say the length (`has 701 characters: must be
    text of 1 to 700 characters (FR-009)`), counted in code points as ajv counts them.
  - **A word** is a whitespace-separated run, punctuation included (`countWords` in `domain/quotes.ts`, the
    one definition, for quotes and quoted spans alike).
  - **A quoted span** is the text between one double quote mark (`"`, `“` or `”`) and the next, within a
    paragraph; one left open runs to its paragraph's end, so an unclosed quote can't hide a long one. More
    than 12 words is refused.
  - **Outside links in prose** (`proseIssues`): any `<scheme>://` address or `mailto:`, a `www.` or `//host`
    address, `<` followed by a letter, `/`, `!` or `?` (a tag), and a Markdown link, image or reference
    definition whose target isn't a site path. A site path starts with one `/` not followed by `/` or `\`
    (browsers read `/\host` as another site), with no whitespace or backslash. An address inside a refused
    link or tag is that one finding. A bare domain name (`example.com`) isn't refused: prose never renders it
    as a link. The rules run over every prose field and also the one-line fields (a brief's title, summary
    and headlines; section.yaml's and strand.yaml's titles, descriptions and note), never the manifest.
  - **`parseProse`** returns paragraphs (split on blank lines, a paragraph's line breaks as spaces) of
    `text`, `em` and `link` nodes; a link is made only for a site path, anything else stays text.
    `proseHtml` renders them with every piece of text and every address escaped, for Prose.astro (T033) to
    use or copy.
  - **WritingStore refuses whatever validateWriting refuses** (it runs `writingRules` after loading), not
    only schema and layout errors as `CvStore` does, so `astro dev`, a preview or a page can't render an
    agent's take either; warnings don't stop it. The build hook (`checkWritingBuild`) prints warnings through
    Astro's logger and throws on errors.
  - **With `section.yaml`, `strand.yaml` and `sources.yaml` are always required**, briefs or not; any other
    file under `data/writing/` is refused (a brief's file must be `briefs/<id>.yaml`).
  - **Budgets live in the schemas** (unlike the CV's), each field's `x-error` naming its limit. Three the data
    model doesn't give were set generously: a followed source's name 120 characters, a cited title 300 and an
    author 200. Section and strand intros and `how_made` have no cap. Optional lists (quotes, corrections) need
    at least one entry when present; an item can't cite one source twice.
  - **check-links' outbound rule** covers `dist/writing/**`: any `href` with a scheme or `//` is outbound
    except the site's own `https://alexanderwebber.com` (the canonical link); `mailto:` counts. The allowed
    addresses come from WritingStore over the folder holding `dist/` (`dataRoot` to change it).
  - **The main check** has its own line for any commit by Refresh's bot that touches `data/writing/`
    (`writingRefreshCommits`), besides `directCommits`, which flags it too.
- **2026-12-05** — **Spec 005 slice 1a, Phase 3** (T031–T055, made-up text only; nothing a visitor sees
  changes: a deploy build has no `/writing/` until `data/writing/section.yaml` exists). Choices later work
  builds on, none needing the owner beyond T056's four boxes:
  - **Markup hooks**: each item is `<section class="writing-item" data-writing-item="<id>">` with its
    headline as `<h2 id="item-<id>">` (check-links names an outside link by it); *What happened* and *Why
    it matters* are `<h3 class="writing-part">`; a quote is `<figure class="writing-quote"><blockquote><p>`
    with `<figcaption>author, <cite>title</cite></figcaption>`; each source is a `<li>` in
    `ul.writing-sources`, its title the link's text, then `, author, <time>date</time>`. The week is
    `<p class="writing-dateline">` with two `<time>` elements joined by "to" (`weekParts` in
    `domain/weeks.ts`). The intro's brief list has `id="briefs"`, which *All briefs* opens.
  - **Addresses** live in `src/sections/writing/paths.ts` (`WritingPaths`: `base` and `og`); every
    component takes them, so previews render the same markup at `/writing-preview/<state>/`. Preview share
    images use one route, `/og/writing-preview-[image].png`, named as the real ones under the state's prefix
    (`-<state>.png`, `-<state>-agentic-perspectives.png`, `-<state>-brief-<date>.png`).
  - **Page titles** follow the site's pattern: `Writing · Alexander Webber`, `Agentic Perspectives ·
    Writing · Alexander Webber`, `<brief title> · Writing · Alexander Webber`, each part from the files.
  - **Navigation**: a two-link `<nav aria-label="Writing">` in Base's nav slot (the list and the intro,
    named by the files' titles), with no script, since the shared Nav carries one and Writing promises none.
  - **Share images**: Writing draws its own card (`og/card.ts`), not the shared `cardTree`, which adds the
    site name and has no room for headlines, and `src/shared` gains nothing. Accent bar, title in Inter
    700, and for a brief the week in Inter 400 and up to five headlines, each one line with an ellipsis,
    marked by a small accent square; a title is a block clamped at three lines, and an unbroken word
    breaks (the stress preview's 46-character word ran off the card until `wordBreak` was set). No site
    name, as the CV's card.
  - **Feed**: `@astrojs/rss` with channel *Writing*, the section's description, the list's address as the
    channel link, each brief's `pubDate` at midnight UTC on its id.
  - **UI labels** written here (not from the files): "What happened", "Why it matters", "Sources:", "My
    take", "What I'm trying", "Corrections", "Previous: <week>", "Next: <week>", "All briefs", "Latest
    brief: <date>", "How a brief is made", "Sources followed", "Labs and tool makers", "Writers", "Other
    sources", the kind "Brief", the nav's name "Writing" and the briefs' nav name "Briefs", and the feed
    link's title "Writing". The share image's alt text: the page's title; a brief's is "<title>: <week>,
    with the headlines of its <n> items."
  - **Previews**: `tests/fixtures/writing-preview/generate.ts` writes each state from hand-written made-up
    sentences picked by a fixed seed (deterministic; a test reruns it and compares), into
    `<state>/data/writing/`. `.gitattributes` gains `tests/fixtures/writing-preview/*/data/**/*.yaml text
    eol=lf`: the existing `tests/fixtures/*/data/**` rule doesn't reach a level deeper.
  - **fast-xml-parser 5.12.1**, installed exact as a dev dependency for the feed test (T043): the
    registry's latest on 5 Dec (published 2026-11-13; monthly releases since July), MIT, already in the
    tree at the same version through `@astrojs/rss`.
  - **Look, from the screenshots**: a source's link is inline, so the author and date run on after a long
    title (an `inline-block` link pushed them below it with the comma starting the line); the section's nav
    marks the current page as the shared Nav does (text colour, bold, a 2px accent underline).
  - **Lighthouse (mobile, T049)**, on the `SHELL_PREVIEW=1` build: the list, the intro, the `typical` brief and
    the `stress` brief each score performance 100 and accessibility 100, LCP 0.91 s, JS 0 KB, no third-party
    request; HTML and CSS 4.4, 4.8, 5.3 and 6.0 KB gzip (budget 60 KB).
  - **Drills (T047, T048)**: before `section.yaml`, no `/writing/`, no feed and no share image is built. The
    launch drill's scratch copy passes the Gate (validate-data, scan-images, check-boundaries, build,
    check-links, scan-privacy) in 21 s and builds 10 Writing pages, the feed with 8 items and 10 share images;
    a take `by: agent` and a web address in `matters` stop validate-data and the build with `dist/` unchanged;
    an outside link planted in the built page stops check-links, which names the item; a phone number in a
    brief is reported by scan-privacy at file, line and column with the text redacted.
  - **Graduation review (T053)**, run as an attack script over a scratch copy: the store refuses `by: agent`
    on every build path and names `take.by` without the text; a YAML alias planted in prose is reported as
    invalid YAML without the text; `//`, `/\`, `/ x` and `javascript:` in a prose link never become links,
    and `/../..//x/` or `/%2F%2Fx/` resolve on the site's own host; an unclosed curly quote over 12 words is
    refused; no Writing page has a script or asks another origin. Known limits, each covered elsewhere: three
    undeclared 12-word quoted spans in one field pass the public Gate (the private 12-word overlap check is
    the guard, contracts/gate.md); quote text isn't prose-checked but renders as text; a brief's weekday
    isn't checked; a followed source shows its name only, not its `checked` date. Fixed on the way: the
    stress card's unbroken word ran off the share image, and the preview generator could repeat a
    headline within a brief.
  - **Cost**: implement subagents about **344k tokens** (Phases 1–2: 150 tool calls, 27 min) and about
    **158k** (Phase 3: 146 tool calls, 16 min of its own time over three runs), about 500k for the slice
    (004's slices 1 and 2: inline, 477k). Phase 3 stalled once (no output for 10 minutes) and stopped once
    at the plan's 5-hour limit; resumed both times from its commits. The main conversation reran
    `pr-ready` with the private-term file (0 matches over 7,451 lines), looked at the screenshots and
    published them, and applied the skill gaps the runs found (`tests`, `owner-data-file`, `gate-check`,
    `page-tests`, `preview-state`, `pr-ready`).
- **2026-12-06** — **Spec Kit 1.4.7 → 1.4.8** (4 Dec) with `upgrade-speckit.ps1`, run under PowerShell 7.7.0
  (`pwsh`) for the first time: it ran cleanly. The project's only script change matches the notes
  (`markdown_sections.py` skips HTML comment blocks when replacing a section, github/spec-kit#5683); the
  rest is version stamps. The same run brings the house-process extension from 0.17.0 to 0.19.0
  (software-factory's slice 2 and its lesson harvest): three new commands (`match-solutions`, `commit-step`,
  `tips-sveltekit`), a `before_specify` hook offering the match step, and revised briefs, harvest and tips.
  Parsed, `extensions.yml` differs from 1.4.7's only by that hook: every other hook is the same, reordered.
- **2026-12-06** — **Astro 7.4.13 → 7.4.14, MapLibre GL 6.20.0 → 6.21.0, Satori 0.63.2 → 0.64.3** (the owner's
  rule: the framework and key libraries are adopted). Astro 7.4.14 (1 Dec) carries two security fixes: template
  expressions escape objects that stringify to text, and `image.domains`/`remotePatterns` entries without a
  protocol no longer allow data URIs (this site sets neither). MapLibre GL 6.21.0 (4 Dec) is features and bug
  fixes. Satori 0.64.0 (30 Nov) "matches Chrome on more sections"; 0.64.1–0.64.3 followed within a day and
  nothing since, so it was held to settle until now. **The comparison:** the site built on the old and new
  versions differs only in the MapLibre bundles (six files under `_astro/`); all ten share images under
  `og/` are byte-identical, and the CV and Writing cards' tests (`og.test.ts`) pass. `astro check` 0 errors,
  `npm audit --omit=dev` 0. TypeScript stays at 6.0.3 (7.1 is at 7.1.1-rc, 4 Dec).
- **2026-12-06** — **A race in the unit suite since slice 1a:** `writing/validate.test.ts` reruns
  `tests/fixtures/writing-preview/generate.ts`, which rewrites the fixture tree that `og.test.ts`'s Writing
  cards read from another worker. On the owner's laptop one full run of two failed there (ENOENT on a
  brief's YAML), and the gate tests in `scratch-site.test.ts` timed out at 5 s in both; every file passes
  run alone. Left to the Writing work: generate into a fresh folder and swap it in, or read the store once.
- **2026-12-06** — **#181 live** (merged 08:50 UTC): `/after-merge 181`: 11 checks, `main`'s Gate and deploy
  green, `/`, `/running/` and `/running/races/` 200, the running share card (`/og/running.png`) served. The
  race map has no live page yet: race pages are built only from published race results, and none is
  published, so MapLibre 6.21.0 is first seen with the first result. **`after-merge.ts` now refuses a
  `--live` path that doesn't start with `/`:** run from Git Bash, `--live=/running/races/` reached the
  script as `C:/Program Files/Git/running/races/` and the live check failed as ENOTFOUND, which read as DNS.
- **2026-12-06** — **#182 live** (merged 09:04 UTC): `/after-merge 182`, run from PowerShell: 10 checks, `main`'s Gate
  and deploy green, `/` and `/running/` 200. Nothing a visitor sees changed.
- **2026-12-07** — **Garmin's readings of 7 Dec** (`manual-metrics.yaml`, new dated entries; the earlier ones
  stay as the trend): race predictions 5k 19:03, 10k 39:57, half 1:28:01, marathon 3:10:29; training status
  productive, as on 6 Nov. The 10k prediction is now under its goal's 40 minutes; goals are still achieved
  only by a run, never by a prediction.
- **2026-12-08** — **#183 live** (merged 09:34 UTC): `/after-merge 183`, run from PowerShell: 11 checks, `main`'s Gate
  and deploy green, `/running/health/` and `/running/` 200. The health and goals pages show Garmin's readings of 7 Dec.
- **2026-12-08** — **unpdf 2.2.3 → 3.0.0** (7 Dec, MIT, unjs; 0 open issues on GitHub that day). Its one breaking
  change is that `unpdf/pdfjs` no longer exports PDF.js's viewer layers (`TextLayer`, `AnnotationLayer` and the
  like); the site imports only `extractText`, `getDocumentProxy` and `getMeta` from `unpdf`. Two behaviour changes
  checked against `src/sections/cv/pdf.ts`: passing the same `Uint8Array` twice now rejects (`readPdf` already hands
  PDF.js a copy and reuses one document proxy for the text and the metadata), and a PDF that fails to open no
  longer stays in memory (the unreadable-file case). Adopted now rather than after the CV's slice 7, so that slice
  builds on the current version. `tests/unit/cv-pdf.test.ts` passes (10 tests), `npm audit --omit=dev` 0.
- **2026-12-08** — **#180 live** (spec 005 slice 1a, merged 6 Dec 08:20 UTC): T056's four boxes all **kept as
  recommended**, ticked by the owner on the PR: (a) the brief page's order, (b) the list and the intro with the
  followed sources by kind, (c) the CV's colours and fonts with the section nav, (d) the share image without the
  site name. `/after-merge 180`: 11 checks green, `main`'s Gate and deploy green for the merge commit, `/` and
  `/running/` 200. Nothing a visitor sees changed: `/writing/` is built only once `section.yaml` arrives with the
  content PR (slice 1b).
- **2026-12-08** — **The unit suite's race fixed** (found 6 Dec): `generate.ts` takes `--out=<folder>`, and
  `validate.test.ts` checks that it reproduces the committed previews by generating into a temporary folder,
  so no test rewrites the tree `og.test.ts`, `feed.test.ts` and `page.test.ts` read. A changed fixture still
  fails the test (checked by planting a line). `scratch-site.test.ts` gives the site copy and the gate runs,
  which spawn `npm run` steps, 60 s instead of vitest's 5 s default. The full unit suite passed (1,956 tests,
  38 s), then the nine affected files four times running.
- **2026-12-08** — **Writing's words approved early** (T086, T089's words; owner decision 4 had them on Sat 12 Dec
  with his brief edits): asked whether to do them now, the owner picked now (recommended), to leave Saturday for
  the brief and his take. Two in-chat rounds with previews, every pick the recommended option: the note on every
  brief (first person, 130 characters); `/writing/`'s title, description and intro, which links the strand and
  says his own posts will join it; the strand's title, description and intro; *How a brief is made* in three
  paragraphs (collect, draft, approve), naming the fetcher (owner decision 6), with no source count so the terms
  check can't make it wrong; the home page's Writing line and a description that no longer says the blog is
  coming; and the UI labels as built in slice 1a. Committed exactly on `005-writing-slice1b` (the content PR's
  branch); the site's validator passed them. Nothing was reworded, so `VOICE.md` gains no lesson from them yet:
  T090 looks at the brief's edits.
- **2026-12-09** — **#185 live** (merged 10:16 UTC): `/after-merge 185`: 11 checks, `main`'s Gate and deploy green,
  `/` and `/running/` 200. unpdf 3.0.0 is in production; the CV PDF reads as before (`dist/` was identical).
- **2026-12-09** — **Spec Kit 1.4.8 → 1.4.9** (8 Dec) with `upgrade-speckit.ps1` under PowerShell 7.7.0, in a worktree.
  Its script changes match the notes: `markdown_sections.py` finds headings and front matter after a UTF-8 BOM
  (github/spec-kit#5693), and the git extension 1.0.11 drops trailing YAML comments from `git-config.yml` values
  (github/spec-kit#5733). The site's `git-config.yml` has no trailing comments, so its auto-commit settings read
  the same. The same run brings house-process from 0.19.0 to 0.20.0 (software-factory's spike lessons): revised
  `implement-brief` and `graduation-review`, new tips (Cloudflare, GitHub Actions, shell, SvelteKit, secrets and
  others), and `stop-dev-server.ps1`, which stops a `wrangler dev` or Vite server by its port. The rest is version
  stamps.
- **2026-12-09** — **`readPdf` copies the caller's bytes with `new Uint8Array(bytes)`, not `bytes.slice()`.** On a
  Node `Buffer` (what `readFileSync` gives) `slice()` is a view, and PDF.js takes over the memory it is
  handed: the career export's plain CV (137 KB) came out of `import-cv` as 0 bytes, with its size and approval
  hash taken from the emptied buffer, and `validate-data` then refused it as unreadable. A file under 4 KB
  shares Node's pool, which PDF.js can't take over, so the 1.5 KB fixtures never showed it; the new test uses a
  PDF over 8 KB and fails without the fix. unpdf 3.0 (#185, merged first) assumed the same copy; the tests pass on 3.0.
- **2026-12-09** — **#187 live, the CV's real text** (merged 10:43 UTC, after #186): `/after-merge 187`: 11 checks,
  `main`'s Gate and deploy green, `/cv/` 200 with its text. Its two boxes were unticked at the merge; the owner
  answered both on 10 Dec: the text may go public (it stays in git history), and career #18 went in as a merge
  commit, so the approvals' source commit (`88d58f2`, all 89 items) is on the career record's `main`. T116's live
  checks all passed: every block and all 81 timeline items on the page; `noindex` on the page, `X-Robots-Tag:
  noindex` on the PDF and the share image; `/cv/` in no sitemap and linked from none of the 236 pages; no request
  to another host; the email never joined in the HTML; no sideways scroll at 320 px, light and dark.
- **2026-12-10** — **T117, the live review on a phone and a desktop** (owner, in a question round): the phone
  drill reads well, no changes; SC-007 passes (a change's why in two taps or fewer on both forms). The desktop
  had two faults, fixed in the next PR:
  - **Every bar is named** (owner's pick of three, recommended). "Labels where they fit" (his slice-3 Q3, judged
    on made-up text) named only 12 of the real CV's 60 marks; the rest showed on hover, which read as
    inconsistent. A fallback placing the name before the bar reached 17 of 60. Now each mark is packed with its
    label (`packNamed`): after it, before it when it runs to the axis's end, under it when neither side fits (two
    marks), so lanes grow rows and the picture goes from about 836 to 1,276 SVG units tall. A role's zoom keeps
    those rows and places labels where they fit, with tooltips for the rest. Rejected: names on hover only (one
    rule, but nothing readable without hovering); the fallback alone (still mixed).
  - **A card opens in a dialog over the picture** (owner's pick of three, recommended). Beneath the picture, a
    click jumped the page about 620 px to the card, out of sight of the bar, and the card's "Zoom to these
    years" and "Follow this thread" then changed a picture that was off-screen. Now a modal `<dialog>` holds the
    trail and the levels while a card is open on the landscape form; the page doesn't scroll; previous and next
    swap the card in place; close, Escape, the trail and the back button close it with focus on the mark; Zoom
    and Follow close it first, so the change happens in view; a value story's link closes it before the jump; it
    closes for printing, so every level still prints in order. A thread's own address still opens the card
    inside the thread. Rejected: a panel from the right (it covers the recent years, where Agentic sits);
    scrolling smoothly to the card beneath (the picture still out of view while reading).
- **2026-12-10** — **#189 live** (the desktop CV's T117 fixes): `/after-merge 189`: no boxes, 11 checks, `main`'s Gate
  and deploy green, `/cv/` 200 with its text. On the live page every one of the 60 bars is named (none
  only on hover). The dialog walk passed: open, next, Escape, close, back, zoom, follow and the value story's
  link, with the page never scrolling and no console errors.
- **2026-12-12** — **The desktop CV passes** (owner, in the career session's review of the live page): "Yes, as
  well" as the phone, so T117 is closed with nothing left for the desktop. Its next look is the visual CV's polish.
- **2026-12-12** — **The lesson harvest** (`/speckit-house-process-harvest-lessons`, owner's picks in two question
  rounds): 38 *Upstream candidates* since 25 Nov. All 35 proposed went to
  [software-factory#31](https://github.com/alexwebber/software-factory/pull/31) (house-process 0.23.0): testing,
  UI and privacy tips, subagent briefs, question rounds, shell/Windows/git, Astro/satori/Cloudflare, background
  agents and research, and a new `tips-json-schema` topic. Three needed nothing upstream: the `webServer` and
  stray `astro preview` lessons were already there, and the missing update-agent-context script belonged to an
  older Spec Kit. The project half of the `astro preview` lesson (`lighthouse-budget.mjs` hiding the real error)
  went to `BACKLOG.md`. No briefs, so no records; one canary, so no pattern; the auto-loaded files were 39.6 KB
  and lose about 11 KB of candidates here. The skill candidate *Owner document drafted from a private SSOT*
  lost its `next`: the LinkedIn profile turned out to be text to paste, not a document.
- **2026-12-13** — **Spec 006, the home page** (owner, question rounds on 12 Dec): professional first, the CV
  the main link. Chosen from four private mock-ups: **A, a calling card, with D's live Running panel** (days to
  Brighton, money raised, the latest run). The CV's headline and approved pitch are reused unchanged, in the
  CV's look; the photo comes once he approves it. It goes live with `/cv` public (T118) and takes in T118's
  home-page link and top-level "CV" item.
- **2026-12-13** — **#193 live** (a value star's hidden name says "(the story is below)", not "(adds value)"):
  `main`'s Gate and deploy green; on the live `/cv/` the five stars' names read the new words. No boxes.
- **2026-12-13** — **The visual CV and the 13 Dec text go to the unlisted page now** (T119, owner's pick in the
  career session): the one-page timeline joins the downloads as "The CV as a timeline (one page)", with the two
  items re-approved on 13 Dec, so he can check them live before going public. Go-live day (T118) is then only
  the LinkedIn address in both PDFs' headers and `listed: true`, through one more export. Rejected: holding all
  of it for go-live day, which would have made that day the visual download's first import.
- **2026-12-13** — **Spec 006's six assumptions confirmed** (owner, #192 merged with every box ticked as
  recommended): the CV's `listed` setting is the one go-live switch (until then deploys keep the stub at `/` and
  the new page shows only in a test preview); the CV, Running and Writing navigation is on the home page only;
  Writing's door stays hidden until Writing has a published brief; at 320 px the header's "CV" item meets "one
  tap from the first screen" (the plan's mock-ups check whether **Read my CV** fits too); the countdown is
  counted at build time with no script; the photo comes in its own approved change, with no placeholder.
- **2026-12-13** — **Spec 006's plan, the owner's picks** (two in-chat question rounds on research.md, every
  pick the recommended one): **Read my CV** and LinkedIn straight under the headline, the pitch after them
  (R11: on every phone's first screen with 230 px or more to spare); the same header on every page, the name
  shown twice on the home page (R12); the private terms reach CI as an Actions secret `PRIVATE_TERMS`, set by
  the agent from the local file (R8); before go-live he reviews PR screenshots and a local preview server
  opened on his phone over home Wi-Fi (R2); the Writing door reuses Writing's own approved description (R5);
  Donate shows only while the campaign is open, as on Running; the panel has one "Last updated" line (the
  runs' refresh), with the stale notice if either source is stale; SC-007 follows FR-023 (no script beyond
  the shared layout's). The spec is amended to match in the plan's PR.
- **2026-12-14** — **#194 live** (spec 006's plan): its checks green, no boxes; `main`'s Gate and deploy green
  ([run](https://github.com/alexwebber/alexanderwebber.com/actions/runs/49155823650)); `/` and `/running/`
  answer 200. A plan changes nothing a visitor sees.
- **2026-12-14** — **Spec 006's tasks: the go-live switch injects `/` instead of branching inside
  `src/pages/index.astro`** (technical, research.md R2 amended to its option B). A page ships the styles of every
  component it imports, rendered or not (the astro tips), so the plan's branching page would have changed the
  stub's CSS while the CV is unlisted. The stub and its card move unchanged to `src/home/routes/`, and the home
  integration injects one pair by `listed`, as Running injects its routes. Nothing depended on the file name:
  Lighthouse's "site home" type names the path, and the test setup watches all of `src/`.
- **2026-12-14** — **Spec 006's slices** (technical): the home text's schema, loader and approval and the
  build's refusals join slice 1, so slice 1 is "files and checks" (nothing visible, as spec 004's slice 1) and
  slice 2 is the page and its previews; then the words (slice 3) and go-live with T118 (slice 4). Running's
  home door takes a `store` prop, since its loaders take one and the previews pass made-up data.
- **2026-12-14** — **Spec 006's analysis** (`/speckit-analyze`, no critical finding): every requirement and
  success criterion has a task, and every field of data-model.md's home text is cited. Fixed in the tasks PR: a
  task order (the text's validation runs the phrase guard, so the guard comes first), the private-terms check
  extended to the share image's text, spec 005's branch told where the stub moved if it has no PR yet, and the
  spec's approval record matched to data-model.md (one date and hash for the set). Checked and kept: the panel's
  one "Last updated" date (owner, 13 Dec) meets Principle V's "show when its data was last updated", because the
  fundraising figures are fetched in the same Refresh run as the runs and the stale notice covers both.
- **2026-12-14** — **#197 live** (spec 006's tasks): its checks green, no boxes; `main`'s Gate and deploy green
  ([run](https://github.com/alexwebber/alexanderwebber.com/actions/runs/49259490896)); `/` and `/running/`
  answer 200. Tasks change nothing a visitor sees.
- **2026-12-14** — **Spec 006 slice 1, files and checks: technical choices made while building it.**
  - **The CV reaches the home integration through a home entry of its own**, `src/sections/cv/home/settings.ts`
    (the listed switch, through `cvSettings()`, and the share image's words, the name and headline). T020 named
    `cvSettings()` in `src/sections/cv/unlisted.ts`, which T001's boundary rule refuses from `src/home/`.
  - **Links are the build's to refuse, not validate-data's** (T017 lists the text's rules, the phrases and the
    terms): which pages a build publishes is the build's to say. The build publishes, for the lists' links, `/`
    and Running's pages always, `/cv/` while listed and `/writing/` while Writing is live (false until T039 wires
    `writingHome()`); anything else is refused, and `check-links` then proves each link resolves.
  - **The display font variable is `--font-display`**, in the professional theme, replacing the CV's
    `--cv-display` and Writing's `--writing-display`; the font variables keep the CV's names. Writing's
    stylesheet now declares no tokens of its own.
  - **`FundraisingUpdated` keeps its own notice**: its sentence differs (figures read from JustGiving), so only
    `LastUpdated` uses `StaleNotice`.
  - **scan-privacy's private-term rule reads the built home page only** (contracts/guards.md), and a deploy scan
    with no list fails, as the build does: from this PR's merge, `main`'s deploys need the `PRIVATE_TERMS`
    secret. The home page's findings, like the CV's and Writing's, are redacted.
  - **Hashes in YAML examples are quoted**: the contract's all-zero example parsed as the number 0 under YAML 1.2
    and failed the schema; the example and fixtures now quote it.
- **2026-12-14** — **Spec 006 slice 1: what a reader sees is unchanged (T008, T009).** Deploy build against
  `main`: Running's 238 pages byte-identical (`StaleNotice` puts LastUpdated's scoped-style attribute back on each
  element it took over); `/cv/` differs by its body's second class and its stylesheet's name, the same file with
  the professional tokens moved to its top. Preview builds (`SHELL_PREVIEW=1`, the CV and Writing built together):
  the professional theme becomes a small shared stylesheet, which Vite inlines (under its 4 KB limit), and
  Writing's lighter stylesheet is now inlined too, so Writing's pages lose one render-blocking file. Every element
  of html and body on all 23 CV and Writing preview pages, light and dark, has the same computed style on both
  builds (36,126 elements, 0 differences, with web fonts blocked on both sides so their timing can't move the
  layout; the `@font-face` rules and preloads are identical).
- **2026-12-14** — **The `PRIVATE_TERMS` Actions secret is set** (spec 006 T013; the owner's yes of 13 Dec, given
  again at the session's permission prompt): from `C:\temp\private-terms.txt` (no BOM, 39 terms), confirmed by
  `gh secret list` (name and date only, 2026-12-14 11:54 UTC). **The rule:** whenever the agent adds a term to the
  file, it sets the secret again the same way in that session, so CI's list never falls behind the laptop's.
- **2026-12-14** — **#198 (spec 006 slice 1) merged and live-checked**: its one box ticked, its 11 checks and
  `main`'s Gate and deploy green ([run](https://github.com/alexwebber/alexanderwebber.com/actions/runs/49289850791)),
  `/`, `/running/` and `/cv/` answer 200. The merge opened three Dependabot alerts on `css-what` (#11–#13,
  medium), reached only through `astro > svgo 4.1.0 > css-what 7`: build time only, over the site's own SVGs, and
  no fix path (svgo 4.1.0, the latest on 14 Dec, pins `css-what ^7`; astro 7.5.1 still takes that svgo).
  Dismissed as tolerable risk with that reason; revisit when svgo takes css-what 8.
- **2026-12-14** — **Spec 006 slice 2, the page in previews (T024–T045): choices made while building it.**
  - **Built by a `/speckit-implement` subagent**, after the main conversation had started it inline (T024, T032,
    T033, T036, T041 and a hero draft), against this file's rule that `/speckit-*` commands run as real
    subagents; the owner caught it, and the subagent reviewed and kept or rebuilt that work.
  - **The previews reuse the CV preview's trees** (`typical`, `minimal` for `no-linkedin`, `stress` for `long`) and
    Writing's `first` preview, rather than copies; Running's trees and the home text are per state, each state
    from its own seed.
  - **`writingHome().live` is false when Writing's store refuses** (a take still the agent's among them): Writing's
    own build hook stops the build with the reason, so the home page never shows a door to it.
  - **Running's door after the race:** Hero's "Finished in 3:18:42" once a result is recorded, unless the
    campaign's figures already give that time (found in the screenshots: the time showed twice). Alone on a
    desktop (Writing not live, the go-live case) its parts keep a 32rem width.
  - **The hero is layout B with the photo beside the name** on a phone (72 px) and 160 px from 48rem; a photo
    stacked above the name (R11's layout E) missed 360 x 640's first screen.
  - **`.gitattributes`**: slice 1's `data/home/** text eol=lf` also marked the headshot JPEG as text; the rules
    now name yaml and json, and `*.jpg` is binary.
  - **Spec 005's `005-writing-slice1b`** edits `src/pages/index.astro`, which this slice moved to
    `src/home/routes/stub.astro`: a note under 005's T088 says where its line goes now and to read `WRITING_LINE`.
  - **Checks:** a deploy build's `dist/` is byte-identical to `main`'s (286 files); Lighthouse (mobile) on
    `typical` and `long`: performance 100, accessibility 100, LCP 0.91 s, 7.1–7.7 KB gzip in all.
- **2026-12-16** — **#199 (spec 006 slice 2) merged and live-checked**: merged 13:48 UTC, its one box ticked
  (keep the site name in the header on the home page, as recommended), the PR's 11 checks green, `main`'s Gate
  green with its deploy ([run](https://github.com/alexwebber/alexanderwebber.com/actions/runs/49811741891)); live
  `/`, `/running/` and `/cv/` answer 200, and `/` still shows the stub's title.
- **2026-12-16** — **Spec 006 slice 3: the home page's words approved (T047, T048).** Three in-chat question
  rounds; the owner took the recommended option for every question and made no edits. Apostrophes are the
  curly ’, matching the CV's text beside them on the page. `VOICE.md` gains the source and one *Page wording*
  line (his approved CV words reused where they fit; the description in the first person).
- **2026-12-16** — **Spec 006 slice 3 (T049, T050): choices made while building it.**
  - **The approved text went into `data/home/page.yaml` by script** from a scratch copy of the approved words,
    then the file was parsed back and compared with that copy field by field (equal), before and after
    `approve-story --home --date=2026-12-16`. The file opens with a three-line comment saying what it is and
    how it is re-approved; comments aren't in the hash.
  - **`real` isn't one of `PREVIEW_STATES`.** Those are made-up fixtures from `generate.ts`, and every test over
    them pins its expectations to them. `realHome()` in `store.ts` reads the repository's own CV hero (with
    `listed` forced on), `data/home/page.yaml` and Writing's state; the page passes Running's real store and
    the build day, as `src/home/routes/index.astro` does at `/`. The same route files serve it
    (`[state].astro`, `og.ts`), and its photo glob already covers `data/home/*.jpg` for T056.
  - **Tests over the real page take their expectations from the data** (`page-tests`): every approved word on
    the page and in the served HTML exactly as approved, the lists for the build day, no sideways scroll from
    320 to 1920 px in light and dark, no request leaving the site, and the a11y sweeps the made-up states get.
  - **Checks** (`pr-ready --suites`): private terms 0 matches; `npm test` passed; Playwright on a
    `SHELL_PREVIEW=1` build, desktop 823 passed and phone 880 passed, none failed; the gate's commands passed;
    a deploy build's `dist/` byte-identical to the base's (288 files), so `/` still serves the stub.
    `astro check` first found `REAL_STATE` widening to `string` in the a11y spec's state list; fixed with
    `as const`, then 0 errors. The real share card (`/og/home-preview-real.png`) was opened and looked at.
  - **What the real page shows today**: no LinkedIn button, because the CV has no LinkedIn address until
    go-live's export (T053) brings it.
  - **Cost**: the implement subagent about **215k tokens** (98 tool calls, 20 min, the full suites included),
    against slice 1's 344k; the words' three question rounds were the main session's.
- **2026-12-16** — **Spec 006 T052: the owner's phone review passed.** On his phone over home Wi-Fi, at
  `/home-preview/real/` (a `SHELL_PREVIEW=1` build served with `astro preview --host`), he reached the CV,
  Running and Donate each in one tap and found the page inviting, appealing and professional: "Yes to both,
  merge-ready". No changes; #200 is ready to merge.
- **2026-12-16** — **Drills pin a made-up private-terms list.** #200's Playwright job
  ([run 49820142185](https://github.com/alexwebber/alexanderwebber.com/actions/runs/49820142185)) failed three
  drills (`cv-launch.spec.ts:194`, `story-launch.spec.ts:138`, `story-none.spec.ts:60`), each on one extra
  validate-data warning: `data/home/page.yaml: private terms: no list (...): not checked`. Once the real
  `data/home/page.yaml` arrived, validate-data over a copy of the real data read the private-terms list from the
  environment, and the drills assert their exact warnings. They passed on the laptop only because
  `C:\temp\private-terms.txt` exists there; CI's Playwright job has no list, by design (the secret goes only to
  the gate action's build and scan-privacy steps). `story-launch.spec.ts:314` would have failed the same way
  (the serial run stopped first). **Fix**: `tests/helpers/drill-terms.ts`'s `pinDrillTerms(test)` sets a
  made-up one-term list (in no tracked file but the helper and its test) through `PRIVATE_TERMS`, points
  `PRIVATE_TERMS_FILE` at a file that doesn't exist, and puts the environment back after the file's tests. Every
  drill over a copy of the real `data/` calls it (the eight scratch-copy specs and `tests/unit/scratch-site.test.ts`),
  so they run the same on the laptop and in CI and never read the real list; `home-guards.spec.ts` keeps its own
  environments, which test the no-list cases on purpose. Not chosen: giving the Playwright job the secret (the
  list would reach more steps than need it) or filtering the warning out of the expectations (it would hide a
  real change). No assertion weakened and nothing in `src/` changed: the Gate's real check of the real page
  against the real list (build and scan-privacy, `PRIVATE_TERMS_REQUIRED` on a deploy build) and pr-ready's are
  as they were. The `gate-drill` skill's helper table names `pinDrillTerms`.
- **2026-12-16** — **#200 and #201 merged** (spec 006 slice 3, the words; the drills' made-up terms list).
  `/after-merge 200` and `/after-merge 201`: no boxes; #201's 10 checks green; #200's one red check was its
  Playwright job, the failure #201 fixed (entry above). `main`'s Gate green with the deploy for both
  ([run 49831845086](https://github.com/alexwebber/alexanderwebber.com/actions/runs/49831845086),
  [run 49838836415](https://github.com/alexwebber/alexanderwebber.com/actions/runs/49838836415)); `/`, `/running/`
  and `/cv/` answer 200, `/` still the stub. The `006-home-slice2-screens` and `006-home-slice3-screens` branches
  stay (the 2026-11-05 rule: screenshot branches outlive their PRs).
- **2026-12-16** — **Spec 006 T056: the home page's photo, approved.** `scripts/add-home-photo.ts` on
  `scripts/lib/photo.ts`, which gains an optional square crop (`--crop=<left>,<top>,<size>`, in the upright
  image's pixels, applied before the 2,400 px cap and the strip; `.rotate().extract()` in sharp 0.35.5 crops the
  upright image, and the crop is checked against `metadata().autoOrient`); `scan-images`' owner-photo rules cover
  `data/home/`. Built by a `/speckit-implement` subagent (about 187k tokens, 75 tool calls, 11 min); the original
  stays outside the repository, and the committed `data/home/headshot.jpg` (1160 x 1160) carries no metadata.
  **The owner's picks (16 Dec, in-chat question rounds, each the recommended option):** the alt text "Alexander
  Webber, smiling, in a navy jumper" (over the name alone, read twice in a row with the `<h1>`, and a fuller
  description); **B, the circle with the tighter crop** (`--crop=330,420,1160`), over A, the career brief's
  head-and-upper-chest crop as first drawn (`260,340,1300`, more wall above the head), and C, A in a rounded
  square: at 72 px on a phone the tighter crop's face fills more of the circle. Shown as screenshots of
  `/home-preview/real/` (phone and desktop) over a temporary local approval, since the real preview refuses
  unapproved text; then his explicit yes to the whole text with the photo, and `approve-story --home`. The hero's
  CSS is unchanged (it was already a circle). Nothing a visitor sees changes until go-live (slice 4).
- **2026-12-16** — **#202 merged and live-checked** (spec 006 T056, the home page's photo): merged 19:54 UTC.
  `/after-merge 202`: no boxes, its 11 checks green, `main`'s Gate green with the deploy
  ([run 49890249608](https://github.com/alexwebber/alexanderwebber.com/actions/runs/49890249608)); `/`,
  `/running/` and `/cv/` answer 200, and `/` is still the stub.
- **2026-12-14** — **#195 live** (spec 004 T119: the visual CV as the second download and two re-approved items,
  merged 13 Dec; recorded on 17 Dec): every check green, `main`'s Gate and deploy green, and checked live on
  14 Dec.
- **2026-12-16** — **Go-live is Thu 17 Dec, all of it that day** (owner, in an in-chat question round): the new
  home page, `/cv/` listed and his LinkedIn profile together (his 12 Dec rule). He picked the earliest option over
  the recommended Sat 19 Dec, and chose to do the whole of it on the day rather than prepare the PR beforehand:
  "I have nothing else scheduled to do tomorrow apart from some weights and a run".
- **2026-12-17** — **Go-live's import (spec 006 T053, spec 004 T118 by T119's steps).** The career record's
  export of 17 Dec sets `listed: true` and adds a LinkedIn link at the end of both PDFs' header line.
  - **The sharing check (T109)** covered the 2 changed items, the two downloads: in each PDF's text one line
    changed, by the link's word alone, which points to his own profile; every other line is the same. The other
    151 items keep their hashes, approval dates and text; the files differ only in `listed`, each item's source
    commit and the two downloads' dates. Rules confirmed on 2026-12-08, the export's own date.
  - **`import-cv --dry-run`, then for real** (`--rules-checked=2026-12-08`; already LF, so nothing to normalise):
    page 1, blocks 6, themes 5, threads 13, roles 8, changes 52, next items 3, downloads 2. `compare-cv`: no
    differences. `VOICE.md` unchanged: a link added isn't a wording edit.
  - **The switch over the real data**: on the deploy build `/` is the new page (header "CV" and **Read my CV**
    to `/cv/`, the only page linking it), `/og/site.png` is the card drawn from the CV's hero, `/cv/` has no
    `noindex` and is in the sitemap, and no `_headers` is written. T030's both-ways test passes in the suite.
  - **No LinkedIn button yet.** The export carries the address only inside the PDFs, not as `page.linkedin`,
    so the home page's LinkedIn button and the CV's contact link stay hidden until an export carries it.
    **The owner's pick (17 Dec, in-chat question round, as recommended): go live now**, and add the button
    afterwards: the career record adds the field and re-exports in the session that sets up his LinkedIn profile,
    then a small T119 import PR, run in the main session without a subagent, so the button arrives once the
    profile it links to is updated. Not chosen: holding go-live for a career PR and a re-import first.
  - **`dist/` against `main`** (286 files): 38 identical. Changed as intended: `index.html` (the new page),
    `og/site.png`, `cv/index.html` (no `noindex`, the downloads' sizes and dates), both PDFs and
    `sitemap-0.xml` (`/cv/`); added the headshot's six image files; removed `_headers` (it held only the
    unlisted rules). Moved without effect: the other 242 pages (Running, its runs and story, 404) have the
    same markup and the same CSS rules, reordered between their inline style blocks, and `cv.<hash>.css` and a
    new `index.<hash>.css` split the same rules, because the home page now shares Running's door components.
    Computed styles of every element on ten such pages at 360 and 1280 px, light and dark, fonts blocked, are
    the same in both builds.
  - **Checks**: the gate on the deploy build passed; private terms 0 matches; `npm test` 2,256 passed;
    Playwright desktop 823 passed, phone 878 passed (the two health axe tests that timed out in the full run on
    a busy laptop passed alone); axe on the real `/` and `/cv/` clean in light, dark and light forced colours, with
    no sideways scroll at 320 px and no request leaving the site. In dark forced colours axe-core 4.14.1 reports
    **Read my CV** at 1.33:1, reading the authored colour; the button is drawn yellow on black. Lighthouse
    (mobile): `/` 100 and 100, LCP 0.91 s, 7.1 KB; `/cv/` 100 and 100, LCP 1.21 s, 52.2 KB.
  - **Cost**: the implement subagent about **245k tokens** (128 tool calls, 41 min), more than slice 3's 215k for
    a mostly data change: most of it went on the full local suites (`pr-ready --suites`, both Playwright
    projects, axe, Lighthouse, screenshots) and on explaining the `dist/` differences, which CI's own checks
    would largely have covered. The owner raised the cost (17 Dec); a lighter lane for data-only and switch PRs
    is for HQ's throughput review.
- **2026-12-17** — **Go-live is live: #203 merged and checked (spec 006 T054, T055; spec 004 T118 done).**
  Merged 08:48 UTC. `/after-merge 203 --live=/=Engineering leader --live=/cv/ --live=/running/`: no boxes, its 10
  checks green, `main`'s Gate with the deploy green
  ([run 50013838216](https://github.com/alexwebber/alexanderwebber.com/actions/runs/50013838216)); `/` answers 200
  with the hero, `/cv/` and `/running/` 200. **T054's live checks:** `/` links **Read my CV** to `/cv/`; `/cv/` has
  no `noindex` and is in `sitemap-0.xml`; both PDFs answer 200 with no `X-Robots-Tag`, and `/_headers` is 404;
  `/og/site.png` is the new card (his name and headline), looked at. **T055, his review on the live site (phone
  and desktop, in-chat question round):** passed. Phone: "I mean it looks good, the annoying usability concern is
  that the CV and Running header links on the home page disappear once you click through to the CV and the
  Running site, not sure what the best way to solve this is nicely, as the Running site obviously has it's own
  header links and 2 levels of header links would be unsightly as well." Desktop: "Looks good,but same concern as
  highlighted on Phone." That is the site-wide navigation spec 006 left out of scope (spec.md, *Assumptions*).
  **His pick for it (same round, from three):** mock up **A, one header and page tabs**: the same header on every
  page (the name, CV, Running, the current one marked), and on Running pages its seven links as a tab row inside
  the page under its title, so it reads as one header and page tabs rather than two headers. Not chosen: B, a
  section switcher in the site name ("Alexander Webber / Running", the other sections a tap further), and C, a
  Menu button holding every link (everything hidden, worse for a recruiter skimming on a desktop). The CV's
  LinkedIn link and the home page's LinkedIn button follow with the career record's next export (entry above).
- **2026-12-17** — **#204 merged and checked.** The go-live's records (T054, T055, T118). `/after-merge 204
  --live=/ --live=/cv/ --live=/running/`: no boxes, its 10 checks green, `main`'s Gate with the deploy green
  ([run 50016901829](https://github.com/alexwebber/alexanderwebber.com/actions/runs/50016901829)); `/`, `/cv/`
  and `/running/` 200.
- **2026-12-17** — **The LinkedIn address imported (spec 004 T119, for spec 006's button), and `import-cv`'s
  changes report built first.** `process/skill-candidates.yaml` asked for a report of what a CV export changes,
  by shape only, before the next T119 export (done by hand twice, for T109's sharing check). Built into
  `import-cv` rather than a separate `compare-cv --changes`, since the import already holds both sides: each
  item added, removed, re-approved or changed (field names only), and for a PDF whose bytes differ, its text
  lines changed, or its metadata fields when the text is the same. Built in the main session, as is the import
  (the owner's pick on cost, 17 Dec): a process change, not a spec task. **The export** (career #23's branch,
  `b7a68e4`, on its `main` since career #23 merged at 09:23): against `data/cv/`, `page: linkedin added` and both PDFs
  re-rendered with the same text (`CreationDate`, `ModDate` only), which career #23's description, comparing
  exports by JSON, didn't show. The YAML diff is that line, the page's approval (17 Dec) and each item's
  `source`. **T109's check:** the one new field is the profile address, a contact link the sharing rules
  (confirmed 8 Dec) already allow. **Checks (T110 to T113):** `compare-cv` no differences; `/pr-ready`: no
  private terms, the touched files' tests passed (3 files), and `dist/` against `main` changes only `/`, `/cv/`
  and the two PDFs; `/` has the **LinkedIn** button and `/cv/`'s contact block **LinkedIn profile**, both to
  `https://www.linkedin.com/in/a-webber`. The suites and the gate are left to the PR's checks.
- **2026-12-17** — **#205 merged and checked.** Merged 09:59 UTC. `/after-merge 205 --live=/=LinkedIn
  --live=/cv/=LinkedIn profile`: no boxes, its 10 checks green, `main`'s Gate with the deploy green
  ([run 50026358274](https://github.com/alexwebber/alexanderwebber.com/actions/runs/50026358274)); `/` and
  `/cv/` 200 with the text. Checked in the live HTML: `/`'s **LinkedIn** button and `/cv/`'s **LinkedIn
  profile** link both go to `https://www.linkedin.com/in/a-webber`.
- **2026-12-17** — **The site-wide navigation: option A mocked up on the real pages, then specified (spec
  007).** The mock-up was a throwaway edit to `Base.astro`, `Nav.astro`, `SectionLayout.astro` and the home
  page, built and shot with `screenshots.ts` (`/`, `/cv/`, `/running/`, Goals, Races, Fundraising, phone and
  desktop, and `/running/` and `/cv/` at 320 px; the side branch `007-site-nav-mockup-screens`), then reverted.
  The one header held the name on the left and CV and Running on the right, the current section underlined;
  Running's seven links became a tab row under each page's title. At 320 px the two links first wrapped under
  the name in Running's wider font (not in the CV's); a tighter gap below 22.5rem kept one line, and Donate
  stayed on a 320 x 780 and a 360 x 780 first screen. **The owner's answers (in-chat question round, each the
  recommended option):** yes, spec it as shown; the tab row under the page title, not above it (above reads as
  a second menu); and when Writing adds a third link, the menu drops to its own line only on phones too narrow
  for one line, with Donate's first screen still checked. Not chosen: a shorter name on phones, or leaving it
  to spec 005. `/speckit-specify` ran as a subagent (about 118k tokens, 3 min): `specs/007-site-navigation/`,
  checklist 16 of 16, no clarifications open. It supersedes spec 006's FR-005 and its out-of-scope note.
- **2026-12-17** — **#206 merged and checked.** Merged 11:01 UTC. `/after-merge 206`: no boxes, its 10 checks
  green, `main`'s Gate with the deploy green
  ([run 50037576427](https://github.com/alexwebber/alexanderwebber.com/actions/runs/50037576427)); `/` and
  `/running/` 200 (docs only).
- **2026-12-17** — **Spec 007's plan and tasks: the owner's three picks (in-chat question round, each the
  recommended option).** (1) **Live at merge**, no switch: the change adds no text to approve, so he reviews the
  build PR's screenshots and a local preview on his phone before merging, and the merge puts it live. Not
  chosen: a switch and a second PR, as spec 006 did. (2) **Spec 007 moves Writing's two links** into the page,
  on `main` (slice 1a is there, not live), so Writing goes live already right; `005-writing-slice1b` touches
  none of the shared files. Not chosen: leaving it to the Writing workstream. (3) **One build PR**, built in the
  plan's four task groups by implement subagents, each with a short hand-back (the throughput retrospective's
  practice). Not chosen: two build PRs, which would show two levels of header links in between. The tab row's
  look is the mock-up's, which he approved as shown. `/speckit-plan` and `/speckit-tasks` with
  `/speckit-analyze` ran as subagents with briefs naming only what to read (about 148k and 129k tokens, 7 and 5
  min); analyze's two high findings (tests the plan missed: `cv-launch.spec.ts`'s no-nav stub,
  `story-page.test.ts`'s start of `<main>`) are fixed in the tasks. To be seen in the build's screenshots, not
  decided now: with Writing live, the menu takes its own line on phones under about 400 px, by the spec's rule.
- **2026-12-17** — **#207 merged and checked; spec 007 built (T002 to T030) in four implement subagents, and the
  owner's pick on the name.** #207 merged 11:29 UTC. `/after-merge 207`: no boxes, its 10 checks green, `main`'s
  Gate with the deploy green ([run 50042510077](https://github.com/alexwebber/alexanderwebber.com/actions/runs/50042510077));
  `/` and `/running/` 200 (docs only). **The build:** one subagent per group, each briefed from `tasks.md`'s
  *Rules for every group* and reviewed by the main session before the next: group 1, the site menu (about 183k
  tokens, 7 min); group 2, Running's tab row (about 259k over two runs, 14 min); group 3, Writing's row (about
  222k, 9 min); group 4, the site-wide checks, `dist/` against `main` and the screenshots (about 20 min). **T012
  stopped group 2, as the rules said:** in CI's font (DejaVu Sans, injected; it reproduced CI's recorded Donate
  figure to 0.1 px) the bold name is about 33 px wider than in Segoe UI or Roboto, so the name and two links
  wrapped at 320 px even with `--space-2` gaps, and at 360 px too, which put Donate 25 px past the 360 x 640
  guard on group 1's commit (group 1 hadn't run `landing.spec.ts`). The Windows mock-up couldn't show it.
  **The owner's answer (in-chat question round, the recommended option):** "Tighter gaps, smaller name <360",
  put to him as: "On every phone, the gaps between the name and the links shrink from 12–16 px to 8 px. Only on
  phones narrower than 360 px (old and small models, e.g. the first iPhone SE), your name drops from 20 px to 16
  px. At 360 px and wider the name keeps its size. Fits in every font we test, Donate stays exactly where it is
  today, and CI's checks stay as strict as they are. The catch: at 360 px in CI's font there are only 3 px to
  spare." Not chosen: keep the name and test layout in Roboto; let the menu wrap and loosen the guard. Built: the
  header's gaps `--space-2` below 48rem, the name 1rem below 22.5rem, the tab row 2 px block padding with a
  `--space-1` margin; `menu.spec.ts` holds the one-line and name-size checks. Final figures in DejaVu: 6.6 px
  spare at 320, 3.4 at 360; Donate's bottom at 360 x 640 605.9 px (was 608.9 on `main`). **Found on the way:**
  with three links the menu shares the name's line on Writing's pages down to about 360 px (Inter Tight is
  narrower), and on Running's pages drops below about 375 px in Segoe UI, earlier in DejaVu; the tests hold the
  rule (one line exactly when it fits), not a width. The forced-colours check found every Running tab drawing a
  bar (Chromium draws transparent borders in the system colour): the room is padding now, the bar only on the
  current tab. Writing's row, which doesn't swipe, keeps its rule in the text column rather than edge to edge.
  **T029:** 294 files each side; 245 pages changed, none in text outside the header and rows; 0 computed-style
  differences in `main` and the footer (12 pages, 360 and 1280, light and dark); no script added (home's one
  inline script is gone).
- **2026-12-17** — **#209 merged and live; his review of the live navigation passed (T032 to T035).** Merged
  17:43 UTC, his approval of the screenshots and the phone preview (T032). `/after-merge 209`: no boxes, its 11
  checks green, Gate and deploy green; `/`, `/cv/`, `/running/`, `/running/fundraising/`, a run, `/running/races/`
  and `/running/story/` 200 (T033; no race page or story chapter is built live, so their indexes were checked).
  **T034, live on alexanderwebber.com** at 360 x 640, 320 x 568 and 1280 x 800, in Windows' fonts: one banner
  on every page and the 404; CV and Running on the name's line, the right one marked (none on `/` and the 404);
  Running's row of seven tabs with the right tab current and in view (a run marks Training); no sideways
  scroll; Donate on the first screen at 360 x 640 (Overview 579 px, Fundraising 543 px) and on a desktop. At 320 x
  568, not one of the spec's sizes, Overview's Donate ends at 599 px, below the screen, as it did on `main`.
  **T035, his verdict (question round, phone and desktop, the recommended option):** "Yes, it works": one header
  and page tabs, CV and Running always one tap away. **One fault found in the live check, his pick to fix it:**
  the mark's underline skipped the descender of Running's "g", leaving a tail that read as "Running," (Writing
  would do the same). Chosen, as recommended: **lower the underline** below the descenders (`text-underline-offset:
  0.3em`, never skipping ink), over running it through the "g" or leaving it. The header's height is unchanged
  (55 px; 49 px at 320), and `site-menu.spec.ts` holds the rule. Spec 007 is done.
- **2026-12-17** — **CI's Playwright run split for speed (`chore/throughput-ci`, the house process's CI-time
  tips, 0.26.0).** Before: one `playwright` job ran all 2,068 tests on 2 workers; over the 18 runs from 9 to 17
  Dec it took 7m50s to 12m23s, about 9 min typically, of which the tests took 8 min (484 s on 17 Dec's go-live
  run) and set-up and the build under a minute. Now: `fullyParallel` and 4 workers (the runner's 4 cores), the
  1,952 page tests in 4 shards of 488 that each build for themselves, and the 116 drills (the 9 files that build
  scratch copies of the site: `*-launch`, `*-none`, `home-guards`, `stale`) in their own `drills` job alongside
  them, picked by `PW_SUITE` in `playwright.config.ts` (unset runs everything, as locally). The drills run when
  a PR changes what the build reads, **`src/` included**, and nightly on `main` (03:30 UTC), where the refresh
  bot's data lands without a PR. The throughput retrospective had them on the gate's scripts, schemas and data
  only; but the `-none` drills check that no page links to a section that isn't live, which a `src/` change can
  break (spec 007's header links, for one), so `src/` is in their filter: the PR asks the owner to confirm.
  Vitest's filter widens from `data/writing` and `data/home` to all of `data/`, since unit tests read the real
  data (a data-only CV PR had to run the suites locally). Each shard and the drills upload their JSON report
  (14 days) for measuring the suite. No ruleset requires a check by name, so the renamed checks block nothing.
  After, on the PR's own run: the whole Tests run 3m53s; shards 3m41s, 2m35s, 2m10s and 2m6s (the first holds
  `a11y/cv.spec.ts`, 245 s of test time); the drills 1m44s, 58 passed on the desktop project.
- **2026-12-17** — **#210 merged and live: the header's underline sits below the descenders.** Merged 18:39
  UTC. `/after-merge 210`: no boxes, its 11 checks green, Gate and deploy green (run 50128601357, 18:40 UTC);
  `/running/` and `/cv/` 200. Seen live at 360 x 780 and 1280 x 800, in Windows' fonts: one line under the
  whole of "Running", below the "g", with no tail after it; CV's line at the same depth. Spec 006's standing
  follow-ups get their triggers: T058 (race day) in `process/triggers.yaml` for 4 Apr 2027, and T057 named in
  `PROJECT_MEMORY.md` as part of the after-merge of Writing's first piece.

---
name: speckit-house-process-tips-github-actions
description: 'Agent tips for GitHub Actions: unreliable schedule triggers, billed minutes per job, read-only builds with a separate write job, bash -e in retry loops, setup-node, Playwright installs, red non-required checks, continue-on-error, jq, rulesets by plan, a gate without branch protection, path filters on required checks, npm overrides, finding runs by commit, createdAt in run listings, CodeQL PR alerts and path-injection, proving a step ran, and whether a merge publishes by itself or needs a dispatch; and conflicting PRs that get no runs, any run that must happen needing a reliable trigger. Read before writing or changing a workflow, a composite action, or CI checks.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-github-actions.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: GitHub Actions

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **`schedule` is unreliable for freshness.** A 2-hourly cron fired its first slot 1h45 late
  and then dropped three of five slots in a day (a 4-hour gap). Don't treat a missed first slot
  as a failure; wait about two slots. For a freshness requirement of a few hours, trigger
  `workflow_dispatch` from an external cron (e.g. a Cloudflare Worker cron, with a fine-grained
  token holding Actions: write on that repo only). Keep `schedule` as a sparse backup whose
  first job skips the run if a dispatched run is recent, and opens an issue when dispatches stop,
  so a dead external trigger isn't silent.
- **The same goes for any run that must happen,** not only fresh data: a nightly check, a drill,
  a report. One was put on `schedule` because it wasn't about freshness, and its first night never
  ran. Give it a reliable trigger (a dispatch from an external cron, or from the last job of a
  workflow that is itself dispatched) and something that notices when a night is missing.
- **Minutes are billed per job, each rounded up to a whole minute.** Estimate jobs per run ×
  runs per day, not run time. A 2-hourly refresh split into many short jobs used about 55
  minutes a day, against an estimate based on run time. The runs `timing` API reported 0
  billable ms; measure from job start and end times. Fold short steps into one job unless they
  need different permissions.
- **Bot commits: build read-only, write in a separate job.** A job that runs `npm ci` and the
  build with `contents: write` gives every install script a token that can push to `main`.
  Build and gate with read-only permissions, hand the gated output over as an artifact, and let
  a separate job with write access run only git.
- **`bash -e` and retry loops.** In a `run:` step, `x=$(curl ...)` inside a retry loop exits the
  step on the first failure, so the loop never retries. Add `|| true` to command substitutions
  inside retry loops.
- **Read the account's plan before choosing rulesets or branch protection**
  (`gh api user -q .plan.name`). Private repos on GitHub Free have no rulesets: the endpoints
  answer 403 "Upgrade to GitHub Pro", so read `branches/<name>`'s `protected` flag instead and
  treat the 403 as "none apply". A private repo on Pro takes both rulesets and classic branch
  protection. Set one, not both (family-admin set both, then removed one).
- **Without branch protection, a required gate blocks deploys but not merges.** On a private
  repo on GitHub Free, make the deploy job `needs:` the gate job in the same workflow, say in
  the PR that a red gate doesn't stop the merge, and check `main`'s run after each merge
  (`tips-git`).
- **Never path-filter a workflow whose check is required.** A workflow skipped by `paths:` leaves
  its check pending, and GitHub's docs say a PR that needs it stays blocked. Run the job on every
  PR and skip steps inside it instead.
- **`setup-node` with a major-only version uses the runner's cached release**, which can be
  below a framework's new minimum. Set `check-latest: true`.
- **Skip Playwright's `--with-deps` on GitHub's Ubuntu runners.** Its apt install hung in font
  downloads on two PRs in a row, and apt timeouts didn't stop it. The image's Chrome already
  brings Chromium's libraries. Give the browser install step its own `timeout-minutes`.
- **A red non-required check is still a failure.** One failed on every PR unnoticed until the
  owner mentioned the emails. Check every workflow's runs on a PR, not just the required gate.
- **A PR that conflicts with `main` gets no `pull_request` runs on later pushes.** Its checks
  list showed only CodeQL, and both `gh pr checks` and a readiness script read it as green with
  the gate and tests never run. Before calling a PR green, check that `mergeStateStatus` isn't
  `DIRTY` and that each expected workflow ran on the head commit (alexanderwebber.com).
- **Test fixture pages pin every input they assert on.** A test page that read the repo's
  published data broke as soon as a bot published real data to `main` (PR CI tests the merge
  with the base).
- **Performance budgets in CI:** print the metric breakdown on failure, and judge a miss on the
  median of three runs. To reproduce locally, use `--throttling.cpuSlowdownMultiplier` and
  compare long-task start times with first paint.
- **Node scripts: don't block the event loop between `fetch` calls.** A `spawnSync` between
  fetches froze undici's keep-alive timers, so fetch reused a socket the server had closed
  ("other side closed").
- **The GitHub MCP `get_job_logs` returns 404 while a job is running.** Poll the step status,
  then read the logs once it finishes.
- **Cloud sandboxes may block a provider's API** (egress 403). Check real payload shapes with a
  throwaway branch workflow that prints aggregates only (key names, counts, rounded medians),
  never values.
- **`continue-on-error` makes a green run prove nothing about that step.** A first real read
  failed inside a green run, and the expected commit never came. Check what the step should leave
  behind (a commit, a file) and its summary line, not the run's colour.
- **`jq -r` on an empty file prints nothing and exits 0,** so `[ "$(jq ...)" != 0 ]` is true. Use
  `jq -e` with a comparison.
- **A personal repo's ruleset can't exempt GitHub Actions.** Naming the Actions app (integration
  15368) as a bypass actor answers 422 outside organisations. So a bot that pushes to `main` with
  `GITHUB_TOKEN` rules out required PRs and checks there, unless it pushes with a deploy key
  instead. Deletion and force-push rules don't affect it.
- **npm 10's `npm ci` rejects a nested override of an exact pin** (`"miniflare": {"undici":
  "7.30.1"}`: "lock file's undici@7.30.1 does not satisfy undici@7.29.1"), while local npm 11
  accepts it. A version-scoped top-level key (`"undici@7.29.1": "7.30.1"`) works in both. Check
  with `npx npm@10 ci --dry-run` when CI's Node bundles an older npm.
- **Measure CI speed-ups on one runner, back to back.** Hosted runners differ enough (the same
  Playwright suite took 292 s and 414 s) that a PR's own job time can't show a 30% gain. A
  throwaway branch workflow that runs the old and new versions in one job can.
- **`gh run list --commit` needs the full SHA;** a short one returns nothing, not an error.
- **`gh run list` and `gh run view` can show `createdAt` an hour off the run's own log
  timestamps,** which looked like a missed scheduled slot. Check a run's log before trusting a
  gap in the listing.
- **CodeQL's PR alerts show under `code-scanning/alerts?pr=N`** and the check run's annotations,
  not under `?ref=refs/pull/N/merge`. A CodeQL fail in `gh pr checks` is the results check, not
  the Analyze jobs.
- **CodeQL's `js/path-injection` doesn't credit a `resolve` + `startsWith` containment check** in
  a local static server. Serving only from a map of files indexed up front cleared the alerts.
- **A green run doesn't prove a step ran.** An idle scheduled run skipped the job where a new gate
  step lives. Check for the step's log line, not the run's conclusion.
- **Read a workflow's triggers before telling the owner a merge needs a dispatch.** A publishing
  workflow ran on any push that changed data files, and skipped publishing when nothing new had
  been fetched, so a code-only change looked merged while the pages were unchanged. Where a
  change waits for the next publish, dispatch a run after the merge and check a page for the new
  text (alexanderwebber.com).
- **A composite action can't read `secrets`.** The calling workflow passes them in as inputs
  (family-admin).
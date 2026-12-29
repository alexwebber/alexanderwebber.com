---
name: speckit-house-process-tips-testing
description: 'Agent tips for testing, unit and end-to-end: path-filtered jobs and bot data, fakes for store interfaces, expectations taken from the data, every Playwright project locally, pointer-interception, font-dependent layout checks, timeouts, beforeAll per project, exact and scoped locators, fixture seeds, absence checks, proving checks fail, per-project counts, lazy images and screenshots, toBeInViewport on focused links, accessible names of SVGs, failures from a sleeping machine, touched tests locally and full suites in CI, rolling windows at their edges, phone widths in headless Chrome, restoring planted data, axe on no-script pages, holding timers with pauseAt, content checks over real documents, Buffer views and small fixtures, print emulation, screenshots at the stress state, empty it.each lists, Vitest 5''s hooks in projects, a DOM tsconfig for Playwright, Lighthouse on the system Chrome, lockfile diffs for removed packages, screenshots encoded in the browser, and CI time: Playwright shards and fullyParallel, tests on the viewports they are about, drills in their own job, path filters that cover data, and timing a suite before reshaping it; and first-screen guards for shared layout changes, npm scripts and their pre steps, reuseExistingServer serving another checkout, generators that never rewrite committed fixtures, headless screenshots that return early, raw PDF bytes, filtering the drills on everything the build reads. Read before writing or debugging tests, Playwright ones especially, or changing how CI runs them.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-testing.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Testing and End-to-end testing

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

## Testing

- **Path-filtered test jobs don't watch bot-published data.** A layout check failed on the first
  UI PR in six days, because the week's data had changed under it. Run layout checks on a schedule
  against real data too.
- **Adding a required method to a store interface needs a task for hand-written fakes.** Where
  type-checking covers tests and runs in the build, a missed fake turns the gate red.

## End-to-end testing

- **Tests over real data take their expectations from the data or the page,** never a fixed
  list. A keyboard test expected an "All time" option that its own PR had made appear only once
  enough data existed, so the check went red on merge.
- **Run the touched specs on every Playwright project locally before a PR.** A bug that moved the
  layout went unnoticed when only one project was run, then failed on CI's 360 px project.
- **"Element intercepts pointer events" retried for a long time means a layout shift**, not
  slowness: something moved the target out from under the pointer.
- **Layout checks that depend on the browser's font pass on one OS and fail on another.** A 1 px
  overflow appeared only on CI's Linux font. Assert the geometry that causes it (a label inside
  its plot), which fails on any font, and show that it fails before fixing.
- **A test that loops over all published data outgrows the default timeout silently.** Set a
  generous limit when writing it.
- **Run nothing else during a local Playwright run.** A first-run timeout coincided with pytest
  and git. Rerun alone with the JSON reporter before judging; its durations and skip reasons
  separate a growing test from a flake.
- **`beforeAll` runs once per project and worker.** Expensive setup (building a site copy) and
  viewport-independent checks (full axe sweeps) double with a phone and a desktop project. Pin
  them to one project.
- **Use `exact: true` with `getByRole(..., { name })`.** Names match substrings by default, so
  real data adding a heading "Just achieved" beside "Achieved" broke strict mode.
- **Scope each locator to its container** when a page renders a component twice (a card and a
  page). Older tests otherwise hit strict mode.
- **Add a fixture state last, from its own seed.** In a generator with one seed counter, a new
  state shifts every later state's words and hashes. Check `git diff --stat` shows only the new
  state.
- **Make absence checks follow the repo's data.** "No 'Story' in the menu" on a preview that
  renders the real menu becomes a launch-day failure; derive what's expected from the data.
- **An exact-text helper that swaps tags for spaces hides a missing space between inline
  elements.** Drop tags without adding spaces, and also compare the browser's `innerText`.
- **Prove new checks fail by breaking them in one batch:** every CSS and markup break in one
  build and one spec run (32 checks in about a minute), then restore the files. `prove-fails.mjs`
  (house-process scripts) does it from a JSON plan. Each break's `match` (the failing test's
  name, or the planted file's path) ties a failure to its break when they share a run. It
  counts a timeout as a miss, flags any `mustNotPrint` value a command printed, and restores
  from a journal (family-admin: four checkers proven by hand, then the gate drill).
- **Per-project Playwright counts** come from `--reporter=line,json` with
  `PLAYWRIGHT_JSON_OUTPUT_FILE`, walking `suites` and `specs[].tests[].projectName`.
- **A full-page screenshot with `isMobile` can fail** ("Unable to capture screenshot"). Use a
  phone-width viewport with `isMobile` off for that shot.
- **Lazy images:** a `loading="lazy"` `<img>` the browser hasn't requested yet reads
  `complete === true`, so waiting on `complete` waits for nothing; await `img.decode()`. Full-page
  screenshots don't trigger lazy loading either: images below the first screen come out empty
  unless the test sets them to eager and decodes them first.
- **`toBeInViewport({ ratio: 1 })` fails at 0.99 on a focused inline link** (its box sits a
  fraction of a pixel outside). Check its bounding box against the viewport within a pixel.
- **For an SVG with `aria-labelledby` on its title and desc, the desc is part of the accessible
  name,** so `toHaveAccessibleDescription` reads empty. Assert on `toHaveAccessibleName`.
- **Run a quickstart's failure scenario for real, not only as unit tests.** A check in the
  validator isn't a check in the build: a plain build rendered text the validator would have
  refused.
- **Timeouts across unrelated tests usually mean the machine, not the code.** A run left going
  overnight took 2–4 h and failed different tests each time (the laptop slept); a mid-morning run
  hit `ERR_NETWORK_IO_SUSPENDED`. Check wall-clock times and the JSON report's messages, then
  rerun the failed specs alone while the machine is in use.
- **For "X mustn't move Y", measure the same page with X shown and hidden,** not against an
  absolute position: with a `system-ui` font stack, "Donate within 780 px" passed on Windows and
  failed on CI's Linux by 24 px. To compare layouts before touching code, inject CSS and DOM
  changes into the built site with Playwright and measure under several fonts: DejaVu Sans (from
  jsdelivr) reproduced CI's Linux exactly, and Roboto stands in for Android.
- **Locally, run the tests for the files a change touches, and leave the full suites to CI.** A
  routine that ran every suite before raising a PR took about 8 minutes on a 4-core laptop and
  timed a test out under load, while CI runs the same suites on the PR anyway. Later, the whole
  Playwright suite run once on the laptop took 26 minutes, with 4 timeouts and 5 failures CI
  didn't have. Keep a full local run for what CI can't cover, run it in the background and check
  it once, and while it runs, tell the owner what it's costing (alexanderwebber.com). A change to
  shared layout (the header, anything above the fold) also runs the first-screen guards, whose
  files it didn't touch: a header change ran only its own tests, and another spec's guard would
  have failed in CI by 25 px. The task list names those guards for any group that changes shared
  layout (alexanderwebber.com).
- **Run a project's checks through its npm scripts** (`npm run build`, `npm test`), not the tools
  behind them: npm skips `pre` scripts otherwise. `astro check` run directly, without `prebuild`'s
  type generation, gave 118 phantom type errors. When a tool must run directly, run the `pre`
  script first (alexanderwebber.com).
- **`reuseExistingServer` can test another checkout's build.** A preview server left on the port
  from the main checkout answered, so a worktree's first run tested `main`'s `dist/`. With
  worktrees side by side, give each its own port, or check the server serves this checkout's
  build (alexanderwebber.com).
- **A test of a generator never rewrites committed fixtures in place:** other files read them
  from parallel workers and failed mid-rewrite (ENOENT, one run in two). Generate into a temporary
  folder and compare, and plant a change once to prove it still catches drift. Tests that spawn
  `npm run` steps need an explicit timeout, not Vitest's 5 s (alexanderwebber.com).
- **Test a rolling-window check at the window's edges.** A seven-day check called a day missed
  because that day's run fell before the window's start time on its first, partial day.
- **Headless Chrome on Windows won't make a window narrower than about 500px,** so a
  `--window-size=400,...` "phone" screenshot is a cropped 500px layout. Use device emulation for a
  phone check. And `chrome.exe --headless --screenshot` returns before the file is written: run it
  with `Start-Process -Wait`, or wait for the file, before reading the screenshot back.
- **A test that plants files into a copy of the real data sets aside and restores what was
  there,** never deletes the folder afterwards. It passed while the folder was empty, and broke
  the next test once real files arrived (alexanderwebber.com).
- **`@axe-core/playwright` hangs on a page opened with `javaScriptEnabled: false`** (it injects a
  script). Check a no-script layout's accessibility with scripts on and the script's classes
  removed (alexanderwebber.com).
- **`page.clock.install()` lets time flow.** A test meant to hold a page's `setTimeout` until
  after a key press passed or failed by luck (3 of 6). `pauseAt()` after the page loads holds
  every timer until `runFor()`, and the race test then failed 18 of 18 without the fix
  (alexanderwebber.com).
- **Run a new content check over the real documents it will meet before shipping it,** not only
  the fixtures. A PDF phone-number check passed every made-up PDF and failed on real ones, whose
  `CreationDate` and `ModDate` (`D:YYYYMMDDHHmmSS`) read as phone numbers. Print pass or fail and
  field names only, never the text (alexanderwebber.com).
- **A search of a PDF's raw bytes proves nothing:** Chrome compresses its text streams, so a
  string that must be absent is missing from the full version too. Check the HTML it was printed
  from, or extract the text (unpdf, pdftotext), and run the same check on a copy that should fail.
- **`Buffer.prototype.slice()` is a view, not a copy,** so it can't protect bytes a library takes
  over: PDF.js emptied the buffer, and a real 137 KB PDF was written as 0 bytes. Tests missed it
  because Node puts files under 4 KB in its shared 8 KB pool, which PDF.js can't take over, and
  every fixture PDF was 1.5 KB. Copy with `new Uint8Array(bytes)`, and test a buffer-handling path
  with a file over 4 KB (alexanderwebber.com).
- **Without a PDF renderer, print emulation shows the printed layout:**
  `page.emulateMedia({ media: 'print' })` and a screenshot at A4 width (794 px). `break-inside:
  avoid` on a figure taller than what's left of page one carries it to page two
  (alexanderwebber.com).
- **Read a subagent's screenshots at the largest made-up state, not only the typical one.** Year
  lines crossing long lane names showed only in the stress state, after every test had passed
  (alexanderwebber.com).
- **Vitest fails a suite with "No test found" when an `it.each` list is empty.** A harness whose
  cases start empty (routes, tools, jobs still to come) needs a guard (family-admin).
- **Vitest 5 refuses top-level hooks in a projects config:** put `afterEach` inside each
  `describe`. Playwright specs, and scripts that call `page.evaluate`, need a DOM tsconfig apart
  from the Node tools one (family-admin).
- **Run Lighthouse on the installed Chrome (`CHROME_PATH`), not Playwright's Chrome for
  Testing.** That scored 71, with a 2.2 s long task nothing on the page explained, where the
  system Chrome scored 100 (family-admin).
- **Compare a branch's lockfile with `main`'s for removed or changed packages, not only added
  ones.** Installing, then removing, a package that is also a transitive dependency (sharp, under
  miniflare) pruned the transitive entries, and the report said "only adds packages". Rebuild
  from `main`'s lockfile with `npm install` (family-admin).
- **Have the browser encode screenshots** (WebP on a canvas) rather than installing sharp beside
  a dependency's own sharp (family-admin).

## CI time

Measured on one suite of 2,068 Playwright tests, whose durations added up to 76 minutes and which
CI ran in one job on 2 workers in 8 to 11 minutes (alexanderwebber.com, December 2026).

- **Shard Playwright across jobs and turn `fullyParallel` on.** GitHub's standard Linux runner
  has 4 cores and Playwright defaults to half as many workers; set `workers` to match, and split
  the suite with a matrix of `--shard=<i>/<n>` jobs (the blob reporter and `merge-reports` give
  one report). With `fullyParallel` off, a whole file runs on one worker: one axe file took 640 s
  alone. Mark the files whose tests need their order with `test.describe.configure({ mode:
  'serial' })`. In a public repository the extra runner minutes aren't charged.
- **Run each test on the viewports it is about.** Layout, motion and accessibility (axe) checks
  run on the phone and desktop projects; data, links and text checks on one (the phone). 661
  tests ran on both, and their second copies added about 17 of the 76 minutes. Move them with a
  `grep`/`grepInvert` tag or a `testIgnore` per project, and list every move in the PR.
- **Put the drills in their own job.** Tests that run the build gate or a whole build in a
  subprocess (45 of them, 14 of the 76 minutes) gain from a job of their own: it runs beside the
  page shards, so it adds no wait unless it is the slowest (one suite went from about 9 minutes
  to 4 to 5.5, the drills' job under 2). Filter that job on everything the build reads, the
  source included, not only the gate's scripts, schemas and data: a drill that builds the whole
  site and checks an absence ("no page links to a section that isn't live") breaks on a source
  change, such as a header that links to every section. Add a nightly run on `main`.
- **A path filter must cover the data its tests read.** A unit-test job filtered to code paths
  skipped a data-only PR's tests, so the agent ran the full suites locally to cover them, for
  most of a 41-minute session. Widen the filter to the data folders.
- **Before changing a suite's shape, time it.** A JSON report
  (`PLAYWRIGHT_JSON_OUTPUT_NAME=<file> npx playwright test --reporter=json,dot`) summed by file,
  project and kind shows where the minutes go: 156 tests over 5 s took 43 of the 76 minutes, and
  the median test took 1 s.
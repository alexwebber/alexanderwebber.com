# 2026-12-17: CI's page tests: data, links and text on the phone only; shards split by time

**Decided by** the owner (the throughput retrospective, 17 Dec: data, links and text tests on one
project), and the agent within its remit (the shards split by time, a box in the PR for the owner).

**1. Data, links and text tests run on the phone project only.** What they check reads the same at
any viewport, so the desktop copy added time and no coverage. Each is tagged `PHONE_ONLY`
(`tests/helpers/projects.ts`), and the desktop project leaves the tag out (`grepInvert` in
`playwright.config.ts`), so a moved test isn't even listed there, rather than skipped. Layout, motion,
interaction (keyboard, clicks, the map) and axe stay on both. A test that already runs on the desktop
only (it sets its own widths, or reads built files once) is never tagged, or it would run nowhere.
119 declarations, 304 desktop tests; the PR lists every one.

**2. The shards split by expected time, not count** (`scripts/process/shards.ts`,
`tests/shard-timings.json`). Playwright's `--shard` cuts the list into equal counts in project order, so
the first shard took nearly every slow phone axe test: on this PR's first run, 190 s of tests against
103 to 106 s for the others, and the whole run waited on it. Each shard job lists the tests, computes
the same split from the timings (each file's average per project, and each test of 3 s or more by its
own time), runs its part with `--test-list`, and first checks that the list selects exactly the planned
tests, so a test can't drop out silently. Playwright up to 1.66.0 (read 17 Dec) offers no documented
split by time; its `PWTEST_SHARD_WEIGHTS` is an undocumented internal, not used.

**Keeping it true:** a stale timings file costs balance, never coverage (a file it doesn't know weighs
its project's average). `process/triggers.yaml` holds a monthly refresh from the latest PR run's
reports, which `/session-start` lists when due.

The figures before and after are in the PR's body.

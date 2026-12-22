# 2026-12-22: Maintenance — `lighthouse-budget.mjs`, Playwright speed & growth bounds, Playwright 1.66.1

**Decided by** the owner (22 Dec 2026 question round, closing the 10 Dec and 12 Dec `BACKLOG.md`
items).

1. **`scripts/lighthouse-budget.mjs`:** pass `--ignore-lock` to `astro preview` so an already-running
   preview server on another port never blocks Lighthouse on `:4322`, capture stdout/stderr instead
   of `stdio: 'ignore'`, fail immediately on child `close`/`error` with the captured output, and
   drain the pipes once listening. Covered by `tests/unit/lighthouse-budget.test.ts`.
2. **Playwright suite speed and growth bounds (4-minute CI budget):**
   - **Deduplicated and bounded the run-page sweeps:** removed the duplicate all-runs browser loop
     from `tests/e2e/landing.spec.ts` (31.2 s on #220); `tests/e2e/run-detail.spec.ts` (45.1 s on
     #220) now checks every built `dist/running/runs/<id>/index.html` directly in Node (< 0.5 s,
     100% coverage of all published runs) and verifies a bounded representative sample (~4–6 runs
     covering outdoor, treadmill, HR zones/dynamics/power, missing HR/dynamics, oldest) in Chromium.
   - **Split and bounded `tests/a11y/health.spec.ts`:** was a 123 s pair of monoliths (71.3 s light +
     50.3 s dark on #220) growing daily with health data rows (2,521 rows on 21 Dec). Split
     `/running/health/` and `/health-preview/` into separate tests for parallel workers; open-tables
     axe sweeps run on the fixed-size `/health-preview/` while `/running/health/` sweeps all three
     ranges in light and dark without opening thousands of identical rows.
   - **Trimmed repeated dark/forced-colours sweeps in `tests/a11y/cv.spec.ts`:** was 442 s (27% of
     suite CPU on #220). Light mode still sweeps every state (`typical`, `stress`, `minimal`) and
     every drill level on both viewports; dark mode and forced colours sweep every level, landscape
     scene and no-script layout on `stress` plus the `#cv` overview of `typical` and `minimal`.
   - **Replaced runtime `test.skip(...)` project checks with `PHONE_ONLY` / `DESKTOP_ONLY` tags:**
     added `DESKTOP_ONLY` (`@desktop-only`, inverted on `mobile-360` in `playwright.config.ts`) and
     `schemeTag` in `tests/helpers/a11y.ts`, eliminating ~340 runtime-skipped tests across the suite.
   - **Full suite stays on every PR with a 4-minute CI wall-time budget** (revisit per-section
     scoping in `tests.yml` only if CI's `playwright` shards cross 4 minutes).
3. **`@playwright/test` `1.64.1` → `1.66.1`:** picks up 1.65.2's dependency security fixes and
   current Chromium 161.

Measured before/after CI figures are in the PR body.

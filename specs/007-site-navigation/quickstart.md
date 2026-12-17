# Quickstart: validating Site Navigation

**Feature**: [spec.md](spec.md) | **Contract**: [contracts/navigation.md](contracts/navigation.md)

How the build PR proves the change, from a local build to the live site. Commands run from the repo root.

## 1. Build and preview

```powershell
$env:SHELL_PREVIEW = '1'; npm run build; Remove-Item Env:SHELL_PREVIEW
npm run preview
```

`SHELL_PREVIEW=1` adds the test previews (`/home-preview/<state>/`, `/writing-preview/<state>/...`,
`/race-preview/...`), which is where the three-link menu renders for real. A plain `npm run build` is the deploy
build: CV and Running only while Writing isn't live.

## 2. Touched tests only, locally

Run the specs for the files the change touches, nothing else running meanwhile (testing tips):

```powershell
npx vitest run tests/unit/site-menu.test.ts tests/unit/shell-components.test.ts tests/unit/landing.test.ts tests/unit/writing/page.test.ts
node scripts/check-boundaries.ts
npx playwright test tests/e2e/site-menu.spec.ts tests/e2e/menu.spec.ts tests/e2e/landing.spec.ts tests/e2e/writing.spec.ts tests/a11y/shell.spec.ts
```

Expected: all pass on both projects; `check-boundaries: 0 violation(s)`. CI runs the full Vitest and Playwright
suites on the PR; their result is reported in the PR as it is.

## 3. Scenarios the tests prove (and where)

| Scenario | Spec | Where |
|---|---|---|
| Every page type: one banner, the "Site" menu from the data, the right mark, no section links in it; CV and Running one tap away | US1, SC-001 to SC-003 | `site-menu.spec.ts` |
| 320 px: two links on the name's line (Running's and the CV's themes); three links on their own line, all visible; no sideways scroll on any page type, light and dark | US1.5, US3.4, SC-004, SC-005 | `site-menu.spec.ts` (phone) |
| The tab row under the heading block, before "Last updated"; marks on areas, a run, a race, a chapter; swipe, fade, keyboard, scripts off; seven tabs on a desktop | US2, SC-007 | `menu.spec.ts` |
| Donate within 360 x 780 and 320 x 780 with two and three links; the 360 x 640 guard unchanged | FR-013, SC-006 | `landing.spec.ts` |
| Writing: "Writing" marked, its two links in the page, no script | US3, FR-012 | `writing.spec.ts`, unit `writing/page.test.ts` |
| axe clean in light and dark; marks drawn in forced colours; the menu not printed | SC-008, FR-015 | `tests/a11y/shell.spec.ts` and the existing sweeps |
| Only the header and tab row differ from `main` | SC-009 | `dist/` comparison (research.md R10) and the PR's screenshots |

## 4. The owner's review before merging (SC-010)

The PR carries screenshots (pr-screenshots skill) of home, CV, the Running landing page, Goals, a run, a race,
a story chapter, 404 and a Writing-live preview at 320, 360 and 1280 px. He then opens the local preview on his
phone (same Wi-Fi, `npm run preview -- --host`) and moves home → CV → Running → Fundraising → CV without
going back home. His approval of "one header and page tabs" is the merge.

## 5. After the merge (live at merge, research.md R1)

Confirm the deploy finished, then on https://alexanderwebber.com/ check `/`, `/cv/`, `/running/`,
`/running/fundraising/`, a run page and a 404 path: the header and marks as in the contract, the tab row on
Running, Donate on a phone's first screen. Nothing is switched on later: Writing's link appears by itself when
Writing goes live.

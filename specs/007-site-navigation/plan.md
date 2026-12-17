# Implementation Plan: Site Navigation

**Branch**: `007-site-nav-plan` | **Date**: 2026-12-17 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/007-site-navigation/spec.md` (no open clarifications; the owner's
three answers after the mock-up, 17 Dec 2026)

**Status: complete (phases 0 and 1).** [research.md](research.md) records the owner's three decisions of
17 Dec (R1 to R3) and the technical choices (R4 to R10); the design is in [data-model.md](data-model.md),
[contracts/navigation.md](contracts/navigation.md) and [quickstart.md](quickstart.md).

## Summary

One site header on every page: the name on the left, linking home, and the site's menu ("Site": CV while
listed, Running, Writing while live) on the right, the page's section marked. Running's seven links leave the
header and become a row of page tabs under each Running page's heading and Garmin line, before "Last updated";
Writing's two links move into the page the same way, with no script.

The approach: one menu definition, `siteMenu()` in `src/home/` (the composition root), delivered to every page by
the home integration as the virtual module `virtual:site-menu`, which `Base.astro` renders through a new
script-free `SiteMenu.astro`; each section's layout tells Base its section for the mark. `Nav.astro` becomes
`SectionNav.astro`, the in-page row, keeping its phone swipe and scroll script for Running and dropping both for
Writing. The header wraps naturally: the menu shares the name's line when it fits and moves whole under it when
it doesn't, with tighter gaps below 22.5rem so two links fit at 320 px. No new dependency, no recurring cost.

**The owner's decisions (17 Dec)**: live at merge, reviewed from the PR's screenshots and a local preview on his
phone (R1); this spec moves Writing's links (R2); one build PR, built in task groups (R3).

## Technical Context

**Language/Version**: TypeScript 6.0.3, Astro 7.4.14 (installed, `^7.4.14` in `package.json`, read 17 Dec),
Node per `.nvmrc`. No Python change.

**Primary Dependencies**: none new. Vite's plugin API (through Astro's `updateConfig`) for the virtual module.

**Storage**: none. The menu derives from the CV's `listed` and Writing's live state, read at config time
([data-model.md](data-model.md)).

**Testing**: Vitest 5.0.5 (menu definition, virtual module, component marks, Base's banner); Playwright 1.64.1
with `@axe-core/playwright` 4.14.0 on `mobile-360` and `desktop`, phone widths set in the tests (320/360),
light, dark, forced colours, print media, scripts off ([research.md](research.md) R9).

**Target Platform**: static pages on Cloudflare Workers static assets, as today.

**Project Type**: the existing static Astro site; this is shared plumbing (layout) plus each section's layout.

**Performance Goals**: unchanged budgets (`scripts/lighthouse-budget.mjs`): no new script (the menu has none;
the tab row's inline script is today's, moved), one small component's CSS on every page.

**Constraints**: WCAG 2.2 AA in light, dark and forced colours; 320 px with no sideways scroll; Donate within
360 x 780 and 320 x 780 with two and three links, and the existing 360 x 640 guard (24 px to spare) not
loosened; no content, data or approved text changes; Writing pages carry no script.

**Scale/Scope**: about 10 source files (Base, SiteMenu, SectionNav, the menu definition and integration, the
Running, CV, Writing, home, stub and 404 callers), about 10 test files, BACKLOG.md.

**Recurring costs**: **$0**.

**Unknowns**: none. One check in the first task group: that Vitest resolves the virtual module (research.md R4,
with its fallback).

## Constitution Check

*GATE: checked before Phase 0; re-checked after Phase 1 below.*

| Principle or bar | Assessment | Evidence |
|---|---|---|
| I. Move fast, spike first | PASS | The design came from a throwaway mock-up on the real pages, approved 17 Dec |
| II(a) Contract tests at graduation | PASS (planned) | The header and row contract (contracts/navigation.md) tested by role on every page type; `siteMenu()` and the marks unit-tested |
| II(b) Eval suite | N/A | No AI-driven behaviour |
| II(c) Error handling and logging | PASS | Nothing can fail at runtime: the menu is computed at config time from data the build already validates; a missing section's flag only removes its link |
| III. Own your data | PASS | Nothing fetched; no new data |
| IV. Pluggable providers and storage | N/A | No provider or storage change |
| V. Serverless, gracefully degrading | PASS | Static; with scripts off every link and mark works (the row starts at its beginning) |
| VI. Privacy by default | PASS | No new data category; labels already public |
| VII. Modular sections, distinct identities | PASS | The menu is composed in `src/home/` and injected into shared plumbing; no section imports another or `src/home/`; `check-boundaries` unchanged and passing. Each theme styles its header (FR-007) |
| VIII. Authentic voice | PASS | No new text: labels in use; accessible names "Site", "Running", "Writing" as today |
| Mobile-first and fast | PASS | Designed at 320 px; no new script; Donate's first screen guarded |
| Accessible | PASS (verification planned) | One banner, named navs with distinct names, `aria-current`, marks without colour, 24 px targets, axe in light and dark |
| SEO and social previews | PASS | Unchanged |
| Build gate / broader CI | PASS | The existing gate; `tests.yml` already runs Vitest and Playwright on `src/` and `tests/` changes |

**Gate result: PASS, no violations.** Nothing needs Complexity Tracking.

### Re-check after the design

Still **PASS**. The one new mechanism, the virtual module, is how the composition root hands the menu to shared
plumbing without a forbidden import (VII); only `Base.astro` imports it, and a unit test ties it to
`siteMenu()`. Writing stays script-free (`swipe={false}`), and Running keeps its one inline script.

## Project Structure

### Documentation (this feature)

```text
specs/007-site-navigation/
├── spec.md
├── plan.md              # This file
├── research.md          # The owner's decisions (R1-R3) and the technical choices (R4-R10)
├── data-model.md        # The menu, its flags, the current location per page type
├── contracts/
│   └── navigation.md    # The header and row markup, component props, layout, print, forced colours
├── quickstart.md        # Touched tests, the scenarios, the owner's review, after the merge
└── tasks.md             # /speckit-tasks, not created here
```

### Source Code

```text
src/home/site-menu.ts                    # new: siteMenu(flags), the one definition; the Vite plugin
src/home/integration.ts                  # config:setup provides virtual:site-menu from the repo's flags
src/home/HomePage.astro                  # menu={siteMenu(...)} to Base; drops its own Nav list
src/home/routes/stub.astro               # nothing to change but gains the header (Base)
src/pages/404.astro                      # the same
src/shared/layout/Base.astro             # renders SiteMenu; props menu, section; the nav slot goes; header CSS
src/shared/layout/SiteMenu.astro         # new: <nav aria-label="Site">, no script, print hidden
src/shared/layout/SectionNav.astro       # was Nav.astro: the in-page row, tab look, swipe prop
src/shared/layout/nav.ts                 # NavItem type (moved out of Nav.astro)
src/shared/layout/site-menu.d.ts         # types virtual:site-menu
src/sections/running/components/SectionLayout.astro  # section="/running/"; the row after the page header
src/sections/cv/components/CvPage.astro               # section="/cv/"
src/sections/writing/components/WritingNav.astro     # renders SectionNav label="Writing" swipe={false}
src/sections/writing/components/{WritingList,StrandIntro,BriefPage}.astro  # row in the page; section; menu passthrough
tests/fixtures/writing-preview/, tests/fixtures/home-preview/  # previews pass a Writing-live menu
tests/unit/site-menu.test.ts             # new
tests/e2e/site-menu.spec.ts              # new
BACKLOG.md                               # "The Running menu wraps on a phone" removed
```

Updated tests: `tests/unit/shell-components.test.ts`, `tests/unit/landing.test.ts`,
`tests/unit/writing/page.test.ts`, `tests/e2e/menu.spec.ts`, `tests/e2e/landing.spec.ts`, `tests/e2e/home.spec.ts`,
`tests/e2e/writing.spec.ts`, `tests/a11y/shell.spec.ts` (research.md R9); found while writing the tasks:
`tests/unit/story-page.test.ts` (its assertions on `main` meet the tab row) and `tests/e2e/cv-launch.spec.ts` (the
unlisted stub asserted no `<nav>`; it now has the "Site" menu).

**Structure Decision**: the existing single Astro project; shared layout gains the menu component, the home
area (composition root) gains the menu's definition, and each section's layout passes its section and places
its own row.

## How the build divides (one PR, four task groups)

Each group is about 5 to 8 tasks for one implement subagent, ends with the group's touched tests passing
locally, and hands back in a few lines (what changed, tests run, anything odd). Groups run in order.

1. **The menu everywhere.** `siteMenu()`, the virtual module (and the Vitest check, R4), `nav.ts`,
   `SiteMenu.astro`, Base's props and header CSS (R7), every caller passing `section` or `menu`. Base's `nav`
   slot stays for now (Running's and Writing's navs still use it, so the header briefly has two levels inside the
   branch). Unit tests for the menu and the banner.
2. **Running's tab row.** `Nav.astro` → `SectionNav.astro` with the tab look (R8) and `swipe`, placed in
   `SectionLayout` after the page header; first measure header plus row against today's header under DejaVu
   Sans and Roboto (R7, R9); `menu.spec.ts` and `landing.spec.ts` updated, the Donate tests extended; BACKLOG
   item removed.
3. **Writing's row.** `WritingNav` through `SectionNav swipe={false}`, placed in the three pages, `section`
   and the preview `menu` passthrough; Base's `nav` slot removed (nothing uses it now); Writing's unit and e2e
   tests.
4. **Across the site.** `site-menu.spec.ts` over every page type (marks, one banner, 320 px with two and three
   links, no sideways scroll in light and dark); forced-colours and print checks; axe sweeps; the `dist/`
   comparison with `main` (R10); the self-review; the PR's screenshots (quickstart.md §4).

## Risks for the tasks

- **320 px, two links, CI's font.** The mock-up's two links ended about 1 px inside the gutter at 320 px on
  Windows; CI's Linux font (DejaVu Sans) is wider, so the one-line test may fail there. Measure first (group 2's
  first task, with the fonts injected); tighten gaps further (`--space-2`) if needed. If even that fails, shrinking
  the name below 22.5rem is a visible change the mock-up didn't show: ask the owner, don't just do it.
  **Resolved (owner, 17 Dec, option A after T012's measurement):** in DejaVu Sans the name is 208 px, so even
  `--space-2` gaps left it 35 px short at 320 px and 21 px short at 360 px (and group 1's header broke the
  360 x 640 guard on CI's font). Both header gaps are `--space-2` below 48rem and the name is 1rem below
  22.5rem only; DejaVu then fits at 360 px with 3 px to spare, and tests hold the name's size and the one line.
- **Donate's 360 x 640 guard** (bottom within 616 px, 24 px to spare) had about 7 px left on CI's font when it
  was set (Donate ended at 609 px, `landing.spec.ts`). The tab row must be no
  taller than the menu line it replaces; trim its padding, not the guard ("don't loosen it"). **Resolved (17 Dec):**
  the tab row has 2 px block padding and a `--space-1` bottom margin, which, with the header's tighter menu links, leaves Donate 3 px higher than before (605.9 px
  at 360 px in DejaVu Sans, 10 px inside the guard).
- **Vitest and the virtual module** (R4): the fallback is a plugin in `vitest.config.ts`.
- **Unscoped "Running" link locators** in existing e2e tests now also match the menu (strict mode); CI's full
  run finds the ones the touched-file runs don't.
- **`dist/` churn**: every page's HTML changes, and the CSS chunks may move (astro tips); compare computed styles,
  not only HTML.
- **Writing's branch** `005-writing-slice1b` will conflict on `WritingNav` and its callers if it edits them before
  updating from `main`; the Writing workstream is told before this plan merges.

## For the owner

Nothing to decide. One thing to expect: with Writing live, the menu takes its own line under the name on most
phones (narrower than about 400 px: 360, 375, 390 px), not only at 320 px, because the name and three links
don't fit on one line there. That is the spec's rule ("share one line whenever they fit"); its example named
only 320 px. Today, with two links, every phone keeps one line.

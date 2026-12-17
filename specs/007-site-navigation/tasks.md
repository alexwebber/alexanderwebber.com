---

description: "Task list for Site Navigation (007-site-navigation)"
---

# Tasks: Site Navigation

**Input**: Design documents from `/specs/007-site-navigation/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/navigation.md, quickstart.md

**Tests**: Test tasks ARE included. The constitution (Principle II(a)) and plan.md's constitution check require
the header and row contract to be tested by role on every page type, and the spec's success criteria are
checked by test (SC-001 to SC-008). Tests are written **alongside or straight after** the code they cover;
test-first is NOT required.

**How tests run (the repo's throughput retrospective, 17 Dec)**: each group runs **only the tests for the files
it touched**, with the exact commands its last task names. **No full local suites and no `/pr-ready --suites`**:
CI's `tests.yml` runs Vitest and the full Playwright suite on the PR. Playwright serves the built site
(`npm run preview`), so a group that runs e2e tests first builds once with `$env:SHELL_PREVIEW='1'; npm run
build; Remove-Item Env:SHELL_PREVIEW` (quickstart.md §1). A long run (the build, a Playwright run) goes in the
background, is checked once when it ends, and is never polled.

**The owner's decisions reflected here (17 Dec, research.md R1 to R3)**, all on the recommended option:

1. **Live at merge, no switch** (R1). He reviews from the PR's screenshots and a local preview on his phone
   before merging (T032); the merge puts it live (T033, T034).
2. **This spec moves Writing's two links** into the page on `main` (R2) (T021 to T024); the Writing workstream
   is told before the plan PR merges (T001).
3. **One build PR, built in four task groups** (R3; plan.md *How the build divides*), each by one implement
   subagent, run in order (Phases 2 to 5).

**Organization**: one build PR after the plan PR. Phase 1 is the main session's coordination. Phases 2 to 5 are
the plan's four task groups, one implement subagent each, run in order; a brief says "do group N, T0xx to
T0yy". Each group ends with a task that runs that group's touched tests and hands back in a few lines (what
changed, tests run and their result, anything odd). Phase 6 is the owner's review and the after-merge work, not
for a subagent. Owner steps are marked **(owner, guided by the agent)**; the main session's own steps **(main
session)**.

**Task IDs** are this feature's own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: Which user story the task serves (US1 to US3, as in spec.md)

## Path Conventions (from plan.md)

- The menu's one definition: `src/home/site-menu.ts`, provided to every page by `src/home/integration.ts` as the
  virtual module `virtual:site-menu` (research.md R4)
- Shared layout: `src/shared/layout/` (`Base.astro`, new `SiteMenu.astro`, `Nav.astro` renamed `SectionNav.astro`,
  `nav.ts`, `site-menu.d.ts`)
- Sections' callers: `src/sections/running/components/SectionLayout.astro`,
  `src/sections/cv/components/CvPage.astro`, `src/sections/writing/components/` (`WritingNav`, `WritingList`,
  `StrandIntro`, `BriefPage`); home: `src/home/HomePage.astro`, `src/home/routes/stub.astro`; `src/pages/404.astro`
- Tests: `tests/unit/`, `tests/e2e/`, `tests/a11y/`; Playwright projects `mobile-360` and `desktop`

## Groups, phases and stories

| Phase | Group (one implement subagent each) | Tasks | User story | Needs the owner? |
|---|---|---|---|---|
| 1 | Coordination (main session) | T001, T002 | None (R2) | No |
| 2 | **Group 1: the menu everywhere** | T003 to T011 | US1 | No |
| 3 | **Group 2: Running's tab row** | T012 to T020 | US2 | Only if T012 stops (the name at 320 px) |
| 4 | **Group 3: Writing's row** | T021 to T026 | US3 | No |
| 5 | **Group 4: across the site, and the build PR** | T027 to T031 | US1 to US3, cross-cutting | Screenshots |
| 6 | Owner review and after the merge (not a subagent) | T032 to T035 | SC-010, SC-001 to SC-003 live | **Yes**: the review and the merge |

Inside the build branch, after group 1 and until group 3, a Running or Writing page briefly has two navigation
rows in its header (Base's `nav` slot stays until T024). That is expected and never reaches `main`.

## Rules for every group (the implement subagent's brief points here)

- Work in the build worktree and branch from T002; never `main`. Load the house-process tips the group needs:
  `speckit-house-process-tips-astro`, `-testing` and `-ui-accessibility`.
- **The name is never shrunk silently.** If the name and two links don't fit on one line at 320 px in CI's font
  even with `--space-2` gaps, stop and hand back: shrinking the name below 22.5rem is a visible change the
  mock-up didn't show, and the owner decides (plan.md *Risks*; research.md R7).
- **Donate's 360 x 640 guard in `tests/e2e/landing.spec.ts` (24 px to spare) is never loosened.** If it fails,
  trim the tab row's padding; if that isn't enough, stop and hand back.
- **Unscoped "Running" locators**: `getByRole('link', { name: 'Running' })` now also matches the site menu
  (strict mode). Scope any you touch to the nav or region meant (`getByRole('navigation', { name: 'Site' })`,
  `... { name: 'Running' }` or `main`); CI's full run finds the ones the touched-file runs don't, and the
  next group (or the PR's fix-up) scopes those.
- No page's content, data or approved text changes (FR-014); the only labels are the ones in use (Principle
  VIII). The repository is public: nothing private goes into a file, a commit or the PR.
- Commit at the end of the group on the build branch (`feat(007): group N, <what>`); don't push until T031.

---

## Phase 1: Coordination (main session, not a subagent)

**Purpose**: The Writing workstream knows before the plan merges; the build has its branch.

- [x] T001 (main session) **Before the plan PR merges**, tell the Writing workstream, from HQ, that spec 007 moves `WritingNav` and its three callers (`src/sections/writing/components/WritingList.astro`, `StrandIntro.astro`, `BriefPage.astro`) out of Base's header slot into the page, and removes Base's `nav` slot, on `main` (research.md R2, R10); its branch `005-writing-slice1b` updates from `main` before editing them. Note in the plan PR that it was done
- [x] T002 (main session) After the plan PR merges: `git fetch`, then a worktree and branch `007-site-nav-build` from `origin/main`; give each group's implement subagent a brief naming its task IDs, this file's *Rules for every group*, and the group's hand-back

---

## Phase 2: Group 1 - The menu everywhere (User Story 1, Priority: P1) 🎯 MVP

**Goal**: One definition of the site menu, delivered to every page, rendered by Base in the header with the
page's section marked (FR-001 to FR-005, FR-007, FR-008).

**Independent test**: on a `SHELL_PREVIEW` build, every page's banner holds the name and a "Site" nav with CV
(while listed) and Running; CV is marked on `/cv/`, Running on Running pages, nothing on `/` and the 404.

- [x] T003 [US1] Create `src/shared/layout/nav.ts` exporting the `NavItem` type moved out of `src/shared/layout/Nav.astro` (data-model.md `NavItem.label`, `NavItem.href`); `Nav.astro`, `src/home/HomePage.astro`, `src/sections/running/components/SectionLayout.astro` and `tests/unit/shell-components.test.ts` import it from there
- [x] T004 [US1] Create `src/home/site-menu.ts`: `siteMenu(flags): NavItem[]` as data-model.md *Site menu* defines it (`cvListed`, `writingLive` per *Site menu flags*; order, hrefs and when each shows per the table), and the Vite plugin providing `virtual:site-menu` (`export const siteMenu: readonly NavItem[]`, contracts/navigation.md). Create `src/shared/layout/site-menu.d.ts` typing the module
- [x] T005 [US1] In `src/home/integration.ts`'s `astro:config:setup`, compute the flags from `cvHomeSettings(root).listed` and `writingHome(root).live` and add T004's plugin through `updateConfig({ vite: { plugins: [...] } })` (research.md R4). **Then check** that Vitest's `getViteConfig` resolves `virtual:site-menu` in a container test; if it doesn't, add the same plugin in `vitest.config.ts` (R4's fallback). Say which in the hand-back
- [x] T006 [P] [US1] New `tests/unit/site-menu.test.ts`: `siteMenu()` over the four flag states (order CV, Running, Writing; hrefs; CV and Writing only when set; never empty, Running alone is a valid menu), and `virtual:site-menu` equals `siteMenu()` over the repo's flags (R9)
- [x] T007 [US1] New `src/shared/layout/SiteMenu.astro` (contracts/navigation.md): props `items`, `section?`; `<nav aria-label="Site">` with a list of links; `aria-current="page"` when the href is the page's path, `"true"` when it is `section` and not the page itself, nothing otherwise (data-model.md *Current location* `path`, `section`; research.md R5); no `<script>` (FR-008). Keep `aria-label="Site"` as the `<nav>`'s first attribute (regexes in `tests/e2e/cv-launch.spec.ts` and `tests/e2e/home-guards.spec.ts` match `<nav aria-label="Site"`). Look (R8): links in the secondary text colour, the current one bold in the text colour with a 2px accent underline (text decoration, not colour alone or `box-shadow`); targets at least 24 x 24 px; visible focus; the list never wraps (`flex-wrap: nowrap`); hidden under `@media print`
- [x] T008 [US1] In `src/shared/layout/Base.astro`: props `menu` (default: `virtual:site-menu`'s `siteMenu`, the only importer of the module) and `section`; render `SiteMenu` in the header after the site name. Header CSS (R7; contracts/navigation.md *Layout*): `.site-header .wrap` a wrapping flex row, `justify-content: space-between`, name first, so the menu shares the name's line when it fits and moves whole under it, at the start, when it doesn't; gaps `--space-5` (name to menu) and `--space-4` (between links) from 22.5rem, both `--space-3` below. Each page's theme tokens style it (FR-007). Keep the `nav` slot for now (T024 removes it)
- [x] T009 [US1] Callers: `src/home/HomePage.astro` passes `menu={siteMenu({ cvListed: hero.listed, writingLive: writing.live })}` and drops its own list; `src/sections/cv/components/CvPage.astro` passes `section="/cv/"`; `src/sections/running/components/SectionLayout.astro` passes `section="/running/"`; `src/home/routes/stub.astro` and `src/pages/404.astro` pass nothing (they gain the header through Base, nothing marked). `node scripts/check-boundaries.ts` reports 0 violations, unchanged
- [x] T010 [P] [US1] Unit tests in `tests/unit/shell-components.test.ts`: `SiteMenu`'s marks (`page`, `true`, none) and no `<script>`; Base with no slot content renders exactly one `banner` holding the name and the "Site" nav and no other nav; a `menu` prop overrides the default. Update `tests/e2e/home.spec.ts` where it asserts the home page's "Site" nav (now built by `siteMenu`, scoped to the banner), and `tests/e2e/cv-launch.spec.ts`'s unlisted stub, which asserts `not.toContain('<nav')`: the stub now has exactly one "Site" nav holding Running only, nothing marked, and still no link to `/cv/` (spec edge cases *The CV unlisted*, *The stub home page*)
- [x] T011 [US1] **Group 1 check and hand-back.** Run `npx vitest run tests/unit/site-menu.test.ts tests/unit/shell-components.test.ts` and `node scripts/check-boundaries.ts`; then, in the background, the `SHELL_PREVIEW` build and `npx playwright test tests/e2e/home.spec.ts tests/e2e/cv-launch.spec.ts --project=mobile-360 --project=desktop` (cv-launch rebuilds a scratch site: minutes, not seconds), checked once. Commit; hand back in a few lines: what changed, T005's Vitest answer, the results, anything odd

**Checkpoint**: every page has the site menu; Running's and Writing's own navs still sit in the header (until groups 2 and 3).

---

## Phase 3: Group 2 - Running's tab row (User Story 2, Priority: P1)

**Goal**: Running's seven links leave the header and become one row of page tabs under each Running page's
heading and Garmin line, before "Last updated", with Donate still on the first screen (FR-009 to FR-011, FR-013).

**Independent test**: every kind of Running page at 320, 360 and 1280 px has one "Running" row in `main`, none
in the banner, the right tab marked and in view on a phone; Donate within 360 x 780 and 320 x 780.

- [x] T012 [US2] **Measure first, before styling** (plan.md *Risks*; research.md R7, R9): on a `SHELL_PREVIEW` build of group 1, with DejaVu Sans (CI's Linux) and Roboto (Android) injected as the testing tips describe, measure at 320 and 360 px: whether the name and two links share one line (in Running's and the CV's themes), today's header height with Running's menu line, and the Donate button's bottom on `/running/` at 360 x 640, 360 x 780 and 320 x 780. If two links don't fit at 320 px, tighten the below-22.5rem gaps to `--space-2` in `Base.astro` and measure again; if they still don't fit, **stop and hand back** (the name is the owner's call). Put the figures in the hand-back: they set the tab row's padding budget (header plus row no taller than today's header with its menu line)
  - Owner, 17 Dec: T012 stopped (in DejaVu Sans the name and two links missed one line by 35 px at 320 and 21 px at 360); he picked option A: both header gaps `--space-2` below 48rem, the name 1rem below 22.5rem only, the tab row 2 px block padding and a `--space-1` bottom margin
- [x] T013 [US2] `git mv src/shared/layout/Nav.astro src/shared/layout/SectionNav.astro` and evolve it (research.md R6, R8; contracts/navigation.md): props `label`, `items`, `current?` as today, plus `swipe?: boolean` (default `true`; `false` emits no `<script>` and no sideways scrolling). Keep today's phone behaviour (one line, scrolls sideways on its own, fade at its end, `scroll-padding-inline`, the inline script scrolling the marked tab into view; scripts off it starts at its beginning). Tab look: a 1px `--color-border` rule under the whole row, edge to edge on a phone; the current tab bold in the text colour with an accent bar as a bottom **border** on the link overlapping the rule; `--space-2` block padding, trimmed if T012's budget needs it; targets at least 24 x 24 px; visible focus; at 48rem and up every tab shows, no fade, no scroll. No `role="tablist"`. Update its importers
- [x] T014 [US2] In `src/sections/running/components/SectionLayout.astro`: stop filling Base's `nav` slot; render `<SectionNav label="Running" items={...} current={current} />` (`runningAreas` filtered by `inNav`, as today; data-model.md *Section navigation items*) inside `main` after the page heading and Garmin line and before "Last updated"; straight after the heading on a page with neither (the journey story); above the story's chapter list, which stays as it is. Exactly one row per page, test-only previews (race previews) included (FR-009)
- [x] T015 [P] [US2] Unit tests: `tests/unit/shell-components.test.ts` for `SectionNav` (marks `page`, `true`, none per data-model.md *Current location* `current`; `swipe={false}` emits no `<script>`; no `role="tablist"`/`tab`); `tests/unit/landing.test.ts` for the "Running" nav's new markup and place (in `main`, not the banner); `tests/unit/story-page.test.ts`, whose assertions on `main` (no `<ul>` or `<nav>` at three chapters; `</h1></header><div class="story-layout">` adjacent) now meet the tab row: scope them to the story's own markup after the row, changing no story markup
- [x] T016 [US2] `tests/e2e/menu.spec.ts` becomes the tab row's spec (same `nav[aria-label="Running"]` locator): not inside the banner; after the heading block and before "Last updated"; the marked tab on each area's page and `true` on a run, a year, a race (a race preview where no race page is built) and a story chapter (FR-010); on a phone (320 and 360, set with `setViewportSize`) one line, the fade, the marked tab fully in view at load (SC-007), keyboard focus on an off-screen tab scrolls it into view, scripts off starts at the beginning; on `desktop` all seven tabs without swiping (US2.7). Its existing 320/360 one-line and scroll checks hold
- [x] T017 [US2] `tests/e2e/landing.spec.ts`: scope the unscoped `getByRole('link', { name: 'Running' })` click; add a test holding Donate's bottom within 780 px at 360 x 780 and 320 x 780, with the menu's two links and with a third link added to the menu in the page, asserting the third link moves Donate by at most the menu's own line (FR-013, SC-006; R7). The 360 x 640 guard stays exactly as it is (see *Rules*)
- [x] T018 [P] [US2] In `BACKLOG.md`, remove the item "The Running menu wraps on a phone" (resolved by the tab row, research.md R10)
- [x] T019 [US2] Check `tests/e2e/story-launch.spec.ts`'s `<nav aria-label="Running"` match still holds against the new markup (R9); fix the match only if it broke, not the page
- [x] T020 [US2] **Group 2 check and hand-back.** Run `npx vitest run tests/unit/shell-components.test.ts tests/unit/landing.test.ts tests/unit/story-page.test.ts`; then, in the background, the `SHELL_PREVIEW` build and `npx playwright test tests/e2e/menu.spec.ts tests/e2e/landing.spec.ts tests/e2e/story-launch.spec.ts --project=mobile-360 --project=desktop`, checked once. Commit; hand back in a few lines: T012's figures (and any gap change), the padding chosen, the results, anything odd

**Checkpoint**: Running's header holds only the site menu; the tab row is in the page; Donate holds.

---

## Phase 4: Group 3 - Writing's row (User Story 3, Priority: P2)

**Goal**: Writing's two links move into the page as a script-free row; "Writing" is marked in the site menu on
Writing's pages; Base's `nav` slot goes (FR-006, FR-012).

**Independent test**: in a Writing-live preview, the menu shows CV, Running, Writing with Writing marked; the
"Writing" nav is in `main`, not the banner; no Writing page carries a `<script>`.

- [x] T021 [US3] `src/sections/writing/components/WritingNav.astro` keeps computing its two items (the list and the strand's introduction, data-model.md *Section navigation items*) and marks, and renders `<SectionNav label="Writing" ... swipe={false} />` (no client script, spec 005 FR-006); update its header comment (no longer "in Base's nav slot")
- [x] T022 [US3] `WritingList.astro`, `StrandIntro.astro`, `BriefPage.astro` (in `src/sections/writing/components/`): stop filling Base's `nav` slot; render `WritingNav` in the page (the list and the intro straight after the `<h1>`, a brief after its dateline and before the lede, research.md R6); pass `section="/writing/"` to Base; pass an optional `menu` prop through to Base for previews (contracts/navigation.md *Callers*)
- [x] T023 [US3] The Writing-live previews under `tests/fixtures/writing-preview/` (and `tests/fixtures/home-preview/` where a state has Writing live) pass a menu with Writing, built by `siteMenu`, so the three-link menu renders for real in `SHELL_PREVIEW` builds (quickstart.md §1; R4)
- [x] T024 [US3] Remove Base's `nav` slot and its markup and CSS from `src/shared/layout/Base.astro` (nothing fills it now); a search for `slot="nav"` in `src/` and `tests/` finds nothing
- [x] T025 [P] [US3] `tests/unit/writing/page.test.ts` (the "Writing" nav inside `main`, not the banner; marks per data-model.md's page-type table; no `<script>`) and `tests/e2e/writing.spec.ts` (the "Writing" nav in `main`; the menu marks Writing `page` on the list and `true` on the intro and a brief; no `<script>` on a Writing page)
- [x] T026 [US3] **Group 3 check and hand-back.** Run `npx vitest run tests/unit/writing/page.test.ts tests/unit/shell-components.test.ts` and `node scripts/check-boundaries.ts`; then, in the background, the `SHELL_PREVIEW` build and `npx playwright test tests/e2e/writing.spec.ts --project=mobile-360 --project=desktop`, checked once. Commit; hand back in a few lines

**Checkpoint**: one header and page tabs everywhere; no page fills a header slot.

---

## Phase 5: Group 4 - Across the site, and the build PR

**Goal**: The contract proved on every page type, the change shown to be header and tab row only, and the build
PR raised with its screenshots (SC-001 to SC-009).

- [x] T027 New `tests/e2e/site-menu.spec.ts` over every page type: home, CV, each Running area (reached from the tab row), a run, a year, a race (preview where needed), a story chapter, the 404, and a Writing-live preview. On both projects: exactly one banner holding the name and the "Site" nav and no section links (SC-002); the menu's items taken from the repo's data (CV only while listed, Writing only while live: absence checks follow the data); the marks per data-model.md's page-type table (SC-003); CV and Running each one tap away, by following the links (SC-001); at most one section row; every nav's name distinct on its page (FR-015). Desktop only: name left and menu right on one line (US1.6). Phone only (`setViewportSize`): at 320 px the name and two links share one line on the CV page and every Running page (US1.5, SC-005); with three links (the Writing-live preview, and a third link added in the page) the menu is on its own line with every link visible and none swiping (US3.4); no sideways scroll at 320, 360, 768, 1024, 1440 and 1920 px on every page type, light and dark (SC-004)
  - Built: the page types live in `tests/helpers/page-types.ts` (shared with T028's axe sweep). The 320/360 one-line check for the Running areas and the CV stays in `menu.spec.ts` (group 2); `site-menu.spec.ts` holds it for the other page types. Three links fall by the font: in Windows' Segoe UI the CV page keeps three links beside the name even at 320 px, so US3.4's own line is asserted where its *Given* holds (they don't fit), and a second test holds FR-005's rule itself (beside the name exactly when name, gap and menu fit) at 320 to 430 px
- [x] T028 `tests/a11y/shell.spec.ts`: a forced-colours check that the current tab's bar and the menu's underline are drawn; a print-media check that the "Site" nav is hidden (the CV above all); the axe sweeps cover the new markup on every page type in light and dark, the Writing-live preview included (SC-008, FR-015). Viewport-independent sweeps stay pinned to one project
  - Found: in forced colours every tab's transparent 3px border was drawn as a bar, so the bar no longer told the current tab apart. `SectionNav.astro` now keeps the others' room as padding (no change outside forced colours). Also, from looking at the screenshots: Writing's row ran its rule to the left screen edge but not the right between about 620 and 768 px (its 66ch column is narrower than the page there), so `writing.css` keeps Writing's (non-swiping) rule inside the column at every width
- [x] T029 **`dist/` against `main`** (research.md R10; SC-009): a deploy build (no `SHELL_PREVIEW`) on the branch and on `origin/main` (in a scratch worktree); compare the file lists and, page by page, the text outside the header and tab row (identical) and the computed styles (CSS chunks may move: the astro tips); confirm the only `<script>` added anywhere is none (Running's inline row script is today's, moved) and Writing's pages carry none (FR-008). Explain every difference in the PR; an unexplained one is checked in the built pages first
- [x] T030 **Group 4 check and self-review.** Run `npx vitest run tests/unit/site-menu.test.ts tests/unit/shell-components.test.ts tests/unit/landing.test.ts tests/unit/writing/page.test.ts` and `node scripts/check-boundaries.ts`; then, in the background, the `SHELL_PREVIEW` build and `npx playwright test tests/e2e/site-menu.spec.ts tests/e2e/menu.spec.ts tests/e2e/landing.spec.ts tests/e2e/writing.spec.ts tests/a11y/shell.spec.ts --project=mobile-360 --project=desktop`, checked once (quickstart.md §2). Read the whole diff against `origin/main` once: no content, data or approved text changed (FR-014), nothing private, no leftover reference to `Nav.astro` or the `nav` slot. Commit
- [ ] T031 **Raise the build PR.** Push `007-site-nav-build` and `gh pr create`. Screenshots by `/pr-screenshots` of home, CV, the Running landing page, Goals, a run, a race (preview), a story chapter, the 404 and the Writing-live preview at 320, 360 and 1280 px, **the Writing-live preview at 360 px included**; read every image before publishing. The PR body: what changed; that it goes **live at merge** (no switch, R1); a *How to view it* section (the screenshots; the local steps `$env:SHELL_PREVIEW='1'; npm run build; Remove-Item Env:SHELL_PREVIEW; npm run preview -- --host` and the addresses `/`, `/cv/`, `/running/`, `/running/fundraising/` and the Writing-live preview; what to check on a phone and a desktop); that **with Writing's third link the menu takes its own line on phones narrower than about 400 px** (360, 375, 390 px), not only at 320 px (plan.md *For the owner*), shown in the 360 px Writing-live screenshot; what isn't built (Writing isn't live, so its link isn't on the live site yet); T029's `dist/` result; that `BACKLOG.md`'s item is resolved. Report CI's Vitest and Playwright results, and the Quality workflow's Lighthouse budget (performance unchanged: no new script, plan.md *Performance Goals*), as they are, fixing what the full run finds (unscoped "Running" locators above all). Hand back with the PR's link

**Checkpoint**: the PR is up, green, and shows the real thing.

---

## Phase 6: Owner review and after the merge (main session; not for a subagent)

- [ ] T032 (owner, guided by the agent) **His review before merging (SC-010; quickstart.md §4)**: from the PR's screenshots, then on his phone: build with `SHELL_PREVIEW=1`, start `npm run preview -- --host` in the background, give him `http://<laptop-ip>:4321/` over home Wi-Fi; he moves home → CV → Running → Fundraising → CV without going back home, and says whether it reads as "one header and page tabs", not two levels of header links; then stop the server by its id. Changes he asks for are made on the branch before the merge. His approval is the merge, which he does
- [ ] T033 (main session) After the merge: confirm the deploy finished, then `/after-merge <pr> --live=/ --live=/cv/ --live=/running/ --live=/running/runs/<id>/ --live=/running/races/<slug>/ --live=/running/story/<chapter>/`, picking a run, a race and a chapter from the deploy build's `dist/` (a race page only if one is built live; otherwise say so). Live at merge: nothing is switched on later (R1)
- [ ] T034 (main session) **Live checks on https://alexanderwebber.com/** (SC-001 to SC-003; quickstart.md §5): on `/`, `/cv/`, `/running/`, `/running/fundraising/`, a run, a story chapter and a 404 path, one banner with the menu and the right mark, CV and Running each one tap away, the tab row with the right tab marked on Running pages, Donate on a phone's first screen. Report what is found as it is
- [ ] T035 (owner, guided by the agent) The next session opens with a short guided review of the live header and tab row on his phone and a desktop, and a question round on what he saw; his verdict goes into `DECISIONS.md`

---

## Traceability

| Requirement | Tasks |
|---|---|
| FR-001 one site header on every page | T008, T009, T010, T027 |
| FR-002 the menu's items, one definition | T004, T005, T006, T009, T027 |
| FR-003 the section marked | T007, T009, T022, T025, T027 |
| FR-004 a named navigation region | T007, T027 |
| FR-005 one line when it fits, never swipes | T008, T012, T027 |
| FR-006 no section navigation in the header | T014, T022, T024, T027 |
| FR-007 each page's theme styles the header | T007, T008, T028 |
| FR-008 no script, no third-party request | T007, T010, T029 |
| FR-009 the tab row's place, one per page | T014, T016 |
| FR-010 the tab row's marks and semantics | T013, T015, T016 |
| FR-011 phone swipe, desktop all, targets | T013, T016 |
| FR-012 Writing's row in the page | T021, T022, T023, T025 |
| FR-013 Donate's first screen | T012, T017 |
| FR-014 nothing else changes | T029, T030 |
| FR-015 WCAG 2.2 AA, distinct names | T013, T027, T028 |
| SC-001 to SC-003 | T027; live T034 |
| SC-004, SC-005 | T027 |
| SC-006 | T017 |
| SC-007 | T016 |
| SC-008 | T028 |
| SC-009 | T029, T031 |
| SC-010 | T032 |

## Dependencies & Execution Order

- T001 runs before the plan PR merges; T002 after it merges and before group 1.
- **Groups run in order**: group 1 (T003 to T011) → group 2 (T012 to T020) → group 3 (T021 to T026) → group 4
  (T027 to T031). Group 2 needs Base's menu (T008) for T012's measurement; group 3 needs `SectionNav` (T013);
  T024 (the slot's removal) needs both rows out of the slot (T014, T022); group 4 tests the finished pages.
- Inside a group: T003 → T004 → T005 → T007 → T008 → T009; T006 after T005, T010 after T008. T012 before T013 and
  T014. T021 → T022 → T024.
- Phase 6 follows the PR: T032 before the merge; T033 to T035 after it.

## Parallel opportunities

Within a group, the [P] tasks touch different files: T006 with T007 (after T005); T015 and T018 with T016 and
T017; T025 alongside T024. Groups themselves are sequential: one subagent at a time on one branch.

## Implementation strategy

US1 (group 1) is the MVP: the site menu on every page fixes the owner's concern on its own, but it ships only
with groups 2 and 3, since a site menu above Running's menu in the header is the two levels of header links the
spec forbids (R3). One build PR, live at merge after his review.

## Notes

- Hand-backs are a few lines; a group that stops (T012's name question, a Donate guard that won't hold) says so
  plainly and the main session puts the question to the owner.
- Nothing here changes a page's content, data or approved text, and no new dependency or recurring cost is
  added.

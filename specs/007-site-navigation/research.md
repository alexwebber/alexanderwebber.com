# Research: Site Navigation

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Date**: 2026-12-17

The spec has no open clarification. R1 to R3 record the owner's decisions of 17 Dec 2026 (in-chat question
round, each the recommended option). R4 to R10 are the agent's technical choices, each with the alternatives
rejected.

## The owner's decisions (17 Dec 2026)

### R1. Live at merge, no switch

- **Decision**: no go-live switch. The build PR carries screenshots of every page type at 320, 360 and 1280 px
  and the owner looks at a local preview on his phone before merging (SC-010). The merge puts it live; the
  after-merge step checks the live pages (quickstart.md §5).
- **Rationale**: the change is to navigation only, no content; a switch (as spec 006's `listed`) would mean two
  headers in the code until it flips, for no gain.
- **Alternatives considered**: a `SHELL_PREVIEW`-only header until approved (two code paths, and the review
  would be of a preview, not the pages as they'll be).

### R2. Spec 007 moves Writing's two links

- **Decision**: this spec's build moves `WritingNav` out of Base's header slot into the page, as a row like
  Running's with no script (FR-012), on `main`, so Writing goes live already right.
- **Rationale**: whichever lands first must leave FR-012 true (spec *Assumptions*); Writing's open branch
  `005-writing-slice1b` touches none of the shared header files and updates from `main`.
- **Alternatives considered**: leaving Writing's move to the Writing workstream (two PRs touching the same
  header contract, and a window where Writing's links sit in the site header).

### R3. One build PR, built in task groups

- **Decision**: one PR after this plan: the header on every page, Running's tab row and Writing's move together.
  Implement subagents build it in four task groups of about 5 to 8 tasks each, each ending with a short
  hand-back (plan.md *How the build divides*).
- **Rationale**: the three parts share Base and the nav components; split PRs would each leave the site in a
  half state (a site menu above Running's menu in the header = two levels of header links).

## Technical choices

### R4. Where the site menu is defined, and how every page gets it

- **Decision**: one definition, `siteMenu({ cvListed, writingLive })` in **`src/home/site-menu.ts`** (the site's
  composition root, the one area allowed to read each section's `home/` entry). The home integration
  (`src/home/integration.ts`), which already reads `cvHomeSettings(root).listed` and `writingHome(root).live`
  at config time, computes the build's menu in `astro:config:setup` and provides it to every page as a Vite
  virtual module, **`virtual:site-menu`** (`updateConfig({ vite: { plugins: [...] } })`). `Base.astro` imports
  it and renders the menu; a `menu` prop on Base overrides it for previews and tests (a Writing-live preview).
  `HomePage.astro` stops building its own list and passes `siteMenu({ cvListed: hero.listed, writingLive:
  writing.live })`, so the home previews keep varying the menu through the same function.
- **Rationale**: `scripts/check-boundaries.ts` forbids shared plumbing (Base) importing a section and a section
  importing another or `src/home/`; the CV's `listed` and Writing's `live` live in two different sections, so
  neither Base nor any section can compute the menu itself. The composition root supplies it to shared
  plumbing by injection, so the dependency points the allowed way, and a section's link appears or goes on every
  page at once (FR-002). Adding a section stays one change in `src/home/` (Principle VII). The type
  (`NavItem`) stays in `src/shared/layout/`; a declaration file there types the virtual module.
- **Alternatives considered**:
  - *Base imports the CV's and Writing's home entries*: a shared-to-section import, refused by
    `check-boundaries`.
  - *Every page passes the menu to Base*: Running's and the CV's pages can't know Writing's state, nor
    Running the CV's, without a cross-section import; and eight callers would each have to get it right.
  - *`src/middleware.ts` setting `Astro.locals.siteMenu`*: works for prerendered pages, but adds a per-request
    hook and puts the menu further from Base; container tests would have to pass `locals` every time.
  - *`vite.define` of a JSON global*: the same mechanism with no module to type or import; the virtual module
    reads as an import in Base and can be checked.
- **To verify in the first task group**: that Vitest's `getViteConfig` runs the integration's
  `astro:config:setup`, so container tests resolve `virtual:site-menu`. If it doesn't, `vitest.config.ts` adds
  the same plugin (exported from `src/home/site-menu.ts`). A unit test asserts the module equals
  `siteMenu()` over the repo's flags.

### R5. Marking the section the visitor is in

- **Decision**: Base takes `section?: string`, the site-menu href of the section the page belongs to; the
  section's own layout sets it (`SectionLayout` `/running/`, `CvPage` `/cv/`, Writing's three pages
  `/writing/`). The menu marks a link `aria-current="page"` when it is the page itself (path equals href: the
  CV, Running's landing page, Writing's list) and `aria-current="true"` when it is the page's section; the home,
  stub and 404 pages pass nothing, so nothing is marked (FR-003). This is `Nav.astro`'s rule today (`current`).
- **Rationale**: explicit, and it works in test previews too (`/writing-preview/<state>/...` marks Writing).
- **Alternatives considered**: deriving the section from the URL prefix (no wiring, but previews under
  `/race-preview/`, `/cv-preview/`, `/writing-preview/` would mark nothing, and a URL rule is a second
  mechanism hidden in shared code).

### R6. The components and their accessible names

- **Decision**:
  - **New `src/shared/layout/SiteMenu.astro`**: `<nav aria-label="Site">`, a list of links, no script (FR-008),
    one line that never swipes. Rendered by Base in the header after the site name; Base's `nav` slot goes.
  - **`Nav.astro` becomes `src/shared/layout/SectionNav.astro`** (renamed, evolved): the tab row inside the
    page, labelled by the caller, keeping today's phone behaviour (one line, sideways scroll on its own, fade,
    `scroll-padding-inline`, the inline script scrolling the marked tab into view) and gaining the mock-up's
    tab look (R8). A `swipe` prop (default `true`) leaves out the script and the scrolling for a row that never
    needs it.
  - **Running**: `SectionLayout` renders `SectionNav label="Running"` after the page header (heading and Garmin
    line) and before "Last updated".
  - **Writing**: `WritingNav` keeps computing its two items and marks and renders `SectionNav label="Writing"
    swipe={false}` (no client script on a Writing page, spec 005 FR-006): on the list and the strand's
    introduction straight after the `<h1>`, on a brief after its dateline, before the lede.
  - **Names**: "Site" for the menu, "Running" and "Writing" for the rows (today's names, so existing locators
    hold); distinct from the in-page navigations that stay ("Chapters", "Briefs", "Where you are in the
    timeline", Training's year links) (FR-004, FR-015).
- **Rationale**: the site menu and the tab row differ in behaviour (no script vs a scroll script) and place;
  splitting them keeps the menu script-free by construction. One row component gives Running and Writing the
  same in-page look, and the rename says what the component now is.
- **Alternatives considered**: one `Nav` for both with a `variant` prop (the menu would carry the scroll script's
  markup path and the phone bleed rules it must never use); keeping `WritingNav` with its own styles (two tab
  looks for one idea); `role="tablist"` (wrong: these are links to pages, FR-010).

### R7. The header at 320 px, and Donate's first screen

- **Decision**: the header's row (`.site-header .wrap`) is a wrapping flex row, `justify-content:
  space-between`, name first. The menu's list never wraps (`flex-wrap: nowrap`), so it moves as a whole: on
  one line beside the name when it fits, otherwise onto its own line under the name, at the start (FR-005).
  From 22.5rem the gaps are today's (`--space-5` between name and menu, `--space-4` between links); below
  22.5rem both are `--space-3`, which kept the mock-up's two links on one line at 320 px in Running's font.
  With three links the menu falls to its own line by the same rule, with no breakpoint naming a count. By the
  mock-up's widths (name about 174 px, two links about 95 px, Writing about 73 px more) that happens below
  about 400 px, so at 360 px too, not only at 320 px as the spec's example says; the rule is FR-005's own
  ("whenever they fit"), and plan.md tells the owner.
  - **Owner, 17 Dec (option A, after group 2's T012 measurement):** CI's font (DejaVu Sans) made the name
    208 px against 175 px on Windows, so `--space-3` and even `--space-2` gaps below 22.5rem didn't fit at
    320 px, nor today's gaps at 360 px. Both header gaps are `--space-2` below 48rem (today's from 48rem), and
    the name is 1rem below 22.5rem only (unchanged from 360 px). The menu's links lose their block padding
    (the 24 px line is the target), so the header is no taller than the name's line.
  - **Donate**: the header loses its second line on phones (Running's menu) and the page gains the tab row, so
    the budget is that the one-line header plus the tab row are no taller than today's header with its menu
    line. `landing.spec.ts`'s guard (360 x 640, 24 px to spare, "don't loosen it") stays as it is; a new test
    holds Donate within 360 x 780 and 320 x 780 with two links and with a third link added to the menu in the
    page (the testing tips' "measure with X shown and hidden"), and asserts the third link moves Donate by at
    most the menu's own line. The tab row's block padding is 2 px with a `--space-1` bottom margin (owner, 17 Dec),
    which, with the menu links' padding gone, leaves Donate 3 px higher than before; `--space-2` would have cost about 12 px.
- **Rationale**: a natural wrap degrades safely on any font (no overflow, ever); only the spacing is tuned.
- **Alternatives considered**: a media query that forces the menu to its own line below 22.5rem (wrong for two
  links, which fit); shrinking the name on small phones (a visible change the mock-up didn't show; held back as
  the last resort, R7 risk in plan.md); letting the menu's list wrap (a link alone on a line).

### R8. The look, forced colours and print

- **Decision**:
  - **Site menu** (mock-up): links in the secondary text colour, the current one in the text colour, bold,
    underlined in the accent (today's `Nav` mark). Each page's theme tokens style it (FR-007).
  - **Tab row** (mock-up): a thin rule (`--color-border`) under the whole row, edge to edge on a phone; the
    current tab bold in the text colour with an accent bar under it drawn as a **border** on the link, which
    overlaps the rule. Targets at least 24 x 24 px; `--space-2` block padding, trimmed if the Donate budget
    (R7) needs it.
  - **Forced colours**: every mark is a border, an underline or bold, all of which survive forced colours (as
    system colours); no mark relies on colour or `box-shadow`. A forced-colours e2e check asserts the current
    tab's bar and the menu's underline are drawn.
  - **Print**: `SiteMenu` hides itself under `@media print`, so no printed page (the CV above all) gains it; the
    site name stays as today. The CV's print and PDFs are otherwise unchanged.
- **Alternatives considered**: `box-shadow` or a background bar (dropped by forced colours); a CV-only print
  rule in `cv.css` (the menu is no use on any printed page).

### R9. Testing: what runs where

- **Unit (Vitest)**: `siteMenu()` over the four flag states (order, hrefs, CV and Writing present only when
  set); the virtual module equals `siteMenu()` over the repo's flags; `SiteMenu` and `SectionNav` marks
  (`page`, `true`, none) and `swipe={false}` emitting no `<script>`; Base renders exactly one `banner` holding the
  name and the "Site" nav and no other nav; updated: `tests/unit/shell-components.test.ts` (the nav moves into
  `main`), `tests/unit/landing.test.ts` (the "Running" nav markup), `tests/unit/writing/page.test.ts` (Writing's
  nav inside the page). `check-boundaries` passes unchanged.
- **E2E, both projects (`mobile-360`, `desktop`)**: a new `tests/e2e/site-menu.spec.ts` over every page type
  (home, CV, each Running area from the menu, a run, a race, a story chapter, 404, a Writing-live preview):
  one banner, the menu's items taken from the repo's data (testing tips: absence checks follow the data), the
  marks, no section links in the banner, CV and Running one tap away (SC-001 to SC-003); the tab row's place
  (after the heading block, before "Last updated") and marks. Desktop-only assertions: name left and menu
  right on one line; all seven tabs without swiping.
- **Phone only** (set inside the test with `setViewportSize`, as `menu.spec.ts` does): 320 px two links on one
  line in Running's and the CV's themes; three links (added in the page) on their own line, all visible; no
  sideways scroll at 320 px on every page type in light and dark (SC-004); Donate at 360 x 780 and 320 x 780
  with two and three links (SC-006); the tab row's scroll, fade, keyboard and scripts-off checks.
- **Changed e2e/a11y**: `tests/e2e/menu.spec.ts` (now the tab row: same locator, plus "not in the banner";
  its 320/360 one-line and scroll checks hold); `tests/e2e/landing.spec.ts` (the Donate tests; the unscoped
  `getByRole('link', { name: 'Running' })` click now matches the menu too: scope it); `tests/e2e/home.spec.ts`
  (the "Site" nav is built by `siteMenu`); `tests/e2e/writing.spec.ts` (the "Writing" nav in `main`);
  `tests/e2e/story-launch.spec.ts`'s `<nav aria-label="Running"` match still holds; `tests/a11y/*` axe sweeps
  pick up the new markup in light and dark, with a forced-colours mark check and a print-media check (the menu
  hidden) added to `tests/a11y/shell.spec.ts`. Viewport-independent sweeps stay pinned to one project.
- **CI**: `tests.yml` runs Vitest and the full Playwright suite on any `src/` or `tests/` change, so the build
  runs locally only the specs for the files it touches; the full run is CI's (testing tips).
- **Fonts**: the 320 px one-line and Donate checks depend on the font. Before writing the CSS, the build
  measures the header and tab row on the built site with DejaVu Sans (CI's Linux) and Roboto (Android)
  injected (testing tips), and the tests assert geometry, not pixel positions.

### R10. Housekeeping in the build PR

- **BACKLOG.md**: the item "The Running menu wraps on a phone" is resolved by this spec (the menu leaves the
  header; the tab row is one swiping line) and is removed in the build PR.
- **Writing's workstream** is told before this plan merges that `WritingNav` and its three callers change on
  `main` (the HQ session relays it; spec *Assumptions*).
- **`dist/` comparison**: every page's HTML changes (the header), so the build compares `dist/`'s file list and
  computed styles with `main` (astro tips: chunk renames, CSS moving between inline and file), checking that only
  the header and the tab row differ (SC-009).

---

description: "Task list for the Home Page (006-home-page)"
---

# Tasks: Home Page

**Input**: Design documents from `/specs/006-home-page/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (README, routes, home-text,
section-entries, guards), quickstart.md

**Tests**: Test tasks ARE included. The constitution (Principle II(a)) and plan.md's constitution check
require contract coverage by graduation, and the spec's success criteria are checked by test (SC-003 to
SC-008). Tests are written **alongside or straight after** the code they cover; test-first is NOT
required. Suites run locally for the touched files (`/pr-ready`) and in full on every PR through the
path-filtered `tests.yml` jobs.

**Privacy (applies to every task)**: the repository is public. Slices 1 and 2 use made-up text only: the
previews' CV exports, Running trees, Writing trees and home text are generated from a fixed seed, and no
task in them reads the owner's private files. The private-terms list is never committed, printed, quoted
in a message or put in an artifact (contracts/guards.md). The family-admin app is named only as "a
family-admin app" (FR-016). Real words come in slice 3, and only as the owner approves them (FR-017).

**Owner decisions reflected here (13 Dec, two in-chat question rounds on research.md; DECISIONS.md)**, all
on the recommended option:

1. **Read my CV** and LinkedIn straight under the headline, before the pitch (research.md R11, layout B)
   (T029).
2. The same header on every page, the site name included (R12). **Show-and-confirm in T046**: the name
   shows twice in the home page's first screen; the PR's screenshots show it, and he keeps it or drops the
   header's name on this page only.
3. The private terms reach CI as the `PRIVATE_TERMS` Actions secret, set by the agent (R8) (T012, T013).
4. His pre-launch review from the PR's screenshots and a local preview on his phone (R2) (T051, T052).
5. The Writing door in Writing's own approved words (R5) (T037).
6. Donate only while the campaign is open; one "Last updated" line, the runs' (spec US2.4, US2.6) (T032).
7. SC-007 follows FR-023: no script beyond the shared menu's inline one (T043).

**Technical decisions made while writing these tasks (14 Dec; DECISIONS.md)**:

8. **The go-live switch injects `/` rather than branching inside `src/pages/index.astro`** (research.md R2,
   amended). Astro ships the styles of every component a page imports, rendered or not (the astro tips: "a
   `<style>` in a newly imported component reordered a page's inlined CSS even though the component wasn't
   rendered"), so a branching `index.astro` would change the stub's CSS while unlisted, against
   quickstart.md §3's byte-for-byte stub. The home integration injects `/` and `/og/site.png` from either
   the stub's files or the new page's, by `listed`, as Running injects its own routes (T028).
9. **The text file and the guards move into slice 1** (plan.md suggested them in slice 2), so slice 1 is
   "files and checks", nothing visible, as spec 004's was, and slice 2 is the page and its previews.
10. **`RunningDoor` gains a `store` prop** (contracts/section-entries.md): Running's loaders take a
    `RunningStore`, and the previews and tests pass a made-up one, as `fundraising-preview` does (T034).

**A show-and-confirm task** means: that slice's PR shows the owner the thing itself (preview screenshots at
phone width and on a desktop, light and dark, plus the exact local steps:
`$env:SHELL_PREVIEW='1'; npm run build; npx astro preview`, then the named
`http://localhost:4321/home-preview/<state>/` address and what to look at). The PR carries a checkbox asking
him to keep the pick or change it. **If he changes it, the change is made on that slice's branch before it
merges.** Either way the pick is recorded in `DECISIONS.md`. A box left unanswered at merge is asked at the
next session's start.

**Organization**: each slice is one PR and one session. Slice 1 is Phases 1 and 2; slice 2 is Phases 3 to 7
(the user stories in previews); slice 3 is Phase 8 (the words); slice 4 is Phase 9 (go-live, with spec 004's
T118). Owner steps are marked **(owner, guided by the agent)**. Trigger-based work is under *Standing
follow-ups*, written into `PROJECT_MEMORY.md`'s *Next session* block so nothing depends on the owner
remembering.

**Task IDs** are this feature's own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: Which user story the task serves (US1 to US5, as in spec.md)
- **(owner, guided by the agent)** marks a task that needs the owner

## Path Conventions (from plan.md)

- The home page: `src/home/` (the site's composition root, its own area in `check-boundaries`); its routes in
  `src/home/routes/`, injected by `src/home/integration.ts`. `src/pages/index.astro` and
  `src/pages/og/site.png.ts` move there (decision 8)
- Each section's entry for the home page: `src/sections/<x>/home/`
- Shared plumbing lifted here: `src/shared/format/canonical-json.ts`, `src/shared/design/professional.css`,
  `src/shared/privacy/private-terms.ts`
- Data: `data/home/page.yaml` (slice 3), later `data/home/headshot.jpg`; schema `schemas/home/page.schema.json`,
  fixtures `schemas/fixtures/home/page/{valid,invalid}/`
- Scripts run as `node scripts/<name>.ts` (Node's type stripping, erasable syntax only)
- Tests: `tests/{unit,contract,e2e,a11y}/`; previews `tests/fixtures/home-preview/`
- No Python change. pytest runs whenever `schemas/` changes and validates the new fixtures too

## Slices, phases and stories

| Phase | Slice and PR | User story (spec.md) | Needs the owner? |
|---|---|---|---|
| 1 Setup | Slice 1: files and checks (PR 1) | None | No |
| 2 Foundational | Slice 1 (PR 1, continued) | None (blocks all; FR-016 to FR-018's checks) | No |
| 3 | Slice 2: the page in previews (PR 2) | US1 A recruiter reaches the CV; US5's switch | Screenshots |
| 4 | Slice 2 (continued) | US2 A supporter sees the running | Screenshots |
| 5 | Slice 2 (continued) | US3 A reader finds Writing | Screenshots |
| 6 | Slice 2 (continued) | US4 What he's building, what's next | Screenshots |
| 7 Polish | Slice 2 (continued) | Cross-cutting | **Confirm decision 2** |
| 8 | Slice 3: the words (PR 3) | US1 to US4's text | **Yes**: question rounds, phone review |
| 9 | Slice 4: go-live (PR 4, spec 004's T118) | US5 Go-live day | **Yes**: the day is his |

Slices 1 to 3 change nothing a visitor sees: while `data/cv/page.yaml` has `listed: false`, deploy builds
serve today's stub at `/`, and the new page exists only in `SHELL_PREVIEW=1` builds.

## The PR routine (every phase that raises a PR)

Referred to below as **the PR routine**:

1. `git fetch`, branch from `origin/main` (`006-home-<slice>`), and load the house-process topic skills the
   phase needs (`speckit-house-process-tips-<topic>`: astro, testing, ui-accessibility, privacy-pipelines,
   secrets and github-actions in slice 1, share-images in slice 2, owner-content in slice 3, docs for any
   README). Before slice 2, check spec 005's open branches for `src/pages/index.astro` (FR-025).
2. Commit, then `/pr-ready` (in the background): the private-term search, the touched files' tests and the
   `dist/` comparison.
3. **`dist/` against `main`** in a deploy build. Expected: byte-identical in slices 1 to 3 (the stub is
   served), apart from slice 1's explained CSS chunk moves (T008). Explain any difference in the PR; an
   unexplained one is checked in the built pages before the PR is called ready.
4. **UI slices**: `/pr-screenshots` of the phase's named preview states at phone width and on a desktop,
   light and dark; read every image before publishing.
5. **Privacy pass before pushing**: read every new or changed file in full; made-up text only before slice
   3; no private term (the search in step 2), no family detail, nothing from the owner's private files.
6. **The PR body**: a *How to view it* section (the phase header's text: the screenshots and the exact local
   steps to open the previews), what isn't built yet, and a checkbox for anything the owner must confirm,
   each with its recommended option. Say plainly that nothing changes on the live site (until slice 4).
7. `/pr-ready --no-dist` again after `gh pr create`, until every PR check is green, not just the required
   ones; then tell the owner it's ready.
8. After the merge, `/after-merge <pr>`.
9. Update *Next session* in `PROJECT_MEMORY.md` and `DECISIONS.md`, count tasks done by hand in
   `process/skill-candidates.yaml`, and tell the owner it's a good point for a new session.

---

## Phase 1: Setup (slice 1: files and checks, PR 1)

**Purpose**: Make `src/home/` an area of its own and register `data/home/` with the repo's shared tooling,
so Phase 2's files and checks have somewhere to live.

**Goes live / How to view it / Needs the owner**: see Phase 2 (one PR for both phases).

- [x] T001 [P] In `scripts/check-boundaries.ts`, add the `home` area (contracts/section-entries.md *The boundary rule*): `src/home/**` may import `src/home/**`, `src/shared/**` and `src/sections/<x>/home/**` for any section; nothing outside `src/home/` may import it; a section's `home/` folder is still that section's (its own section and `src/shared/` only). Extend `tests/unit/check-boundaries.test.ts` with each row, allowed and refused
- [x] T002 [P] Create `src/home/schemas.ts` exporting `HOME_SCHEMAS = ['home/page'] as const`, and add the home area to `SECTIONS` in `scripts/gen-types.ts` with `outDir: 'src/home/generated'`, gitignored beside the sections' `generated/` folders (the `owner-data-file` skill's *A whole new section* list)
- [x] T003 [P] Add the home area to `SECTIONS` in `scripts/validate-data.ts` (checking `data/home/page.yaml` only when it exists), to the names in `tests/contract/schemas.test.ts`, and to `copySite` in `tests/helpers/scratch-site.ts` (copy `data/home/` when it exists); extend `tests/unit/scratch-site.test.ts` for both cases
- [x] T004 [P] In `.github/workflows/tests.yml`, add `src/home/`, `data/home/` and `schemas/home/` to the `vitest` and `playwright` filters (a data-only change to `data/home/` in slice 3 must run Playwright), and add `data/home/** text eol=lf` and the previews' `tests/fixtures/home-preview/**/data/** text eol=lf` to `.gitattributes`

---

## Phase 2: Foundational (slice 1: files and checks, PR 1)

**Purpose**: The shared pieces the home page needs lifted out of the sections, the private-terms list in CI,
the home text's schema, loader and approval, and every build refusal (FR-016 to FR-018, SC-005). Every user
story needs it.

**Goes live**: nothing visible. The gate gains the private-terms input; `validate-data` and the build's first
hook gain the home text's checks, which do nothing while `data/home/` doesn't exist.

**How to view it**: nothing to view. The PR lists the refused cases (quickstart.md §2's table) with their
messages, the `dist/` comparison (identical apart from T008's explained chunk moves) and the secret's name
and date (never its value).

**Needs the owner**: no (PR review only; he approved the secret on 13 Dec).

**Critical**: no user story work can begin until this phase is complete.

### 2a. Shared pieces lifted from the sections

- [x] T005 [P] Move `canonicalJson` and `sha256Hex` from `src/sections/cv/domain/hashes.ts` to `src/shared/format/canonical-json.ts`, with their tests (`tests/unit/canonical-json.test.ts`); `hashes.ts` imports them from there and re-exports nothing new. The CV's own hash tests pass unchanged and `npm run validate-data` passes over the real `data/cv/` (every stored hash still matches)
- [x] T006 Create `src/shared/design/professional.css` with `.theme-professional`: the ten base colour tokens in light and dark, `--font-sans`, the display font variable and `--weight-bold`, lifted from `.theme-cv` in `src/sections/cv/styles/cv.css` (research.md R6). The CV's and Writing's pages put both classes on `<body>` (`theme="theme-professional theme-cv"`, `theme="theme-professional theme-writing"`); `.theme-cv` keeps only what is the CV's own (its lane colours), and `.theme-writing` loses its copied tokens. The font variables keep their names (`--font-cv-display`, `--font-cv-text`)
- [x] T007 Add the professional theme's colour pairs to `tests/unit/design-tokens.test.ts` (WCAG 2.2 AA, light and dark), retire the copy check `tests/unit/writing/tokens.test.ts`, and remove the *Lift the professional design tokens* item from `BACKLOG.md`
- [x] T008 Prove T006 changed nothing a reader sees (the `section-page` skill's comparison): build `main` and the branch with `SHELL_PREVIEW=1`, and compare `/cv-preview/<state>/` and `/writing-preview/<state>/` pages' computed styles (every element, light and dark) and `dist/`'s file list; then a deploy build's `dist/`. A renamed or moved CSS chunk is explained in the PR (the astro tips); a changed computed style is a fault
- [x] T009 [P] Extract the stale notice's markup and sentence from `src/sections/running/components/LastUpdated.astro` into a script-free `src/sections/running/components/StaleNotice.astro`, used by `LastUpdated.astro` (and by `FundraisingUpdated.astro` if it renders the same notice) (research.md R4). Running's pages in a deploy build's `dist/` are byte-identical before and after

### 2b. The private terms (contracts/guards.md; FR-016; owner, 13 Dec)

- [x] T010 [P] Create `src/shared/privacy/private-terms.ts`: `readPrivateTerms()` returns the list from the `PRIVATE_TERMS` variable (one term per line), else from the file named by `PRIVATE_TERMS_FILE` (default `C:\temp\private-terms.txt`), else `undefined`, with which source it used; `findPrivateTerms(text, terms)` matches case-insensitively on word boundaries and returns positions, never the term. Unit tests over made-up terms, with a sentinel test that no message or return value contains a term
- [x] T011 [P] Move `scripts/process/pr-ready.ts`'s term reading onto `readPrivateTerms()` (same behaviour and messages), so the three readers (pr-ready, the home guard, `scan-privacy`) read the list alike
- [x] T012 In `.github/actions/gate/action.yml`, add a `private-terms` input, passed as the `PRIVATE_TERMS` environment variable to the build and `scan-privacy` steps only, and a `PRIVATE_TERMS_REQUIRED` variable set from the existing `live-freshness` input (a build that will be deployed). `gate.yml` and `refresh.yml` fill the input from `${{ secrets.PRIVATE_TERMS }}`. A required list that's missing fails with `private terms: no list (PRIVATE_TERMS or C:\temp\private-terms.txt): a deploy build needs one`; otherwise a missing list warns and the build carries on
- [x] T013 Before the slice's PR merges (or `main`'s next deploy fails by T012's rule): `gh secret set PRIVATE_TERMS < C:\temp\private-terms.txt` (the owner said yes, 13 Dec), then `gh secret list` to confirm the name and date, never the value. Record it in `DECISIONS.md`, with the rule that the agent sets it again whenever it adds a term to the file

### 2c. The home text: schema, loader and approval (contracts/home-text.md)

- [x] T014 [P] Create `schemas/home/page.schema.json` (`HomePage`), draft 2020-12, `additionalProperties: false` on every object, an `x-error` on each rule that never quotes the value, with every field of `data-model.md` *Home text*: `Home text.title`, `Home text.description`, `Home text.share_alt`, `Home text.hero` (`cv_label`, `linkedin_label`), `Home text.running` and `Home text.writing` (`heading`, `link_label`), `Home text.building` and `Home text.coming` (each a `List`: `List.title`, `List.items` 1 to 5), `List item.id`, `List item.text`, `List item.link` (a site path, `/` at each end, no outside address), `List item.until` (a date or `writing-live`), optional `Home text.photo` (`file`, `alt`) and required `Home text.approved` (`date`, `sha256`). Give every `$defs` entry a `title`. Fixtures in `schemas/fixtures/home/page/valid/` (the contract's example, with and without a photo) and `invalid/` (one file per rule: an unknown key, a 61-character title, six items, `until: someday`, an outside link, a missing `approved`, and the rest)
- [x] T015 Create `src/home/text.ts`: `homeSha256(text, photoBytes?)` (the canonical JSON of every field but `approved`, with `photo.bytes` added when there's a photo; data-model.md *The approval hash*) and `loadHomeText(root)` through `src/shared/storage`'s `SchemaSet`, returning `undefined` when there's no file and refusing, with the messages of contracts/home-text.md *Loading and refusal*: a schema failure (file, list, item, field), a hash that doesn't match (`... the text has changed since the owner approved it on <date>: the owner must approve it again`), `photo.file` missing, or any other file in `data/home/`. Unit tests in `tests/unit/home/text.test.ts` with a sentinel word planted in every text field that no message may contain
- [x] T016 Add `--home [--date=YYYY-MM-DD]` to `scripts/approve-story.ts`: writes `approved.date` and `approved.sha256` into `data/home/page.yaml` with `parseDocument` (comments kept), re-reads the file to check, and prints the date and hash only. Tests in the script's existing test file over a scratch folder
- [x] T017 `scripts/validate-data.ts` checks `data/home/page.yaml` when present: `loadHomeText`, then the job-seeking and private-terms guards (T018, T010; a missing list warns here). So text waiting for go-live is proven on every PR while the stub is served

### 2d. The build's refusals (contracts/guards.md)

- [x] T018 [P] Create `src/home/guards/job-seeking.ts` with the committed phrase list ("open to work", "looking for work", "available for work", "seeking a new role", "available for hire" and their close forms), matched case-insensitively on words, and `checkHomeText(text, terms?)` reporting each hit as `data/home/page.yaml  <list>.<id>  field <f>: says the owner is looking for work (FR-018)` or `... holds a private term (FR-016)`, never the text or term. Tests in `tests/unit/home/guards.test.ts`
- [x] T019 [P] Create `src/home/guards/links.ts`: `checkLinks(text, published)` refuses a list item's `link` the build won't publish, with `published(path)` given by the caller (`/cv/` only while listed; `/writing/` only while Writing is live, wired in T039), as `... field link: points at a page this build doesn't publish`. Tests beside T018's
- [x] T020 Create `src/home/integration.ts` and add it to `astro.config.mjs`'s integrations: at `astro:config:setup` it reads `listed` through `cvSettings()` (`src/sections/cv/unlisted.ts`); at `astro:build:start`, when listed, it loads the text (none: stop, the new page can't render without its words), then runs T018's and T019's guards and the private terms (by T012's rule when there's no list) over every field and over the share image's text (the name and the CV's headline: contracts/guards.md). A refusal stops the build before `dist/` is emptied (the astro tips). While unlisted it does nothing; `validate-data` still checks the file
- [x] T021 [P] Extend `scripts/scan-privacy.ts`: job-seeking phrases and private terms over `dist/index.html`, reported by file and line, redacted as it does for the CV and Writing; the home area's redaction pattern (the `owner-data-file` skill's list). Tests in its existing test file
- [x] T022 The refusal drills (SC-005) in `tests/e2e/home-guards.spec.ts`, each planted alone in a scratch copy (`tests/helpers/scratch-site.ts`) with `listed: true` and a made-up approved `data/home/page.yaml`: one character of an item changed; "open to work" in an item; a made-up private term (with `PRIVATE_TERMS` set for the test); `link: /writing/` with Writing absent; a stray `data/home/notes.txt`. Each stops `validate-data` and the build with its message and leaves `dist/` as it was; with no list and `PRIVATE_TERMS_REQUIRED=1` the build fails, without it warns
- [ ] T023 Raise slice 1's PR by the PR routine (T013 done first). *How to view it*: nothing to view; the refusals' messages, the comparison and the secret's name and date are in the body

**Checkpoint**: the home area, its text file and every refusal exist and are tested; nothing a visitor sees has
changed.

---

## Phase 3: User Stories 1 and 5 - A recruiter reaches the CV; the switch (slice 2: the page in previews, PR 2) (Priority: P1) 🎯 MVP

**Goal**: The header and the hero, served at `/` only when the CV is listed, seen meanwhile in previews.

**Independent Test**: In previews at 320, 360, 375 and 390 px and on a desktop, the name, headline, the
header's "CV" and **Read my CV** are on the first screen; one tap reaches `/cv/`; the headline and pitch equal
the CV's for the same export. Built each way, unlisted serves the stub byte for byte and links nowhere to `/cv/`.

**Goes live (slice 2's Phases 3 to 7, one PR)**: nothing. Deploy builds still serve the stub.

**How to view it**: the PR's screenshots, and locally `$env:SHELL_PREVIEW='1'; npm run build; npx astro
preview`, then `http://localhost:4321/home-preview/typical/` (and the other states named in each phase).

**Needs the owner**: screenshots in the PR; decision 2 to confirm (T046).

- [X] T024 [P] [US1] Create `src/sections/cv/home/hero.ts`: `homeHero(store?)` returning `HomeHero` (contracts/section-entries.md: `name`, `headline`, `pitch`, `linkedin`, `listed`) built on `loadCv()`, `undefined` without a CV, throwing as `CvStore` does for an unapproved item (FR-006; data-model.md *Hero view*). Tests in `tests/unit/cv-home.test.ts`: equal to the CV page's values for each `tests/fixtures/cv-export/` export (SC-004), no CV, an unapproved pitch
- [X] T025 [US1] Create `src/home/HomePage.astro` and `src/home/Hero.astro` (contracts/routes.md *The new page*): `Base` with `theme="theme-professional"`, the approved title, description, `/og/site.png` and `share_alt`; `<Font cssVariable="--font-cv-display" preload />` and `--font-cv-text`; the shared header with `Nav` labelled "Site" ("CV" while listed, "Running", "Writing" by a prop wired in T039), on one line at 320 px (FR-004); the hero in layout B: the photo when given (`Picture`, AVIF and WebP with a JPEG fallback, 1x and 2x, eager, width and height set, its `alt`), the name as the only `<h1>`, the headline, **Read my CV** (primary) and LinkedIn (secondary, only with `linkedin`), then the pitch's paragraphs (FR-006 to FR-008). HomePage takes everything as props (hero, text, Writing's state, a Running store, `today`, `now`) so previews and tests can pass made-up ones
- [X] T026 [US1] Add `font: 'display'` (Space Grotesk 700 read from its `@fontsource` package, as `src/sections/cv/og/card.ts` does) and the professional colours to `src/shared/og/render.ts`, with a case in `tests/unit/og.test.ts`; create `src/home/card.ts` (the name as title, the CV's headline as subtitle, no photo; research.md R9). Open the rendered PNG and look at it before trusting it (the share-images tips)
- [X] T027 [US1] Create the previews (the `preview-state` skill): `tests/fixtures/home-preview/generate.ts` (fixed seed; per state a made-up CV export imported through the real `import-cv`, a made-up Running tree, a made-up Writing tree and a made-up `data/home/page.yaml` approved with `homeSha256`; a photo state's gradient with planted GPS and device EXIF written through `scripts/lib/photo.ts`), `store.ts` (`PREVIEW_STATES`, `PREVIEW_TODAY`, `PREVIEW_NOW`; no `import.meta.glob`), `[state].astro` rendering `HomePage` and `og.ts`; add `/home-preview/[state]` and `/og/home-preview-[state].png` to `shellPreview` in `astro.config.mjs` and its comment. This phase's states: `typical`, `no-photo`, `no-linkedin`, `long`. Commit the generated output
- [X] T028 [US5] The switch (decision 8; research.md R2 as amended; contracts/routes.md): move today's stub, unchanged, to `src/home/routes/stub.astro` and its card to `src/home/routes/stub-card.ts`; add `src/home/routes/index.astro` (renders `HomePage` over the real stores) and `src/home/routes/card.ts`; delete `src/pages/index.astro` and `src/pages/og/site.png.ts`; the home integration injects `/` and `/og/site.png` from the stub's files while unlisted (or with no CV) and from the new page's when listed. A deploy build's `dist/` is byte-identical to `main`'s (the reason for the change), or each difference is a renamed chunk, explained in the PR. If spec 005's Writing line has reached the stub on `main` first, it moves with it (FR-025; T040)
- [X] T029 [US1] `tests/e2e/home.spec.ts`, hero part: one `<h1>`; the headline and pitch equal the state's CV export word for word (SC-004); LinkedIn only in states with it; no photo box in `no-photo`; at 320 x 568, 360 x 640, 375 x 667 and 390 x 844 the name, headline, the header's "CV" and **Read my CV** are in view with and without the photo (SC-001; research.md R11 measured 230 px or more to spare); no sideways scroll from 320 to 1920 px; `long` wraps without overflow
- [X] T030 [US5] Extend `tests/e2e/cv-launch.spec.ts` with the switch both ways over a scratch copy (SC-006): unlisted, `/` is the stub (its heading and line, no `theme-professional`, no header menu) and no file in `dist/` links `/cv/` (the byte-for-byte comparison with `main` is the PR routine's, T028); listed (with a made-up approved `data/home/page.yaml`), `/` has the header's "CV" and **Read my CV** to `/cv/`, `/og/site.png` is the new card, and spec 004's listed checks pass
- [X] T031 [P] [US1] `tests/a11y/home.spec.ts` over this phase's states: axe in light and dark, forced colours, scripts off, visible focus, distinct link names (FR-022)

**Checkpoint**: the hero works in previews, and the switch is proven both ways.

---

## Phase 4: User Story 2 - A supporter sees how the running is going (slice 2, PR 2) (Priority: P2)

**Goal**: Running's door, a script-free live panel built from Running's own loaders and words.

**Independent Test**: Over fixed data with the day pinned, every figure in the door equals Running's own for the
same data; each source removed in turn still builds and shows what's left.

- [X] T032 [US2] Create `src/sections/running/home/RunningDoor.astro` (contracts/section-entries.md; data-model.md *Running door*): root with `theme-running` (Running's warm tokens from its `styles/theme.css` stop at the door's edge); the focus race and `countdownText(focus.days)` from `loadLanding(today, store)`; `FundraisingFigures` with `donateFirst` over the focus race's campaign (Donate only while open, the final total once finished: FR-012); the latest run's date, distance and pace formatted as `RunCard` does (date only); one "Last updated" line, `formatDate(buildFreshness(store).lastSuccessAt)`; `StaleNotice` when the runs' last success or an open campaign's last read (`isStale`) is older than `stale_after_hours` at `now` (FR-011); the link to `/running/` with the approved label. Props: `heading`, `linkLabel`, `today`, `now`, `store` (decision 10). Its rendered output holds no `<script>` (FR-023)
- [X] T033 [US2] `tests/unit/running-home.test.ts` with the Astro container (as `tests/unit/landing.test.ts`), only `Date` faked: over fixed data each figure equals what `loadLanding`, `loadFundraising` and `buildFreshness` give for the pinned day (SC-003); over the real `data/running/`, the same; with fundraising, runs, freshness and the focus race removed in turn, the door renders what's left and no empty box (SC-008); the finished, exceeded (bar full, real figures) and stale cases
- [X] T034 [US2] Wire the door into `HomePage.astro` (full width while Writing isn't live), and append the states `no-fundraising`, `no-runs`, `no-running`, `stale`, `stale-figures`, `race-day`, `after-race`, `finished` and `exceeded` to `tests/fixtures/home-preview/generate.ts`, each from a seed of its own after the existing ones (the `preview-state` skill), checking `git diff --stat` shows only the new states. Add `store` to contracts/section-entries.md's Props in the same commit
- [X] T035 [US2] `tests/e2e/home.spec.ts`, door part: in each state the expected figures and words; Donate to the campaign's page only while open; the notice in `stale` and `stale-figures`; heading and link only in `no-running`; and `tests/a11y/home.spec.ts` over these states, the figures readable in words ("£250 raised of £1,000", "3 supporters") and the bar distinguishable in forced colours

**Checkpoint**: the hero and Running's door work in previews.

---

## Phase 5: User Story 3 - A reader finds Writing (slice 2, PR 2) (Priority: P3)

**Goal**: Writing's door and header item, shown only once Writing has a published piece.

**Independent Test**: Built with Writing not live, no `/writing/` link anywhere on the page and no door; with
one accepted brief, the door with Writing's line and "Writing" in the header.

- [X] T036 [P] [US3] Create `src/sections/writing/home/state.ts`: `WRITING_LINE` (the approved line, with a comment naming its 8 Dec approval in spec 005) and `writingHome(root?)` (contracts/section-entries.md): `live` once `data/writing/section.yaml` exists and `WritingStore` accepts at least one brief (a take still `by: agent` never counts); `false` with no Writing folder. Tests in `tests/unit/writing/home.test.ts` over `tests/helpers/writing.ts`'s made-up files: absent, section only, a brief by the agent, a brief by the owner
- [X] T037 [US3] Writing's door in `src/home/HomePage.astro`: the approved heading, `WRITING_LINE` itself (never a copy; decision 5) and the approved link label to `/writing/`, beside Running's door from 48rem; the header's "Writing" item from the same `live`
- [X] T038 [US3] Append the states `writing-live` and `writing-not-live` to the previews (own seeds); in `tests/e2e/home.spec.ts`, `writing-not-live` has no link to `/writing/` anywhere and no door, `writing-live` has both (FR-013)
- [X] T039 [US3] One call to `writingHome()` per build feeds `HomePage`'s header and door (T025, T037) and T019's `published` predicate in T020's integration; add to `tests/e2e/home-guards.spec.ts` the listed drill "a `link: /writing/` while Writing isn't live stops the build" over the real wiring
- [X] T040 [US3] FR-025, one Writing line on the home page: if spec 005's line is on `main` when this slice starts, the stub (`src/home/routes/stub.astro`) reads `WRITING_LINE` instead of its own copy, and the switch test's unlisted half expects it; if spec 005's branch is still open and edits `src/pages/index.astro`, comment on its PR that the stub now lives in `src/home/routes/stub.astro` and should import `WRITING_LINE` (with no PR yet, add that note under spec 005's T088 in this slice's PR, and say so in the PR body)

**Checkpoint**: both doors work in previews.

---

## Phase 6: User Story 4 - What he's building and what's next (slice 2, PR 2) (Priority: P4)

**Goal**: The two lists, each item from the approved text, shown until its end condition.

**Independent Test**: Both lists show, side by side on a desktop and stacked on a phone; an item past its
`until` is gone; nothing unpublished is linked.

- [X] T041 [P] [US4] Create `src/home/lists.ts`: `visibleItems(list, { today, writingLive })` applying `data-model.md` `List item.until` (a date shows up to and including the day before, in Europe/London; `writing-live` until Writing is live); a list left empty isn't rendered. Unit tests in `tests/unit/home/lists.test.ts`: the day before, the day itself, `writing-live` each way
- [X] T042 [US4] Create `src/home/Lists.astro`: *What I'm building* then *What's coming*, each an `<h2>` and a `<ul>`, side by side from 48rem, an item's `link` only as given (FR-014, FR-015); wire it into `HomePage.astro`. In `tests/e2e/home.spec.ts`: side by side at 1024 px, stacked at 360 px; in `after-race` the race item is gone; in `writing-live` the Writing item is gone

**Checkpoint**: the whole page works in previews.

---

## Phase 7: Polish & the slice 2 PR (slice 2, PR 2)

- [X] T043 The whole page against SC-007 and FR-021 to FR-023 in `tests/e2e/home.spec.ts` and `tests/a11y/home.spec.ts` over every state: the only script is `Nav`'s inline one (decision 7); no request leaves the site; no sideways scroll at 320, 360, 375, 390, 768, 1024, 1440 and 1920 px, light and dark; axe clean; forced colours; scripts off
- [X] T044 Lighthouse (mobile) over the previews: `node scripts/lighthouse-budget.mjs --path=/home-preview/typical/ --path=/home-preview/long/`: performance >= 90, accessibility 100, LCP <= 2.5 s, same-origin JS <= 10 KB gzip, HTML+CSS+JS <= 150 KB gzip (SC-002). Record the figures in the PR
- [X] T045 [P] Write `src/home/README.md` (the docs tips): what the home page is, its boundary, its text file and approval, every refusal and where it runs, the switch, and the previews
- [ ] T046 Raise slice 2's PR by the PR routine, with screenshots of `typical`, `no-photo`, `writing-not-live`, `finished` and `stale` at phone width and on a desktop, light and dark. **Show-and-confirm decision 2**: a checkbox, "Keep the site name in the header as on every page (recommended), or drop it on the home page only", with the first screen's screenshot. Say plainly that every word in the previews is made up and the live site is unchanged

**Checkpoint**: the page is built, tested and seen; it waits for its words.

---

## Phase 8: The words (slice 3: the content PR, PR 3) (Priority: P1 to P4's text)

**Goal**: Every line of `data/home/page.yaml`, drafted from `VOICE.md`, approved by the owner, and seen by him on
his phone (FR-017, FR-019, SC-009).

**Goes live**: nothing visible: the file is validated on every PR and served only at go-live.

**How to view it**: the PR's screenshots of `/home-preview/real/`, and the local preview on his phone (T052).

**Needs the owner**: yes, the question rounds (T048) and the phone review (T052).

- [x] T047 [US1] Load the owner-content tips and check `process/skill-candidates.yaml`'s *Owner-approved content PR* candidate (build the skill first if this work is its `next`). Draft every field of `data/home/page.yaml` from `VOICE.md` and the CV's approved text, inventing no fact: the title, description and share image's text, the two link labels, the doors' headings and link labels, the lists' titles and items with their `until` (the race item `2027-04-04`, the Writing item `writing-live`) and only public links. The drafts stay in a private file outside the repository until approved
- [x] T048 [US1] (owner, guided by the agent) In-chat question rounds with previews (recommended wording first, alternatives beside it): the title and description, the share image's text, the labels and headings, each list. Nothing is re-worded after his yes; his edits go into `VOICE.md` (FR-019)
- [x] T049 [US1] Write `data/home/page.yaml` exactly as approved, by script from the approved text with a scratch-copy comparison (the skill candidate's steps), run `node scripts/approve-story.ts --home`, then `npm run validate-data`
- [x] T050 [US1] Add the `real` preview state (contracts/routes.md): the real CV, Running and Writing data and the real `data/home/page.yaml`, with the switch forced on, in preview builds only; its `generate.ts` entry reads nothing private
- [X] T051 [US1] Raise slice 3's PR by the PR routine (`/pr-ready --suites` for the data-only change), with screenshots of `/home-preview/real/` at phone width and on a desktop, light and dark (decision 4)
- [X] T052 [US1] (owner, guided by the agent) His phone review (SC-009; quickstart.md §5; decision 4): build with `SHELL_PREVIEW=1`, start `npx astro preview --host` in the background, give him `http://<laptop-ip>:4321/home-preview/real/` to open on his phone over home Wi-Fi, ask whether he finds the CV, Running and Donate each in one tap and whether the page is "inviting, appealing and professional", then stop the server by its id. Changes he asks for go back through T048 and T049

**Checkpoint**: the real page, approved and seen, waits for go-live.

---

## Phase 9: User Story 5 - Go-live day (slice 4, PR 4, spec 004's T118) (Priority: P1)

**Goal**: The new home page, the public CV and the LinkedIn profile go live together (FR-024).

**Goes live**: the new page at `/`, its share image, and `/cv/` listed.

**How to view it**: `https://alexanderwebber.com/` on a phone and a desktop after the deploy.

**Needs the owner**: yes: the day is his, and his LinkedIn profile goes live with it.

- [ ] T053 [US5] (owner, guided by the agent) On the day he chooses: spec 004's T118 as one PR, `listed: true` (and the LinkedIn address, once given) through the career record's export and `import-cv`; this spec's "CV" item and **Read my CV** are its navigation and home-page link (FR-024; T118 builds neither again). The full gate passes locally, and the switch test (T030) passes over the real data
- [ ] T054 [US5] After the merge, `/after-merge <pr> --live=/=<a phrase of the approved hero> --live=/cv/`; then check live: the new page on a phone and a desktop, **Read my CV** reaches `/cv/`, `/og/site.png` is the new card, the sitemap lists `/cv/`, and spec 004's T116 checks reversed (indexable, PDFs without `X-Robots-Tag`)
- [ ] T055 [US5] (owner, guided by the agent) The guided review on the live site (SC-009): he finds the CV, Running, Donate and (once live) Writing each in one tap; record his verdict in `DECISIONS.md` and tick spec 004's T118

---

## Standing follow-ups (triggered by an event; nothing above depends on them)

- [ ] T056 [US1] **When the owner sends his headshot** (the spec assumes by 20 Dec): `scripts/add-home-photo.ts` on `scripts/lib/photo.ts` into `data/home/` (oriented, long edge capped at 2,400 px, every metadata field stripped, re-checked), `scan-images`' owner-photo rule extended to `data/home/`, the crop and shape (square or round) put to him with screenshots, the alt text approved in a question round, `approve-story --home` over the bytes and the text (FR-008; research.md R10), in its own PR
- [ ] T057 [US3] **When Writing's first piece is published**: after its merge and deploy, check live that `/` shows Writing's door and the header's "Writing", and that *What's coming*'s Writing item is gone (US3; FR-015)
- [ ] T058 [US2] **On 4 April 2027 (race day) and the day after**: check live that the door reads "Race day", then "Result coming soon", and that the race item has left *What's coming*. A post-race panel is a later change, not this spec's
- [ ] T059 **Whenever the agent adds a term to the private-terms file**: `gh secret set PRIVATE_TERMS` again in the same session (T013)

---

## Traceability

| Requirement | Tasks |
|---|---|
| FR-001 | T025, T028, T042 |
| FR-002 | T001, T024, T032, T036 |
| FR-003 | T014, T025, T026, T047 |
| FR-004 | T025, T037, T039 |
| FR-005 | T025 (the shared header, unchanged elsewhere) |
| FR-006 | T024, T025, T029 |
| FR-007 | T025, T029 |
| FR-008 | T025, T056 |
| FR-009 | T032, T033 |
| FR-010 | T032, T033 |
| FR-011 | T009, T032, T033, T035 |
| FR-012 | T032, T035 |
| FR-013 | T036, T037, T038 |
| FR-014 | T019, T041, T042 |
| FR-015 | T041, T042, T057, T058 |
| FR-016 | T010 to T013, T018, T020, T021, T022 |
| FR-017 | T014 to T017, T020, T047 to T049 |
| FR-018 | T018, T020, T021, T022 |
| FR-019 | T048 |
| FR-020 | T006, T007, T025, T032 |
| FR-021 | T029, T042, T043 |
| FR-022 | T031, T035, T043 |
| FR-023 | T032, T043 |
| FR-024 | T020, T028, T030, T053 |
| FR-025 | T028, T040 |
| SC-001 | T029 |
| SC-002 | T044 |
| SC-003 | T033 |
| SC-004 | T024, T029 |
| SC-005 | T022, T039 |
| SC-006 | T028, T030, T053 |
| SC-007 | T043 |
| SC-008 | T033, T035 |
| SC-009 | T052, T055 |

## Dependencies & Execution Order

- **Slice 1** (T001 to T023): Phase 1 before Phase 2. In Phase 2, T005, T006 and T009 are independent; T007 and
  T008 follow T006; T010 comes before T011, T012, T017, T018 and T021; T014 before T015, T015 before T016 and
  T017; T018 before T017 (it runs T018's guard); T018 and T019 before T020; T020 and T021 before T022; T013 before the PR merges.
- **Slice 2** (T024 to T046) needs slice 1 merged. T024 to T028 before the rest of Phase 3; Phase 3 before
  Phases 4 to 6, which can run in any order (each adds to `HomePage.astro`, so one at a time in one session);
  Phase 7 last.
- **Slice 3** (T047 to T052) needs slice 2 merged.
- **Slice 4** (T053 to T055) needs slice 3 merged, the owner's chosen day, and the career record's export with
  `listed: true`.
- **Standing follow-ups** need slice 2 (T056 to T058) or slice 1 (T059).

## Parallel Example: Phase 2

```text
T005 canonicalJson lifted to src/shared/format/
T006 the professional theme (then T007, T008)
T009 StaleNotice extracted
T010 the private-terms reader (then T011, T012)
T014 the home text's schema and fixtures (then T015)
```

## Parallel Example: slice 2

```text
T024 the CV's home entry          T036 Writing's home entry          T041 the lists' end conditions
```

## Implementation Strategy

1. **Slice 1, files and checks**: nothing visible; every refusal proven before any page exists.
2. **Slice 2, the page in previews (MVP: Phase 3)**: the hero and the switch first, since they are the page's
   main job and go-live's mechanism; then the doors and lists. Made-up words only.
3. **Slice 3, the words**: approved by the owner and seen on his phone; still unlisted.
4. **Slice 4, go-live**: one PR with spec 004's T118, on his day, then the live review.

## Notes

- Every new line of site text is the owner's to approve (FR-017); the agent drafts, he decides.
- A refusal never quotes the text or a term; every refusal test plants a sentinel word.
- Commit after each task or logical group; each slice is one branch and one PR.

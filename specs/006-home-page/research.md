# Research: Home Page

Phase 0 of [plan.md](plan.md), **part one**: for each choice the design depends on, the options, what
each costs and risks in this codebase, and a recommendation. The owner picks in question rounds; part
two writes the design from his picks. Versions were read from the npm registry on **2026-12-13**.

Each entry says whether it is an **owner decision** (what visitors see, what he must do, cost) or a
**technical** one (the agent decides and says what it will do).

**The owner's picks (13 Dec, two in-chat question rounds; DECISIONS.md):** every owner question was
settled on its recommended option, each marked **Picked** below; the spec points at the end were
settled the same way and are written into `spec.md`. The technical recommendations stand as the
design of part two.

## R1. Where the home page's code lives, and its boundary (technical)

Today `src/pages/index.astro` is a stub (`Base`, an `<h1>`, one line linking Running).
`scripts/check-boundaries.ts` knows two areas, `src/shared/` and `src/sections/<name>/`; anything under
`src/pages/` belongs to neither, so the home page could import any section's internals without the gate
noticing. FR-002 needs it to read each section only through what that section publishes.

| Option | Cost and risk here |
|---|---|
| **A. A `home` area**: `src/home/` (components, text loader, guards, share image) with `src/pages/index.astro` as a thin entry; `check-boundaries` gains the area: home may import `src/shared/` and only each section's published entry (`src/sections/<x>/home/**`); no section and nothing shared may import home | One rule added to `check-boundaries.ts` and its test; the home page is held to FR-002 by the gate, not by review |
| B. A pseudo-section `src/sections/home/` | The existing rule ("a section never imports another") forbids exactly what home must do; needs an exception that weakens the rule for every section |
| C. Leave it in `src/pages/` unchecked | No work; FR-002 rests on review alone, and `src/pages/` is already a blind spot |

**Recommendation: A.** The home page is the site's composition root, as `astro.config.mjs` is for routes:
it composes sections but belongs to none. Removing a section then means deleting its import in
`src/home/` (one file, outside every section), which Principle VII allows.

## R2. The go-live switch, the stub and the test-only preview (technical; one owner question)

FR-024: `Page.listed` in `data/cv/page.yaml` is the one switch. `cvSettings()`
(`src/sections/cv/unlisted.ts`) already reads it while the config loads, and the CV's integration, sitemap
filter and `_headers` block follow it.

| Option | Cost and risk here |
|---|---|
| **A. One route that branches**: `src/pages/index.astro` renders the stub while unlisted and the new page when listed; `/og/site.png` branches the same way. Previews at `/home-preview/<state>/` and `/og/home-preview-<state>.png` in `SHELL_PREVIEW=1` builds only (`astro.config.mjs`'s `shellPreview`, the `preview-state` skill's precedent) | Smallest change; the "CV" item and **Read my CV** exist only inside the new page, so an unlisted deploy build can't link `/cv/` by construction. `tests/e2e/cv-launch.spec.ts`'s `unlistedState` already checks "links from other pages", and grows the home page's half (SC-006) |
| B. A home integration injects `/` from one of two entrypoints by `listed` | Same behaviour, more machinery (an integration for one route), and `src/pages/index.astro` disappears, which other tests and Lighthouse's "site home" type name |
| C. A separate flag (environment variable, a date) | Two switches for one launch: contradicts FR-024 |

**Recommendation: A.** The stub stays exactly as it is on `main` (with spec 005's Writing line if that
merges first: FR-025), and the go-live PR (spec 004's T118, `listed: true` through `import-cv`) flips both
`/` and its share image in one deploy.

**Amended to B (14 Dec, writing the tasks; DECISIONS.md).** A's branching `index.astro` would import the new
page while unlisted, and Astro ships the styles of every component a page imports, rendered or not (the
astro tips: a `<style>` in an imported, unrendered component reordered a page's inlined CSS). The stub would
then carry the new page's CSS, and quickstart.md §3's byte-for-byte stub would fail. B costs less than it
looked: the home page already has an integration (the text's checks at `astro:build:start`), Running injects
its routes the same way, Lighthouse's "site home" type names the path `/`, not the file, and no test names
`src/pages/index.astro` (one uses the name for a made-up file). So the stub and its card move unchanged to
`src/home/routes/`, beside the new page's route and card, and the home integration injects one pair by
`listed`.

**Preview states** (made up, fixed seed; `tests/fixtures/home-preview/`): listed with everything; no photo;
no LinkedIn; Writing live; no fundraising; no runs; stale; race day; after the race; campaign finished;
target exceeded; long headline (320 px). Each combines a made-up CV export (as `tests/fixtures/cv-preview/`
does through the real `import-cv`), a made-up Running tree (as `fundraising-preview`) and a made-up Writing
tree, with `PREVIEW_TODAY` pinned.

**Owner question: how he sees the real page on his own phone before go-live** (SC-009). A `SHELL_PREVIEW`
build is never deployed, and an unlisted deploy must not link `/cv/`, so the real page can't be on the live
site before the switch.

| Option | What he does | Cost |
|---|---|---|
| **1. A preview state over the real data** (`/home-preview/real/`, the real CV text and Running data with the switch forced on, only in preview builds), shown as PR screenshots (phone and desktop, light and dark), **and** a local preview server the agent starts on his laptop that he opens on his phone over his home Wi-Fi (`astro preview --host`) | Opens a link on his phone while at home | None; nothing public beyond the screenshots, whose text is already public on `/cv/` |
| 2. Screenshots only | Nothing | None, but SC-009's "on a phone" review becomes screenshots |
| 3. A Cloudflare preview deployment of a build with the switch on | Opens a URL anywhere | A second deploy path to build and secure; Cloudflare's preview-URL facts **not checked today** |

Recommended: **1**. **Picked (owner, 13 Dec): 1**, screenshots and a local preview on his phone.

## R3. How the home page reads each section (technical)

FR-002 and FR-010: the panel's figures must equal Running's from the same data, without the home page
reaching into Running's internals. Running already computes everything: `loadLanding()`
(`src/sections/running/data/landing.ts`: focus race, days, latest run), `loadFundraising()`
(`data/fundraising.ts`: raised, target, supporters, phase, finished), `buildFreshness()` (`data/load.ts`:
last success, `stale_after_hours`, the later of committed and live values via `data/live.ts`), and the words
(`countdownText()` in `domain/races.ts`, `poundsText()`/`supportersText()` in `domain/fundraising.ts`,
`FundraisingFigures.astro`).

| Option | Cost and risk here |
|---|---|
| **A. Each section publishes a small home entry**: Running a script-free `src/sections/running/home/RunningDoor.astro` (its panel, in its own warm colours from `styles/theme.css`, built from its own loaders, words and `FundraisingFigures`; the home page passes the approved labels as props); the CV a `src/sections/cv/home/hero.ts` (name, headline, pitch, LinkedIn and `listed`, read through `CvStore`, so approvals hold); Writing a `src/sections/writing/home/state.ts` (R5) | FR-010 holds by construction (the same functions make both pages' figures); Running's identity stays in Running (Principle VII); three small files, each tested in its own section |
| B. Sections publish plain data only (formatted strings); the home page draws the panel | Also equal by construction, but Running's warm tokens live in `src/sections/running/styles/theme.css`: the home page would have to import that file (a section's internals) or copy the tokens (drift, a copy test) |
| C. The home page reads `data/running/` through `src/shared/storage` itself | Re-implements the focus race, the UK-day countdown, rounding pence down (FR-063 of spec 002), pace and the finished phase: two sources of truth, exactly what FR-002 and FR-010 forbid |
| D. As A, but discovered with `import.meta.glob('/src/sections/*/home/…')` | Removing a section needs no edit at all, but the page's layout depends on which doors exist (the panel takes full width without Writing) and types are looser; `import.meta.glob` must stay out of modules Playwright imports (`tips-astro`) |

**Recommendation: A**, imported explicitly from `src/home/`.

## R4. The panel's figures without a script (technical)

The owner (12 Dec): no client script for the figures. Running's own components each carry one:
`Countdown.astro` corrects the day from the visitor's clock, `LastUpdated.astro` and
`FundraisingUpdated.astro` fetch `/running/api/freshness` and `/running/api/fundraising-freshness` and
re-show the stale notice. A component's processed `<script>` is added to every page that renders it, so
the door can't reuse them as they are.

**What the agent will do:** the door renders the countdown from `countdownText(days)` (the same words:
"163 days to go", "Race day", "Result coming soon"), the updated date with `formatDate` from
`src/shared/format/dates.ts`, and the stale notice from a script-free piece extracted from `LastUpdated.astro`
(the notice's markup and words move into a small component both use, so the words stay one source). The
figures are the build's: `buildFreshness()` already takes the later of the committed and the live value in
deploy builds (`scripts/live-freshness.ts`), so the notice shows only when the refresh really has failed
for more than 12 hours (`stale_after_hours`, default 12 in `schemas/owner/section.schema.json`).

One consequence to say plainly: between builds, Running's pages correct themselves in the browser and the
home page doesn't, so the two can differ until the next build (at the latest the 00:17 UTC daily one). The
spec accepts this (Edge Cases); FR-010's "on the same build" is what the tests check.

## R5. How "Writing has a published piece" is known, and the door's words (technical; one owner question)

Spec 005's code is on `main` (slice 1a), but no `data/writing/` exists yet. Its slice 1b branch
(`origin/005-writing-slice1b`, commit `7092eb5`, not yet a PR) holds the approved `section.yaml`,
`strand.yaml`, and **an approved line for today's stub** ("Agentic Perspectives, a weekly brief on where
agentic software engineering is heading") with a new stub description. Writing exists once
`data/writing/section.yaml` does (`writingExists()`), and its list can exist with no brief
(`Latest.astro`: "Nothing while there's no brief").

| Option | Cost and risk here |
|---|---|
| **A. Writing publishes `writingHome()`** (`src/sections/writing/home/state.ts`): live when Writing exists and has at least one brief that passes its store (a brief whose take is still `by: agent` never counts) | Exactly FR-013's condition; Writing's rules stay Writing's; if 005 hasn't merged, it reports "not live" and the door and the header's item simply don't show (FR-025) |
| B. Use `writingExists()` | Already exported, but true before any brief exists, so the home page could link a Writing with nothing in it |
| C. The home page lists `data/writing/**/briefs/` itself | Reaches into Writing's files; misses Writing's own refusal rules |

**Recommendation: A.**

**Owner question: the Writing door's words.** The spec's draft says "a weekly brief on agentic software
delivery, with my take"; spec 005's approved stub line says "a weekly brief on where agentic software
engineering is heading".

| Option | Trade-off |
|---|---|
| **1. Reuse Writing's approved words** (published by `writingHome()` from Writing's own approved text), with only the door's link label new | One description of Writing across the site; nothing new to approve beyond the label |
| 2. New door words in the home page's text, approved with the rest | Can say "with my take", but two different descriptions of Writing on the site |

Recommended: **1**. **Picked (owner, 13 Dec): 1.** The approved line lives today only in slice 1b's
stub (`src/pages/index.astro` on `origin/005-writing-slice1b`), not in a Writing data file, so it moves
into Writing's home entry as a constant beside `writingHome()`, with a comment naming its 8 Dec approval;
the stub's line (if 005 adds it first) and the door both read it there, so the words have one source.

## R6. The professional look: the CV's palette and fonts (technical)

The CV's colours are in `src/sections/cv/styles/cv.css` under `.theme-cv`; Writing **copied** the ten base
colour tokens into `.theme-writing` (`src/sections/writing/styles/writing.css`), pinned by
`tests/unit/writing/tokens.test.ts`. `BACKLOG.md` says: "Once a third professional page wants them, move them
to a shared professional theme, import it from both sections and retire the copy check." The home page is
that third page. The fonts are already site-wide Fonts API entries in `astro.config.mjs`
(`--font-cv-display`, `--font-cv-text`); each page opts in with `<Font />` (`CvPage.astro`,
`WritingHead.astro`).

| Option | Cost and risk here |
|---|---|
| **A. Lift into `src/shared/design/professional.css`** (`.theme-professional`: the ten colour tokens light and dark, `--font-sans`, the display font and `--weight-bold`); `.theme-cv` and `.theme-writing` build on it (the CV keeps its lane colours); the home page uses it; `design-tokens.test.ts` checks it; the copy test retires | The backlog's own trigger. Touches the CV's and Writing's CSS: proven unchanged by comparing computed styles and `dist/` (the `section-page` skill), since moving CSS can move chunks (`tips-astro`) |
| B. A third copy in the home page, pinned by another copy test | No change to the CV or Writing; three copies, two tests, the debt the backlog wants gone |
| C. The home page imports the CV's palette from the CV section | The CV's look would depend on nothing, but the home page's would depend on the CV section: removing it would break the home page's look |

**Recommendation: A**, in its own commit with the `dist/` comparison. The font variables keep their names
(renaming them touches every CV and Writing page for no visible gain). On the home page,
`<Font cssVariable="--font-cv-display" preload />` and `--font-cv-text`, as Writing does: 57.5 KB of WOFF2
(Space Grotesk 700 12.8 KB, Inter Tight 400 22.0 KB and 600 22.7 KB, measured in spec 004).

## R7. The page's own text and its approval record (technical)

FR-017: every line other than the CV's headline and pitch is new text, approved in in-chat question rounds;
a production build refuses it unless recorded as approved. The repo has three precedents:

| Option | Cost and risk here |
|---|---|
| **A. An owner data file with a hash approval**: `data/home/page.yaml` (title, description, share-image text, door labels, list titles and items with their end conditions and optional link, the photo's alt text) with `approved: {date, sha256}` over the canonical JSON of named fields (the CV's `domain/hashes.ts` way of naming fields); `schemas/home/page.schema.json`, closed; a home loader refuses it unless the hash matches, in an integration's `astro:build:start` (so a refusal leaves the last good `dist/`, `tips-astro`); written by a new mode `approve-story --home` after the owner's yes | Spec 003's proven mechanism (`scripts/approve-story.ts`, journey mode); the `owner-data-file` skill lists every place a new data folder touches (`gen-types`, `validate-data`'s `SECTIONS`, `copySite`, `tests.yml`'s filters, `.gitattributes`, `scan-privacy`) |
| B. Text in a TypeScript module, its hash in a JSON file beside it | New pattern; text mixed into code; the owner's edits land in a `.ts` file |
| C. PR checkboxes only, as Running's labels were | Fails FR-017's "a production build MUST refuse" and SC-005 |

**Recommendation: A**, one approval for the whole file (the owner approves the set in one round; any edit
needs a fresh one), messages that never quote the text (a sentinel test, as the CV's and the journey's).

## R8. The build's guards: unapproved text, job-seeking phrases, private terms (technical; one owner question)

- **Unapproved text** (FR-006, FR-017, SC-005): R7's loader; the CV's headline and pitch already fail the
  build through `CvStore` if not approved.
- **Job-seeking phrases** (FR-018): a committed list (not private) checked against the home text at build
  start and against the built `dist/index.html` in `scan-privacy` (which redacts what it finds, as for the
  CV and Writing). **What the agent will do.**
- **Private terms** (FR-016, SC-005): the list is private, so it can't be committed. Today it exists only
  on the laptop (`C:\temp\private-terms.txt`), read by `pr-ready` over the PR's diff
  (`scripts/process/pr-ready.ts`); no build step and no CI job has it.

**Owner question: how the build gets the private terms.**

| Option | What he does | Trade-off |
|---|---|---|
| **1. A GitHub Actions secret `PRIVATE_TERMS`**, set by the agent from his local file with `gh secret set` (the standing practice for secrets), passed to the gate (`gate.yml`, `refresh.yml`'s build); the check reads the secret in CI and the local file on the laptop, and **fails** a deploy build when neither is there (`tips-privacy-pipelines`); hits are reported by file, line and rule, never the term | Says yes once; adds a term to the local file as now, and the agent re-sets the secret | Meets FR-016 and SC-005 as written; one more secret |
| 2. Hashes of the terms committed, the page's words hashed and compared | Nothing | No secret, but a hashed name can be guessed from a list of names: a weak leak in a public repo |
| 3. Keep the `pr-ready` diff check only, and amend FR-016 | Nothing | No new machinery; a PR raised from elsewhere (a cloud session) has no list |

Recommended: **1**. **Picked (owner, 13 Dec): 1**, the `PRIVATE_TERMS` secret.

## R9. The share image (technical)

`/og/site.png` today comes from the shared card (`src/shared/og/render.ts`, `ogEndpoint`, Inter, the site's
blue). The CV draws its own card with Space Grotesk 700's WOFF from its `@fontsource` package
(`src/sections/cv/og/card.ts`), because the shared card is words only, in Inter. The spec: name and headline
in the CV's look, no photo.

| Option | Cost and risk here |
|---|---|
| **A. The shared card gains a display font option** (`font: 'display'` reading Space Grotesk 700's WOFF from its package, as the CV's card does) and the professional colours (R6); `/og/site.png` passes the approved card text and the CV's headline | Small change to shared code with its own test (`tests/unit/og.test.ts`); Writing could adopt it later |
| B. The home page draws its own card (a copy of the CV's approach) | A third satori layout to keep right (`tips-share-images`: content-box sizing) |
| C. The shared card with the CV's teal but Inter | No font change; not quite the CV's look |

**Recommendation: A.** The image follows the switch (R2): the stub's card while unlisted, the new one when
listed; previews get `/og/home-preview-<state>.png`. The rendered PNG is looked at before trusting it.

## R10. The photo pipeline (technical; owner action later)

The photo arrives by 20 Dec in its own approved change (DECISIONS.md, 2026-12-13). The repo already has
the pipeline: `scripts/lib/photo.ts` (sharp applies the orientation, caps the long edge at 2,400 px, writes
a fresh file with no metadata, re-checks it), used by `add-race-photo` and `add-chapter-photo`;
`scripts/scan-images.ts` re-checks every image under `data/`, `src/` and `public/` in the gate.

| Option | Cost and risk here |
|---|---|
| **A. `scripts/add-home-photo.ts` on `scripts/lib/photo.ts`** into `data/home/`, the alt text in `page.yaml`, the approval hash covering the photo's bytes and alt text (as the journey's covers its photos); rendered with `Picture` from `astro:assets` (AVIF and WebP, a JPEG fallback, widths for 1x and 2x at the hero's size), eager and with width and height set (it is in the first screen, so no layout shift); `scan-images`' owner-photo rule extended to `data/home/` | Reuses every piece; the build refuses a swapped photo |
| B. A file in `public/` | Served as committed: no AVIF/WebP sizes (a 2,400 px headshot on a phone), and no approval check |
| C. The photo in the CV's export from the career record | The CV page shows no photo; FR-002 says the home page owns its photo |

**Recommendation: A.** Until the file exists the hero lays out without it (FR-008). When it arrives, the
agent asks him about the crop and shape (square or round) with screenshots.

## R11. The first screen on a phone (owner decision)

The spec's assumption: "the full pitch can push **Read my CV** below the first screen at 320 px … The plan's
mock-ups check whether the hero's button also fits at common phone heights."

**How it was measured (13 Dec):** a throwaway HTML mock of the header and hero only, with the CV's real
name, headline and pitch from `data/cv/` and the CV's real fonts (from the `@fontsource` packages, embedded,
no request), the site's spacing (`tokens.css`, `Base.astro`'s header, `Nav.astro`'s phone rules) and the
CV's palette; a grey square stands in for the photo (72 px beside the name). Rendered in Playwright's
Chromium (1.64.1) as a phone (touch, 2x) at four portrait sizes. "Spare" is the gap between the button's
bottom edge and the screen's. The sizes are the page's viewport: on a real phone the browser's bars take
part of the screen (the owner's Pixel showed Chrome a page about 411 x 770, DECISIONS.md 6 Nov), so a small
margin here can vanish there.

The header's **"CV"** item is in view on every size and layout (488 px or more to spare). **Read my CV**:

| Layout | Photo | 320 x 568 | 360 x 640 | 375 x 667 | 390 x 844 |
|---|---|---|---|---|---|
| **A. The spec's order** (name, headline, pitch, buttons) | no | misses by 30.5 px | 88.6 spare | 142.2 spare | 318.8 spare |
| A | yes | misses by 67 px | 51.1 spare | 104.4 spare | 280.7 spare |
| **B. Buttons before the pitch** | no | 273.5 spare | 344.6 spare | 398.2 spare | 574.8 spare |
| B | yes | 237 spare | 307.1 spare | 360.4 spare | 536.7 spare |
| C. Pitch line-height 1.4 (from 1.5) | no | misses by 11.2 px | 104.7 spare | 158.3 spare | 334.9 spare |
| C | yes | misses by 47.7 px | 67.2 spare | 120.5 spare | 296.8 spare |
| D. Header without the site name (R12) | no | misses by 0.5 px | 118.6 spare | 172.2 spare | 348.8 spare |
| D | yes | misses by 37 px | 81.1 spare | 134.4 spare | 310.7 spare |
| E. Photo above the name (96 px) | yes | misses by 138.5 px | misses by 19.4 px | 34.2 spare | 210.8 spare |
| F. B and D together | no | 303.5 spare | 374.6 spare | 428.2 spare | 604.8 spare |
| F | yes | 267 spare | 337.1 spare | 390.4 spare | 566.7 spare |

Other findings: nothing scrolls sideways in any case; with the photo beside it the name takes two lines
("Alexander / Webber") up to 390 px, which reads well; the pitch is 288 px tall at 320 px and 240 px from
360 px. On a 1280 x 720 desktop the whole hero ends at 396 px (photo) or 408 px (none): US1.5 holds with
room to spare.

| Option | Trade-off |
|---|---|
| **B. Read my CV and LinkedIn straight under the headline, the pitch after them** | The hero's own button is on every phone's first screen with over 230 px to spare, so SC-001 doesn't lean on the header; the pitch still follows in full. The order differs from the spec's description, which the plan would amend |
| A. The spec's order | Fits from 360 x 640 (51 px to spare with the photo, before the browser's bars), misses at 320 x 568 by 30–67 px, where the header's "CV" item is the one tap (as the spec already accepts) |
| C. A tighter pitch | Still misses at 320 px, and the pitch is the CV page's, set at the site's reading line-height |

Recommended: **B**. E (photo above the name) is ruled out: it misses at 360 x 640. **Picked (owner, 13
Dec): B**, the links before the pitch.

## R12. The site name in the home page's header (owner decision)

On every page the header shows "Alexander Webber" (the link home) and, on phones, the menu on its own line
below it (`Nav.astro` puts the menu at full width under 48rem). On the home page the hero's main heading
is the same name just below it, so the name shows twice in the first screen (visible in the desktop mock).

| Option | Trade-off |
|---|---|
| **1. Keep the header as on every page** (site name, then CV, Running, Writing) | One header everywhere; the name twice on the home page's first screen |
| 2. On the home page only, the header shows the menu alone; the hero's name is the heading | No repeat; 30 px more of the first screen; the one page whose header differs, and on it the site name would only have linked to itself |

Recommended: **1**, because with layout B the room isn't needed and a header that looks the same on every
page is what visitors learn. Choose 2 if the repeat reads badly in the review's screenshots. **Picked
(owner, 13 Dec): 1**, the same header everywhere.

Note for the spec: FR-004 says the menu fits 320 px "without a second line". With the shared header the
menu always sits on its own line under the site name on phones (that is the header's second line); the
menu itself stays one line ("CV Running Writing" fits at 320 px). The plan reads FR-004 as "the menu
doesn't wrap", which is what the 6 Nov decision was about.

## R13. When a "What's coming" item stops showing (technical)

FR-015: an item whose event has passed no longer shows as coming. **What the agent will do:** each item in
`page.yaml` may carry `until`, either a date (`2027-04-04` for Brighton) or one named condition from a
closed list (`writing-live`, from R5's `writingHome()`), evaluated for the build day in UK time. A date is
used where the item's words name the date, so the words and the condition can't disagree. "Later, the
family-admin app once it's in real use" has no `until`: it changes only with new approved text.

## R14. Dependencies and versions (technical)

**No new dependency.** Everything is in the repo: satori and sharp (share image, photo), the
`@fontsource` fonts, ajv and yaml (text file), Playwright and axe (tests).

Read from the npm registry on 2026-12-13, for the maintenance stream rather than this feature: Astro 7.5.1
(11 Dec; the site is on 7.4.14, and another stream adopts it, so nothing here needs 7.5); satori 0.65.0
(published 13 Dec; the site has 0.64.3); `@fontsource/space-grotesk` and `@fontsource/inter-tight` 5.3.1
(6 Dec; the site pins 5.3.0); sharp 0.35.6 (28 Nov; the site pins 0.35.5); `@playwright/test` 1.66.0
(13 Dec; the site pins 1.64.1). None is needed by this feature.

## What the spec may need changing (for the owner and part two)

All seven are now in `spec.md` as recommended (owner, 13 Dec): the hero's order (US1, FR-006, FR-007,
the Overview and the first-screen assumption), FR-004's wording, SC-007 following FR-023, the Writing
door's words (FR-013), the private terms in CI (FR-016), Donate only while the campaign is open (US2.6,
FR-012, Edge Cases) and one "Last updated" line with the notice covering both sources (US2.4, US2.5,
FR-009, FR-011).

1. **The hero's order** (R11): if B is picked, US1 and the Overview put the two links before the pitch.
2. **FR-004's "without a second line"** (R12): read as "the menu doesn't wrap"; worth rewording.
3. **SC-007 "adds no client script"** vs FR-023 "beyond what the site's shared layout already uses": the
   shared menu (`Nav.astro`) carries a tiny inline script that scrolls the current item into view when the
   menu overflows. The stub has no menu, so the new page adds that script. FR-023's wording allows it;
   SC-007's doesn't. Recommend SC-007 follow FR-023.
4. **The Writing door's words** (R5) differ from spec 005's approved description.
5. **FR-016's build check** needs the private terms in CI (R8).
6. **US2.6 and the finished campaign**: Running shows no Donate once a campaign is finished
   (`FundraisingFigures.astro`); the spec's Edge Cases follow Running, but US2.6 says the panel always has
   Donate. Recommend: Donate only while the campaign is open, as on Running.
7. **"Last updated" vs "Figures updated"**: Running shows two freshness lines (the runs' and the
   fundraising figures', each with its own 12-hour notice). The spec names one date, the Running section's
   "Last updated". Recommend one line, the runs' refresh, with the stale notice if either source is stale at
   build time.

# Implementation Plan: Home Page

**Branch**: `006-home-plan` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-home-page/spec.md` (merged as #192, its six assumptions
confirmed by the owner: DECISIONS.md, 2026-12-13)

**Status: complete (phases 0 and 1).** Part one (13 Dec) wrote the technical context, the constitution check
and [research.md](research.md)'s comparisons. The owner picked the recommended option on every question in two
in-chat rounds the same day (DECISIONS.md; research.md marks each **Picked**), and `spec.md` is amended to
match. Part two wrote the design: [data-model.md](data-model.md), [contracts/](contracts/README.md),
[quickstart.md](quickstart.md) and the project structure below.

## Summary

Replace the stub at `/` with a professional-first home page: the site's header with the top-level menu (CV,
Running, Writing), a hero (photo, name, the CV's headline and approved pitch, **Read my CV** and LinkedIn),
a Running door that is a live panel built at build time (days to Brighton, money raised, the latest run),
a Writing door once Writing has a published piece, *What I'm building* and *What's coming*, and the footer.
The look is the CV's; the panel keeps Running's warm colours.

The approach recommended in research.md: the home page is the site's composition root (`src/home/`, held by
`check-boundaries` to each section's published `home/` entry); the CV's `listed` setting switches `/` and its
share image from the stub to the new page in one deploy, and until then the page is seen only in
`SHELL_PREVIEW=1` previews; Running publishes a script-free door built from its own loaders and words, so
its figures equal Running's by construction; the CV's palette moves into a shared professional theme (the
backlog's trigger, the third professional page); the page's own words live in an approved owner data file
that the build refuses unless its hash matches; build checks refuse job-seeking phrases and, from a CI
secret, the owner's private terms. No new dependency; no recurring cost.

**The owner's picks (13 Dec):** **Read my CV** and LinkedIn straight under the headline, before the pitch
(R11); the same header on every page (R12); the private terms in CI as the `PRIVATE_TERMS` secret (R8); his
pre-launch review from PR screenshots and a local preview on his phone (R2); the Writing door in Writing's own
approved words (R5); Donate only while the campaign is open, one "Last updated" line, and SC-007 following
FR-023 (spec amendments).

## Technical Context

**Language/Version**: TypeScript 6.0.3 (pinned), Astro ^7.4.14 (7.5.1 is out, 11 Dec, adopted by another
stream; nothing here depends on 7.5), Node >= 22.23.4 (`.nvmrc` 22). No Python change.

**Primary Dependencies**: none new. Reuses `satori` 0.64.3 and `sharp` 0.35.5 (share image, photo),
`@fontsource/space-grotesk` and `@fontsource/inter-tight` 5.3.0 through Astro's Fonts API (entries already
in `astro.config.mjs`), `ajv` and `yaml` (the text file's schema and loader), `astro:assets` `Picture`
(photo). Versions read from the npm registry on 2026-12-13 ([research.md](research.md) R14).

**Storage**: approved YAML in a new `data/home/` (the page's words and the photo's alt text, with an
approval hash; later the photo), validated by a new `schemas/home/` schema through `src/shared/storage`'s
`SchemaSet`. Everything else is read through the sections' published entries: the CV's approved
`data/cv/page.yaml` and `blocks.yaml`, Running's `data/running/` (fundraising figures, runs, races,
`section.yaml`, `refresh.json`) and Writing's `data/writing/` once it exists.

**Testing**: Vitest (the text file's schema, approval and refusals with a sentinel test, the guards, each
section's home entry, the panel rendered with only `Date` faked over fixed data and the real data, the
boundary rule); Playwright and axe over `/home-preview/<state>/` on both projects (`mobile-360`, `desktop`)
and at 320 px, light, dark, forced colours, scripts off; the first-screen geometry for **Read my CV**;
build drills on a scratch copy for the go-live switch both ways (SC-006) and for each planted fault
(SC-005); Lighthouse's "site home" page type.

**Target Platform**: static pages on Cloudflare Workers static assets, as the rest of the site.

**Project Type**: the existing static web application; the home page is site-level composition, not a
section (FR-002).

**Performance Goals**: mobile Lighthouse performance >= 90 and accessibility 100 (SC-002); first screen's
name and headline within 2.5 s (the budget's landing LCP limit, `scripts/lighthouse-budget.mjs`).

**Constraints**: `scripts/lighthouse-budget.mjs`'s budgets: same-origin JS <= 10 KB gzip, HTML+CSS+JS
<= 150 KB gzip, no third-party request. No client script beyond the shared menu's inline one (FR-023; the
spec's SC-007 wording is flagged in research.md). Fonts 57.5 KB of WOFF2, one preloaded; the photo as AVIF
and WebP at the hero's 1x and 2x sizes, eager, with its box reserved. WCAG 2.2 AA in light, dark and forced
colours. 320 px with no sideways scroll. Every figure computed for the build day in Europe/London.

**Scale/Scope**: one page, one share image, about a dozen preview states; three small published entries
(CV, Running, Writing); one new owner data file.

**Recurring costs**: **$0** (static files on the existing hosting; one more GitHub Actions secret,
`PRIVATE_TERMS`, which costs nothing).

**Unknowns**: none. The five owner choices are settled (above); the rest are the agent's, recorded with their
reasons in research.md.

## Constitution Check

*GATE: checked before Phase 0 research; to be re-checked after Phase 1 design (part two).*

| Principle or bar | Assessment | Evidence in the approach |
|---|---|---|
| I. Move fast, spike first | PASS | The page's direction came from four throwaway mock-ups (12 Dec); the first screen from the mock-ups in research.md R11 |
| II(a) Contract tests at graduation | PASS (planned) | The home page becomes shared plumbing at go-live: tests of the text file's contract and refusals, each section's home entry, the panel's figures against fixed and real data, the switch both ways |
| II(b) Eval suite for AI decisions | N/A | Nothing on the site drafts text. The agent drafts the page's words in a session; the owner approves them before the merge |
| II(c) Error handling and logging | PASS (planned) | Refusals name the file, field and rule, never the text (sentinel test); a missing section or figure removes its door or line, never the build |
| III. Own your data | PASS | Every figure from data already in the repo, at build time; nothing fetched when a visitor views the page |
| IV. Pluggable providers and storage | PASS | No provider. The text file through the shared storage layer; sections' data only through their own stores and published entries |
| V. Serverless, gracefully degrading | PASS | Static page; the panel shows its "updated" date and the stale notice when the data is stale at build time; every figure is optional. Between builds it can't notice staleness (accepted in the spec; the daily build keeps it honest) |
| VI. Privacy by default | PASS | No new data category: the figures are already public on Running, the headline and pitch on `/cv/`. The photo is published only once approved, with every metadata field stripped. Private terms and job-seeking phrases refused by the build (research.md R8). Nothing about the owner's family, and the app named only as "a family-admin app" |
| VII. Modular sections, distinct identities | PASS, with a note | Sections stay self-contained: each publishes a small `home/` entry and imports nothing of the home page. The home page is the site's composition root (like `astro.config.mjs`), held to those entries by `check-boundaries` (R1). Removing a section removes one import in `src/home/`, inside no section. Running's door keeps its warm identity; the rest is the CV's professional look. Lifting the professional palette into `src/shared/design/` adds a site-wide professional theme to the shared design system, which Principle VII names as shared |
| VIII. Authentic voice | PASS | The headline and pitch are the CV's approved text, unchanged. Every other line is drafted from `VOICE.md`, invents no fact, is approved in in-chat question rounds, and the build refuses it unrecorded; his edits go into `VOICE.md` |
| Mobile-first and fast | PASS (budget set) | Designed at 320 px first; the first screen measured (R11); no new script; fonts and photo sized and reserved |
| Accessible | PASS (verification planned) | One `<h1>` (the name), landmarks, the labelled menu, figures in words ("£250 raised of £1,000, from 3 supporters"), distinct link names, forced colours; axe in light and dark |
| SEO and social previews | PASS | Approved title and description; a share image in the CV's look; the stub's while unlisted |
| Graceful degradation | PASS | Each source removed in turn still builds (SC-008); scripts off, the page is complete |
| Visualisations first | PASS | The panel shows the fundraising progress as a bar, with the countdown as the panel's hero figure |
| Tech constraints | PASS | Astro on Cloudflare; no new service or dependency; $0 |
| Build gate from day one | PASS | The text file's schema and approval in `validate-data` and the build's first hook; the guards in the build and `scan-privacy` |
| Broader CI deferred | PASS | The existing path-filtered `tests.yml`, its filters gaining `src/home/`, `data/home/` and `schemas/home/` |

**Gate result: PASS, no violations.** Nothing needs Complexity Tracking.

### Re-check after the design (part two)

Still **PASS, no violations**. What the design added, against the principles it touches:

- **VII (modular sections):** the design keeps each section's identity in its section. Running's door is
  Running's own component (`theme-running` on its root, so the warm tokens stop at its edge); the CV and Writing
  publish plain values. `check-boundaries` gains the `home` area, so the composition root can reach only
  `src/sections/<x>/home/**`, and nothing may import `src/home/` (contracts/section-entries.md). Two pieces move
  to `src/shared/` because the home page may not reach into the CV: `canonicalJson` (the approval hash) and the
  professional theme. Both are now site-wide plumbing with their own tests, which Principle VII names as shared.
- **VI (privacy):** the private-terms list reaches CI only as a masked secret, is read by one shared reader,
  and is never printed; a deploy build without it fails (contracts/guards.md). The photo stays out until
  approved, stripped of metadata, its bytes in the approval hash.
- **VIII (voice):** one approval over every word of `data/home/page.yaml`, written by `approve-story --home`
  only after his yes; Writing's line and the CV's headline and pitch are reused, not rewritten.
- **V (graceful degradation):** every part of the door and the hero is optional, the previews prove each
  absence (`no-*` states), and a missing `data/home/page.yaml` stops only a listed build, never today's.
- **Spec 005 (FR-025):** whichever merges first, `WRITING_LINE` is the one copy of Writing's line, and the
  door replaces the stub's line at go-live.

## Project Structure

### Documentation (this feature)

```text
specs/006-home-page/
├── spec.md              # Merged as #192; amended here with the owner's 13 Dec picks
├── plan.md              # This file
├── research.md          # Phase 0: the choices, options, recommendations and the owner's picks
├── data-model.md        # Phase 1: the home text, the photo and what's derived at build time
├── quickstart.md        # Phase 1: how each part is proven, previews to go-live
├── contracts/           # Phase 1: routes, the text file, the sections' entries, the guards
└── tasks.md             # Phase 2 (/speckit-tasks), not created here
```

### Source Code

```text
src/home/                          # the site's composition root (research.md R1)
├── HomePage.astro                 # header, hero, doors, lists, footer (contracts/routes.md)
├── Hero.astro, Lists.astro        # the hero (layout B) and the two lists
├── integration.ts                 # astro:build:start: loads and checks the text, runs the guards
├── text.ts                        # loadHomeText(): schema, approval hash, file checks
├── lists.ts                       # until conditions for the build day (Europe/London)
├── card.ts                        # the share image's card (the shared card, display font)
├── guards/
│   ├── job-seeking.ts             # the committed phrase list (FR-018)
│   └── links.ts                   # no link to a page the build won't publish
└── routes/                        # injected at / and /og/site.png by listed (R2, amended 14 Dec)
    ├── stub.astro, stub-card.ts   # today's src/pages/index.astro and og/site.png.ts, moved unchanged
    └── index.astro, card.ts       # the new page and its card's endpoint (the card itself: ../card.ts)
src/sections/cv/home/hero.ts       # homeHero() (contracts/section-entries.md)
src/sections/running/home/RunningDoor.astro
src/sections/running/components/StaleNotice.astro   # extracted from LastUpdated.astro
src/sections/writing/home/state.ts # writingHome(), WRITING_LINE
src/shared/design/professional.css # .theme-professional, lifted from the CV (research.md R6)
src/shared/format/canonical-json.ts# canonicalJson and sha256Hex, lifted from the CV's hashes.ts
src/shared/privacy/private-terms.ts# one reader: PRIVATE_TERMS or the local file
src/shared/og/render.ts            # gains font: 'display'
data/home/page.yaml                # the approved words (contracts/home-text.md)
schemas/home/page.schema.json      # and schemas/fixtures/home/page/{valid,invalid}/
scripts/approve-story.ts           # gains --home
scripts/add-home-photo.ts          # later, with the photo
scripts/check-boundaries.ts        # gains the home area
scripts/scan-privacy.ts            # home redaction, phrases and private terms over dist/index.html
.github/actions/gate/action.yml    # gains the private-terms input; gate.yml and refresh.yml pass the secret
tests/fixtures/home-preview/       # the preview states (contracts/routes.md)
tests/unit/home/, tests/e2e/home.spec.ts, tests/a11y/home.spec.ts
```

Also touched, per the `owner-data-file` skill's new-area list: `scripts/gen-types.ts`, `scripts/validate-data.ts`,
`tests/contract/schemas.test.ts`, `tests/helpers/scratch-site.ts`, `.github/workflows/tests.yml`'s filters,
`.gitattributes`, `astro.config.mjs` (the home integration and the preview routes).

**Structure Decision**: the existing single Astro project. The home page is a third area beside `src/shared/`
and `src/sections/`, held by `check-boundaries`; each section publishes a `home/` folder and keeps everything else
private.

### Suggested slices (for /speckit-tasks)

1. **Foundations**: the boundary area, `canonicalJson` and the professional theme lifted to `src/shared/` (with
   the `dist/` comparison), `StaleNotice` extracted, the private-terms reader and the `PRIVATE_TERMS` secret.
   Nothing visible changes. *tasks.md (14 Dec) adds the text file's schema, loader and approval and the guards
   here, so slice 1 is "files and checks" and slice 2 the page.*
2. **The page in previews**: the sections' home entries, ~~the text file, schema and approval,~~ the page and its
   card, ~~the guards,~~ the previews and their tests, over made-up words in the preview fixtures only (no
   `data/home/` yet). Deploys still serve the stub.
3. **The words**: drafted from `VOICE.md`, approved in question rounds, `approve-story --home`, the owner's
   review on his phone. Still unlisted.
4. **Go-live**: spec 004's T118 flips the switch; the photo follows when approved.

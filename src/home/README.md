# The home page

Spec 006 (`specs/006-home-page/`). The page at `/`: the site's header with its menu, a hero that sends a
recruiter to the CV, Running's door (a live panel of the race, the fundraising and the latest run),
Writing's door once Writing has a published piece, two short lists (*What I'm building*, *What's
coming*) and the footer. The look is the CV's (`src/shared/design/professional.css`); Running's door keeps
Running's warm colours.

Until the CV is listed, deploy builds serve today's stub at `/` and nothing here is visible: the new page
is seen only in `SHELL_PREVIEW=1` previews.

## Its boundary

The home page is the site's composition root, not a section (FR-002). `scripts/check-boundaries.ts` holds
it to this (contracts/section-entries.md *The boundary rule*):

| From | May import |
|---|---|
| `src/home/**` | `src/home/**`, `src/shared/**`, and each section's `src/sections/<x>/home/**` entry |
| anything else | never `src/home/` |

Each section publishes what the home page may read, and keeps everything else private:

| Section | Entry | Gives |
|---|---|---|
| CV | `src/sections/cv/home/hero.ts`, `settings.ts` | `homeHero()`: the name, headline, pitch, LinkedIn address and `listed`, through `loadCv()`, so they are the CV page's by construction (SC-004); `cvHomeSettings()`: `listed` and the share image's words, read while the config loads |
| Running | `src/sections/running/home/RunningDoor.astro` | The door, script-free, from Running's own loaders and words; its props are the heading, link label, `today`, `now` and a `store` |
| Writing | `src/sections/writing/home/state.ts` | `writingHome()`: `live` once Writing's store accepts a brief (a take still `by: agent` never counts), and `WRITING_LINE`, the one copy of Writing's approved line |

Removing a section means deleting its `home/` folder and its import here (SC-008).

## The files here

| File | What it is |
|---|---|
| `HomePage.astro` | The page: `Base` with the professional theme and fonts, the `Site` menu ("CV" while listed, "Running", "Writing" while live), the hero, the doors and the lists. Everything comes in as props, so the route and the previews render the same page |
| `Hero.astro` | The photo beside the name (72 px on a phone, 160 px from 48rem), the name as the only `<h1>`, the headline, **Read my CV** and LinkedIn, then the pitch (layout B, research.md R11) |
| `Lists.astro`, `lists.ts` | The two lists; an item's `until` (a date, shown up to the day before, or `writing-live`) is applied for the build day in Europe/London, and an empty list isn't rendered |
| `card.ts` | The share image: the shared card in the display face and the professional colours, the name and the CV's headline (research.md R9) |
| `text.ts`, `schemas.ts`, `generated/` | The page's own words: `loadHomeText()` and `homeSha256()` |
| `guards/` | The build's refusals over the words (below) |
| `validate.ts` | `validate-data`'s check of `data/home/` |
| `integration.ts` | The switch and the build's first hook (below) |
| `routes/` | What the switch injects: `stub.astro` and `stub-card.ts` (today's page and card, moved unchanged), `index.astro` and `card.ts` (the new page and its card over the real data) |

## Its words: `data/home/page.yaml` and the approval

Every word on the page that isn't the CV's or a section's is in `data/home/page.yaml`: the title,
description and share image's text alternative, the two hero labels, the doors' headings and link
labels, and the two lists (contracts/home-text.md; `schemas/home/page.schema.json`). The owner approves
the whole file in in-chat question rounds; then `node scripts/approve-story.ts --home` writes
`approved.date` and `approved.sha256`, the sha256 of the canonical JSON of every other field (with the
photo's bytes once there is one). Any later change, one character included, needs a fresh approval.

The file arrived in slice 3, approved on 16 Dec 2026; the headshot (`data/home/headshot.jpg`) comes in its
own approved change, only through `node scripts/add-home-photo.ts --source=<path outside the repo>
--alt="..." --crop=<left>,<top>,<size> [--replace]` (`scripts/lib/photo.ts`: upright, cropped to the
square, long edge capped at 2,400 px, no metadata, re-checked; `scan-images` checks it again in the
gate). It writes `photo: { file, alt }` into `page.yaml` and leaves `approved` alone, so the text is
refused until the owner approves the photo and its alt text and `approve-story --home` runs. Nothing
else may sit in `data/home/`.

## The refusals, and where each runs

Each names the file, list, item and field, never the text or the term (contracts/guards.md).

| Refusal | `validate-data` (every PR) | The build's first hook (listed builds) | `scan-privacy` (built `dist/index.html`) |
|---|---|---|---|
| No `data/home/page.yaml` while the CV is listed | | Yes | |
| Schema, a stray file, a missing photo | Yes | Yes | |
| Text changed since its approval | Yes | Yes | |
| A job-seeking phrase (FR-018) | Yes | Yes, and in the share image's words | Yes |
| A private term (FR-016) | Yes (warns with no list) | Yes, and in the share image's words | Yes |
| A link to a page the build won't publish (`/cv/` while unlisted, `/writing/` while Writing isn't live) | | Yes | |

The hook runs at `astro:build:start`, before Astro empties `dist/`, so a refusal leaves the last good
build. The private terms come from `PRIVATE_TERMS` (the `PRIVATE_TERMS` Actions secret in CI) or the
local file `src/shared/privacy/private-terms.ts` names; with neither, a build that will be deployed
fails and any other warns. The drills are `tests/e2e/home-guards.spec.ts`; the unit tests
`tests/unit/home/`.

## The switch

One setting decides: `listed` in `data/cv/page.yaml` (FR-024). While the config loads, the integration
injects `/` and `/og/site.png` from `routes/`: the stub's page and card while the CV is unlisted or
absent, the new page's once it is listed. An unlisted build never imports the new page, so the stub's
HTML and CSS stay byte for byte as they were (Astro ships the styles of every component a page imports,
rendered or not); the PR routine's `dist/` comparison checks it, and `tests/e2e/cv-launch.spec.ts`
builds a copy each way (SC-006). Go-live is spec 004's T118: the export that sets `listed: true`.

## The previews

`SHELL_PREVIEW=1` builds add `/home-preview/<state>/` and `/og/home-preview-<state>.png`
(`tests/fixtures/home-preview/`): per state, a made-up CV from `tests/fixtures/cv-preview/`, a made-up
Running tree and home text from `generate.ts` (each state from a seed of its own), and Writing either
live (`tests/fixtures/writing-preview/first/`) or absent, with "today" pinned to 10 Nov 2026. Every word is
made up. The states: `typical`, `no-photo`, `no-linkedin`, `long`; `no-fundraising`, `no-runs`,
`no-running`, `stale`, `stale-figures`, `race-day`, `after-race`, `finished`, `exceeded`; `writing-live`,
`writing-not-live`.

One more, `/home-preview/real/` (`realHome()` in `store.ts`), is the page over the repository's own data:
the real CV's hero, the approved `data/home/page.yaml`, Writing's and Running's real state, for the build
day, with only `listed` forced on. It is what `/` will show once the CV is listed, for the owner's review
on his phone before go-live (quickstart.md §5): `npx astro preview --host` after a `SHELL_PREVIEW=1`
build, then the laptop's address on the home network.

```powershell
node tests/fixtures/home-preview/generate.ts
$env:SHELL_PREVIEW='1'; npm run build; npx astro preview
```

Then `http://localhost:4321/home-preview/typical/`. The browser checks are `tests/e2e/home.spec.ts` and
`tests/a11y/home.spec.ts`.

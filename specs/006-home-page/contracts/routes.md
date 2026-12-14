# Contract: the home page, its share image and previews

## `/` and `/og/site.png`

The home integration (`src/home/integration.ts`) injects `/` and `/og/site.png` from `src/home/routes/`, one pair
by `listed` (research.md R2, amended 14 Dec): `stub.astro` and `stub-card.ts` (today's `src/pages/index.astro` and
`src/pages/og/site.png.ts`, moved unchanged) or `index.astro` and `card.ts`. An unlisted build never imports the new
page, so the stub's HTML and CSS stay as they are. This replaces the plan's first reading, that `src/pages/index.astro`
and `src/pages/og/site.png.ts` stay the entry points (Lighthouse's "site home" type and
existing tests name them) and branch inside; neither turned out to need the files. `listed` is read once, through
`cvSettings()`:

| `listed` | `/` | `/og/site.png` |
|---|---|---|
| false, or no CV | Today's stub, exactly as on `main` (with spec 005's Writing line if it has merged: FR-025) | The stub's card, unchanged |
| true | The new page, from `src/home/HomePage.astro` | The new card (below) |

Unlisted, no built page contains a link to `/cv/` (SC-006); the stub has none, and the new page, which has
two, isn't built at `/`.

## The new page (listed)

`Base` with `theme="theme-professional"`, the approved `title` and `description`, `/og/site.png` and `share_alt`.
The display and text fonts by `<Font>`, the display one preloaded (research.md R6). In this order:

1. **Header** (the shared one, `Base`'s `nav` slot): the site name, then `Nav` labelled "Site" with "CV"
   (`/cv/`), "Running" (`/running/`) and, once Writing is live, "Writing" (`/writing/`). The labels are the
   sections' names, not new text. The menu stays on one line at 320 px (FR-004).
2. **Hero** (`<section aria-labelledby>`): the photo when approved (`Picture`, AVIF and WebP with a JPEG
   fallback, 1x and 2x at its box, `loading="eager"`, width and height set, `alt` from `photo.alt`); the name
   as the page's only `<h1>`; the headline; the links, **Read my CV** (`hero.cv_label`, a primary button) and,
   when `linkedin` is set, LinkedIn (`hero.linkedin_label`, a secondary button); then the pitch's paragraphs
   (FR-006, FR-007; research.md R11 layout B).
3. **Doors**: Running's door (contracts/section-entries.md), then Writing's when live. Side by side from
   48rem when both show; Running alone takes the full width.
4. **Lists**: *What I'm building*, then *What's coming*, each an `<h2>` and a `<ul>`, side by side from 48rem,
   items whose `until` has passed left out, an empty list left out.
5. **Footer**: the shared one.

Every link has a name of its own (no two "read more"). No script beyond the shared `Nav`'s inline one, no
third-party request, nothing that scrolls sideways at 320 px (FR-021 to FR-023, SC-007).

## The new card (listed)

1200 x 630 from the shared card (`src/shared/og/render.ts`), gaining a `font: 'display'` option (Space Grotesk
700 from its `@fontsource` package, as the CV's card reads it) and the professional colours: the name as the
title and the CV's headline as the subtitle, no photo (research.md R9). The PNG is opened and looked at before
the PR is raised.

## Previews (`SHELL_PREVIEW=1` only)

`/home-preview/<state>/` and `/og/home-preview-<state>.png`, injected by `shellPreview` in `astro.config.mjs`
from `tests/fixtures/home-preview/`, each state a made-up CV export (imported through the real `import-cv`), a
made-up Running tree, a made-up Writing tree, a made-up `data/home/page.yaml` (approved with the real hash
function) and `PREVIEW_TODAY`:

| State | Shows |
|---|---|
| `typical` | Everything: photo, LinkedIn, Writing live, an open campaign, runs |
| `no-photo`, `no-linkedin` | The hero without each |
| `writing-live`, `writing-not-live` | The door and header item each way; `writing-live` items each way |
| `no-fundraising`, `no-runs`, `no-running` | The door with parts missing, and with nothing but its heading and link |
| `stale` | The notice from the runs; `stale-figures` the notice from the campaign alone |
| `race-day`, `after-race`, `finished`, `exceeded` | The countdown's other words; the final total without Donate; the bar full with the real figures |
| `long` | A long headline and list items at 320 px |
| `real` | The real CV text and Running data with the switch forced on, for the owner's phone review (research.md R2) |

Deploy builds never set `SHELL_PREVIEW`, so no preview reaches the live site.

## The owner's phone review (before go-live)

The PR carries screenshots of `/home-preview/real/` (phone and desktop, light and dark). For the phone itself,
the agent builds with `SHELL_PREVIEW=1` and starts `astro preview --host` on the laptop, then gives him the
laptop's address on the home network (`http://<laptop-ip>:4321/home-preview/real/`) to open on his phone; it
stops the server when he's done. Nothing is deployed.

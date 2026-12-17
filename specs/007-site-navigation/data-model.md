# Data Model: Site Navigation

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

No stored data, schema or data file changes. Everything here is derived at build time from settings the site
already has (the CV's `listed`, Writing's published briefs, Running's list of areas).

## NavItem (existing type, moves to `src/shared/layout/nav.ts`)

| Field | Type | Rule |
|---|---|---|
| `label` | string | A label already in use (Principle VIII: no new text) |
| `href` | string | A site path with a trailing slash |

## Site menu flags

| Field | Source | Read by |
|---|---|---|
| `cvListed` | `data/cv/page.yaml` `listed`, via `cvHomeSettings(root)` (CV's `home/` entry) | `src/home/integration.ts` at config time |
| `writingLive` | `data/writing/` with at least one accepted brief, via `writingHome(root).live` | the same |

## Site menu (`siteMenu(flags): NavItem[]`, `src/home/site-menu.ts`)

The one definition (FR-002). In order, each only when its condition holds:

| Label | Href | Shows |
|---|---|---|
| CV | `/cv/` | while `cvListed` |
| Running | `/running/` | always |
| Writing | `/writing/` | while `writingLive` |

- Delivered to every page as `virtual:site-menu` (the build's flags); Base's `menu` prop overrides it in
  previews and tests (research.md R4).
- Never empty (Running always shows); one item is a valid menu (spec edge case).

## Current location (per page, at render)

| Part | Value | Marks |
|---|---|---|
| `path` | `Astro.url.pathname` | a link whose href equals it: `aria-current="page"` |
| `section` | Base prop: `/cv/`, `/running/`, `/writing/`, or none | the menu link with that href, when not the page itself: `aria-current="true"` |
| `current` | SectionNav prop: the area a page sits under (`SectionLayout`'s existing `current`, e.g. Training for a run) | that tab: `aria-current="true"` |

State per page type:

| Page | Site menu mark | Tab row |
|---|---|---|
| `/` (home or stub), 404 | none | none |
| `/cv/` | CV `page` | none |
| `/running/` | Running `page` | Running row, Overview `page` |
| A Running area (`/running/goals/` ...) | Running `true` | that area `page` |
| A run, a year, a race, a story chapter | Running `true` | its area (Training, Races, Story) `true` |
| Writing's list `/writing/` | Writing `page` | Writing row, the list `page` |
| Writing's strand intro | Writing `true` | the intro `page` |
| A brief | Writing `true` | the intro `true` |

## Section navigation items

- **Running**: `runningAreas` from `src/sections/running/integration.ts`, filtered by `inNav`, as today; a new
  area appears by itself.
- **Writing**: the list (`listPath`) and the strand's introduction (`strandPath`), titled by their own titles,
  as `WritingNav` does today.

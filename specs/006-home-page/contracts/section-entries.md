# Contract: what each section publishes for the home page

The home page reads each section only through that section's `home/` folder (research.md R1, R3; FR-002).
Each entry is tested inside its own section; the home page imports them explicitly from `src/home/`.

## The boundary rule (`scripts/check-boundaries.ts`)

A third area joins `shared` and the sections: `home` (`src/home/**`). The rules become:

| From | May import |
|---|---|
| `src/shared/**` | `src/shared/**` only |
| `src/sections/<x>/**` | Its own section and `src/shared/**` |
| `src/home/**` | `src/home/**`, `src/shared/**`, and `src/sections/<x>/home/**` for any section |

Nothing outside `src/home/` may import `src/home/` (its routes live inside it since 14 Dec: routes.md). `tests/unit/check-boundaries.test.ts`
gains a case for each row, allowed and refused.

## The CV: `src/sections/cv/home/hero.ts`

```ts
export interface HomeHero {
  name: string;
  headline: string;
  /** The pitch block's paragraphs, unchanged. */
  pitch: string[];
  linkedin?: string;
  listed: boolean;
}
/** Undefined when there's no CV. Throws as CvStore does (an unapproved item stops the build). */
export function homeHero(store?: CvStore): HomeHero | undefined;
```

Built on `loadCv()` (`src/sections/cv/data/cv.ts`), so the hero's headline and pitch are the CV page's by
construction (SC-004).

## Running: `src/sections/running/home/RunningDoor.astro`

```ts
export interface Props {
  heading: string;      // page.yaml running.heading
  linkLabel: string;    // page.yaml running.link_label
  today?: string;       // YYYY-MM-DD, Europe/London; tests pin it
  now?: Date;           // the build time; tests pin it
  store?: RunningStore; // Running's store; previews and tests pass a made-up one (added 14 Dec, tasks.md)
}
```

Script-free. Its root carries `theme-running`, so Running's warm tokens apply inside the door only, in light,
dark and forced colours. It renders, from Running's own loaders and words (data-model.md *Running door*): the
race and countdown, `FundraisingFigures` (with `donateFirst`, so Donate follows the total), the latest run, one
"Last updated" line and the stale notice, and the link to `/running/`. The figures' accessible text is
Running's ("£250 raised of £1,000", the bar's value text, "3 supporters").

**Extracted so the words stay one source** (research.md R4): the stale notice's markup and sentence move out of
`LastUpdated.astro` into `src/sections/running/components/StaleNotice.astro`, used by both; `LastUpdated.astro`
and Running's pages render exactly as before (a `dist/` comparison proves it).

## Writing: `src/sections/writing/home/state.ts`

```ts
/** Approved by the owner on 8 Dec 2026 (spec 005, T089). */
export const WRITING_LINE = 'Agentic Perspectives, a weekly brief on where agentic software engineering is heading.';

export interface WritingHome {
  live: boolean;
  href: '/writing/';
  line: string;
}
export function writingHome(root?: string): WritingHome;
```

`live` is true once `data/writing/section.yaml` exists and Writing's store holds at least one brief it accepts
(a take still `by: agent` never counts). If spec 005's stub line merges first, the stub reads `WRITING_LINE` too,
so the site has one copy of those words (FR-013, FR-025). With Writing absent (no section folder), `live` is
false and nothing else changes.

## Removing a section later

Delete its `home/` folder and its import in `src/home/`; the home page still builds (SC-008). No section
imports anything of the home page.

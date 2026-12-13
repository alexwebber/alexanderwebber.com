# Data Model: Home Page

Phase 1 of [plan.md](plan.md). The file the owner approves is in [contracts/home-text.md](contracts/home-text.md),
what each section publishes for the home page in [contracts/section-entries.md](contracts/section-entries.md);
this page describes the entities, their rules and how they relate. Every example is made up.

The home page stores one thing of its own, its words (and later its photo), in `data/home/`. Everything else is
read at build time through what the CV, Running and Writing publish, and nothing is stored that a section
already holds.

## Stored: the home page's own files (`data/home/`)

### Home text (one: `data/home/page.yaml`)

The page's own words, approved as one set (research.md R7). Owner-approved text: drafted from `VOICE.md`, put to
him in in-chat question rounds, written exactly as approved, then `approve-story --home` writes `approved`.

| Field | Rules |
|---|---|
| `title` | The page's `<title>`, one line, <= 60 characters (FR-003) |
| `description` | The meta description, one line, <= 160 characters (FR-003) |
| `share_alt` | The share image's text alternative, one line, <= 160 characters. The image itself shows the name and the CV's headline, which are the CV's approved text (research.md R9) |
| `hero` | `{ cv_label, linkedin_label }`: the two links' words, each <= 30 characters (FR-007) |
| `running` | `{ heading, link_label }`: the door's heading and its link to `/running/`, each <= 40 characters. The figures' words and Donate's label are Running's own (FR-010) |
| `writing` | `{ heading, link_label }`: as for Running. The line saying what Writing is comes from Writing (FR-013) |
| `building` | A List: *What I'm building* (FR-014) |
| `coming` | A List: *What's coming* (FR-015) |
| `photo` | Optional `{ file, alt }`: `file` is a name in `data/home/` (`headshot.jpg`), `alt` one line <= 160 characters (FR-008). Added in the photo's own approved change |
| `approved` | `{ date, sha256 }`: the date the owner said yes and the hash below. Required |

**List** (`building`, `coming`)

| Field | Rules |
|---|---|
| `title` | The list's heading, <= 40 characters |
| `items` | 1 to 5 List items, in reading order |

**List item**

| Field | Rules |
|---|---|
| `id` | Lower-case letters, digits and hyphens; unique within its list (refusal messages name it) |
| `text` | One line, <= 140 characters, plain text (no links or markup inside) |
| `link` | Optional site path (`/running/`, starting and ending with `/`), only to a page the build has (FR-014: nothing unpublished is linked); no outside address |
| `until` | Optional end condition (research.md R13): a date `YYYY-MM-DD` (the item shows up to and including the day before) or `writing-live` (shows until Writing has a published piece). The closed list grows only by a spec change |

**The approval hash** is the sha256 of the canonical JSON (the CV's `canonicalJson` in
`src/sections/cv/domain/hashes.ts`, lifted to `src/shared/` with its tests, since the home page may not import a
section's internals) of every field above but `approved`, as YAML 1.2 parsed them; with a photo, `photo.bytes`
(the sha256 of the file's bytes) is added to the hashed object, so a photo swapped under the same name needs a
fresh approval. A field absent is absent from the JSON, never null.

**Who changes it:** the agent writes the approved words; any later edit, including one character, needs a fresh
approval in a question round, then `approve-story --home`.

### Photo (`data/home/headshot.jpg`, later)

The owner's approved headshot, written by `scripts/add-home-photo.ts` through `scripts/lib/photo.ts`: oriented,
long edge capped at 2,400 px, every metadata field stripped, re-checked (FR-008, research.md R10). Named in
`page.yaml`'s `photo.file`; its bytes are in the approval hash. Any other file in `data/home/` is refused.

## Derived at build time (never stored)

### Hero view (from the CV's `home/hero.ts`)

| Field | From |
|---|---|
| `name` | `Page.name` |
| `headline` | `Page.headline` |
| `pitch` | The pitch block's paragraphs, unchanged (FR-006, SC-004) |
| `linkedin` | `Page.linkedin`, when set (FR-007) |
| `listed` | `Page.listed` (FR-024) |

Read through `CvStore`, so every approval and the CV's own rules have held before the home page sees it. No CV
(no `data/cv/page.yaml`): undefined, and the home page builds as the stub.

### Running door (from Running's `home/RunningDoor.astro`)

| Part | From | Shown when |
|---|---|---|
| Race name and date | `loadLanding().focus.race` | A focus race is set |
| Countdown words | `countdownText(focus.days)`: "163 days to go", "1 day to go", "Race day", "Result coming soon" (the build day's, without `Countdown.astro`'s script) | A focus race is set |
| Raised, target, supporters, bar | `FundraisingFigures` over `loadLanding().fundraising` (the focus race's campaign) | The campaign has published figures |
| Donate | `campaign.page_url`, inside `FundraisingFigures` | The campaign isn't finished |
| Latest run: date, distance, pace | `loadLanding().latest`, formatted as `RunCard` does (date only, never time of day or place) | Any run is published |
| Last updated | `buildFreshness().lastSuccessAt`, as a date (`formatDate`) | A refresh has succeeded |
| Stale notice | Either the runs' `lastSuccessAt`, or an open campaign's `lastReadAt` (`isStale`), older than `stale_after_hours` at build time | Either is stale |
| Link to `/running/` | Always | Always |

The door takes the approved heading and link label as props, and `today` and `now` (tests pin both).

### Writing state (from Writing's `home/state.ts`)

| Field | Rules |
|---|---|
| `live` | `data/writing/section.yaml` exists and at least one brief passes Writing's store (a take still `by: agent` never counts) |
| `href` | `/writing/` |
| `line` | Writing's approved one-line description (8 Dec), held in Writing's home entry |

### The page's state

| Input | Effect |
|---|---|
| `listed` false, or no CV | Deploy builds serve the stub at `/` and `/og/site.png` keeps the stub's card. The new page exists only in `SHELL_PREVIEW=1` builds |
| `listed` true | The new page and its card at `/` and `/og/site.png`; the header's "CV" and **Read my CV** link `/cv/` |
| `linkedin` absent | No LinkedIn link |
| `photo` absent | The hero lays out without it |
| Writing `live` false | No Writing door, no "Writing" in the header, `writing-live` items still show |
| Running's data missing in part or whole | The door drops what's missing; with no focus race and no figures it keeps the heading and link only |

## Rules across entities

- The hero's headline and pitch are the CV's, never copied into `data/home/`.
- No `link` in a list item points at `/cv/` while the CV is unlisted, or at `/writing/` while Writing isn't live
  (the build refuses either, naming the list and item).
- An item whose `until` has passed for the build day (Europe/London) isn't rendered; a list left empty isn't
  rendered, heading included.
- Every refusal names the file, list, item and field, never the text (a sentinel test proves it).

# Running section

A self-contained section (constitution Principle VII): it owns its pages, components, data
store, validation and share images, and uses only `src/shared/` (layout, design system, charts,
formatting and the generic storage machinery).
`integration.ts` injects each area's routes (an area joins its registry when it ships); `astro.config.mjs` is the one line that
adds the section to the site.

This is the section's graduation design note (T110, for the MVP: Goals and the landing page;
extended for Training and run detail, US3, Races and PBs, US4, Health, US5, and Fundraising,
[specs/002-fundraising](../../../specs/002-fundraising/), T109 there).
The contracts it builds on are [routes](../../../specs/001-running-section/contracts/routes.md),
[data files](../../../specs/001-running-section/contracts/data-files.md) and
[pipeline](../../../specs/001-running-section/contracts/pipeline.md) (freshness endpoint), and
fundraising's own [contracts](../../../specs/002-fundraising/contracts/). The shared plumbing's note
is [`src/shared/README.md`](../../shared/README.md).

## Contract

- **Input:** only the store (`RunningStore` over `data/running/`): published runs and health
  series, campaign figures, the owner's YAML (goals, upcoming races, races, run overrides, manual
  Garmin metrics, lab results, campaigns, approved stories, `section.yaml`) and `refresh.json`. No
  page calls a third-party API (Principle III).
- **Output:** static pages and share images, built for one Europe/London "today". The pages
  are `/running/`, `/running/goals/`, `/running/training/`, `/running/training/<year>/`,
  `/running/runs/<id>/`, `/running/races/`, `/running/races/<slug>/` (plus each mapped race's
  `route.json`), `/running/health/` and, once a campaign has figures, `/running/fundraising/`; the
  share images are `/og/running.png`, `/og/running-goals.png`, `/og/running-training.png`,
  `/og/running-races.png`, `/og/running-health.png`, `/og/running-fundraising.png` (with the
  fundraising page), one per race
  (`/og/running-races-<slug>.png`), and the shared `/og/running-year.png` and
  `/og/running-run.png`.
- **Figures mean what the owner's Garmin Connect means** (owner review, 2026-10-23):
  - **Best efforts** use timer time (watch pauses left out); races use the official time.
  - **Weight and body fat** are 7-day averages throughout a card.
  - **Garmin's predictions** are "at current fitness", dated, not race-day forecasts.
  - **Race targets** read "sub-3:20" and count only a time under 3:20:00 to the second.
  - **Unreached targets** never show as beaten or as 100%.
  - **Heart-rate zones** are Garmin's own five, read from the watch's original FIT file, with
    Garmin's names and bpm ranges (owner, 2026-10-24). Time below zone 1 is left out, as on
    Garmin Connect's chart; time above the top boundary counts in zone 5.
  - **Health headlines** for body fat, resting HR and HRV are 7-day averages, labelled so; each
    reading is a faint dot under the average line. Weight is only ever its 7-day average.
  - **Fitness, fatigue and form** are intervals.icu's model, never called Garmin's training load,
    and their chart starts 42 days after intervals.icu's history does.
  - **Training totals** count treadmill runs; average pace is distance-weighted; a period's
    elevation is the sum of the runs that recorded it, else "Not recorded".
- **Goal logic is pure** (`domain/`): every function takes "today" as an argument, so tests pin
  dates without a clock.

## Failure behaviour

- **Bad owner data stops the build, not the site.** `integration.ts` validates everything in
  `astro:build:start`, before Astro empties `dist/`, so the deploy keeps the last good build.
  The error names the file, entry and field (FR-070).
- **Missing data renders as "no data yet",** never as zeros. Examples: a goal with no effort, the
  training build before the first run, a page before `section.yaml` exists. On a run page each
  panel (charts, zones, splits, best efforts, dynamics) and each figure is left out when the
  watch didn't record it (FR-048).
- **Stale data says so.** "Last updated" and the stale notice are decided at build time, then
  corrected by the freshness script. If `/running/api/freshness` fails, the build-time text
  stays (FR-005/006/074). A build that deploys (Gate on `main`, Refresh) first reads both live
  freshness routes (`scripts/live-freshness.ts`) and takes the later of each and the committed value,
  so a merge long after the last data commit doesn't ship a false notice; a real outage leaves the live
  value old too, and the notice shows. If the live routes don't answer, the committed values stand. The SC-003 drill (`tests/e2e/stale.spec.ts`) builds a scratch copy of
  the site with 7-day-old freshness and checks the gate passes, every Running page carries the
  notice in its HTML, and a 503 or no JS keeps the build-time text.
- **A missing page is the site's own 404** (`src/pages/404.astro`, served with a 404 status by
  `not_found_handling` in `wrangler.jsonc`), with links home and to Running. A run the owner hides
  (`run-overrides.yaml`) or a mistyped address lands there, not on a blank page.
- **Day-based text follows the UK date.** The 00:17 UTC refresh deploys daily (T105), and
  `Countdown` corrects the day count in the browser.
- **Without JavaScript** every figure, chart table and goal is still there. JS only refreshes
  "Last updated", "Figures updated" and the countdown. The week/month/year, all runs/races only and
  distance/time switches are CSS (`:has()` over native radios, shared `Toggle`).

## Tests and budgets

- **Vitest** (`tests/unit/`, `tests/contract/`): goal evaluation and card text (`goals.test.ts`,
  `goal-cards.test.ts`), races, weeks, periods, manual metrics, attribution, the landing,
  training, run and health pages rendered with only `Date` faked (`landing.test.ts`,
  `training.test.ts`, `run-detail.test.ts`, `health.test.ts`), data validation and the schemas.
- **Playwright** (`tests/e2e/`, `tests/a11y/`): each page at 360 px and on desktop, axe (WCAG 2.2
  AA) in light and dark, heading order, and the keyboard path through every link and control.
- **Lighthouse** (`scripts/lighthouse-budget.mjs`, also local on Windows): at graduation every
  built page scored 100 for performance and accessibility on mobile. The landing LCP was
  1.06 s, the largest page 11.2 KB gzip, with no script files and no third-party requests. The
  health page (2026-10-24) scored 100 and 100, LCP 1.21 s, 54.1 KB gzip: its data tables hold
  every reading and the all-time charts every point, so it is the heaviest page and grows by
  roughly 40 KB gzip per year of data. It meets the 150 KB budget for about two more years; before
  then the tables (or the all-time charts) need bounding, e.g. weekly rows past a year.
- **Gate:** the site build, `validate-data`, `check-boundaries`, `scan-images` and
  `scan-privacy`, on every push and every bot commit.
- **Final graduation review (T147, 2026-10-25), the whole section:**
  - **Lighthouse (mobile, local, deploy build):** every page type scored 100 for performance and
    accessibility, with no script files and no third-party requests. HTML+CSS+JS gzip and LCP:
    site home 2.3 KB (0.91 s), landing 11.6 KB (1.06 s), goals 6.6 KB, training 16.0 KB, a year
    page 7.5 KB, a run page 14.2 KB, races 5.6 KB (each 0.90-0.91 s), health 45.7 KB (1.05 s).
    There is no real race page yet; the race preview pages scored 100 at 25-26 KB with the 1.6 KB
    map loader (LCP 1.21 s), and the health preview 100 at 80.6 KB (its synthetic data is denser).
  - **axe (WCAG 2.2 AA tags) on every built page**, not one per type: 216 pages (the deploy pages
    plus the test previews), with every data table open, at 360 px in light and dark and on
    desktop in light: 648 checks, 0 violations. No page logged a console error or a failed request.
  - **SEO:** all 207 deploy pages have a unique title and description, a canonical URL on the
    domain and a share image that exists in `dist/`.
  - **Privacy:** `scan-privacy` 0 findings on the deploy build (CI also checks the R2 run-ID map).
  - **Found and fixed:** a blank 404 on the live site (now the 404 page above), and the health
    keyboard test still expecting "All time" after #59 (it now walks the ranges on offer).

- **Scale (SC-011, T124):** `tests/fixtures/generate-runs.ts` writes 5,000 synthetic runs (every
  series at the 600-point cap) into a scratch copy of the repo, never this one. On 2026-10-24:
  build 48 s for 5,019 pages, 5,032 deployed files (limit 20,000); Lighthouse 100 on the hub
  (LCP 1.15 s, 34.5 KB gzip), a year page (LCP 0.90 s) and a run page (LCP 1.06 s, 19.5 KB).

## Fundraising (specs/002-fundraising)

The fundraising area shows the owner's charity fundraising for a race: the total raised against the
target, the supporters and a Donate link to the JustGiving page, on a landing card and on
`/running/fundraising/`, with the total by day and earlier campaigns.

- **Data:** `data/running/owner/campaigns.yaml` (the owner's, schema `owner/campaigns`) and one
  `data/running/published/fundraising/<campaign-id>.json` per campaign (the bot's, schema
  `published/fundraising-campaign`): one point a day of total, supporters and target, plus
  `last_read_at`. Nothing else from JustGiving reaches the repo (FR-010): no donor, message, amount,
  Gift Aid figure or account identifier, enforced by the ingest allow-list, the strict schema and
  `scan-privacy`. Ingest reads the page through JustGiving's official API every refresh
  (`ingest/README.md`); the website itself is never read (its terms forbid it).
- **Nothing shows before figures** (FR-022, SC-006): a campaign without a published file appears
  nowhere. `integration.ts` adds the area, its route, nav entry and share image only when
  `campaignsWithFigures()` finds one, and the hero keeps its "For <charity>" line until the card
  shows (`Hero.astro`'s `hasCard`).
- **Components:** `FundraisingCard.astro` (the landing card), `FundraisingPage.astro` (the page, with
  the chart of the total by day from `chartPoints()`, its summary and table), `FundraisingFigures.astro`
  (the figures both share), `FundraisingUpdated.astro` ("Figures updated" and the stale notice),
  `CampaignStory.astro` and `PastCampaigns.astro`. Data: `data/fundraising.ts`
  (`loadFundraising(today, store)`: the current campaign is the focus race's, every other is past).
  Rules and words: `domain/fundraising.ts` (amounts round down, FR-063; the phase before or after the
  race, or finished). Share image: `og/fundraising.png.ts`.
- **Freshness:** a read that finds the same figures makes no commit, so the page asks
  `/running/api/fundraising-freshness` (the Worker, `src/worker/fundraising-freshness.ts`) for the
  live last-read time, apart from Running's "Last updated". The stale notice shows after
  `stale_after_hours` (12, shared with Running), and the owner is alerted by an issue after 24 hours
  (FR-005, FR-006). The live time moves only once the site shows the figures JustGiving shows.
- **Adding a campaign** (FR-020): create its JustGiving page, then add an entry to `campaigns.yaml`
  in a PR: `id` (a slug of at most 30 characters, which names its published file and its alert
  label), `race_id` (an id in `upcoming-races.yaml` or a race under `races/`), `charity` (`name`,
  optional `url`, optional `registered` name and number, and an optional `logo`: a `file` in
  `data/running/owner/logos/` and its `alt` text) and `page_url`
  (`https://www.justgiving.com/page/<name>`). The target is never set here: it is read from the page
  (FR-021). For the focus race's campaign, `charity.name` must equal `section.yaml`'s
  `focus_race.charity.name`. The merge starts a refresh, whose first good read publishes the file, and
  the card, page and menu entry appear with that deploy. A mistyped page address opens an alert at the
  first read. To make it current, point `section.yaml`'s `focus_race` at its race; the earlier
  campaign then lists under past campaigns, history intact (SC-009).
- **Marking a campaign finished** (FR-023): set `finished: true` on its entry, in a PR, once donations
  have stopped and before the JustGiving page expires. Reads stop, its file never changes again, any
  open alert closes, and the card and page show "Final total, last updated <date>" with no Donate and
  no stale notice. After race day, before that, the figures lead with "Raised £X for <charity>" and
  the race result once it is recorded (FR-033).
- **Removing a campaign** from `campaigns.yaml` hides it; its published file stays as history (FR-008).
  A journey story chapter linking to `/running/fundraising/` must be edited and re-approved before
  the last campaign with figures is removed, or `check-links` fails every deploy, the bot's included.
- **Previews (tests only):** with `SHELL_PREVIEW=1`, `/fundraising-preview/<state>/` renders the page
  and card over the synthetic campaigns in `tests/fixtures/fundraising-preview/` (`generate.ts`), one
  per state in contracts/routes.md (13 states: active, first day, no target, zero, beaten, stale, race
  day, after the race, after the result, finished, a second campaign, no current campaign, with a
  story).
- **Graduation (T103–T110, 2026-11-01):** the SC-003 drill (`tests/e2e/stale.spec.ts`) adds a campaign
  read 7 days ago and checks the figures, notice and Donate hold with the route failing and with JS
  off, and that each freshness moves only its own notice; the SC-006 drill
  (`tests/e2e/fundraising-none.spec.ts`) builds with a campaign but no figures and finds no trace of
  fundraising. Lighthouse (mobile, deploy build): the landing page 100/100 (LCP 0.90 s, 12.0 KB gzip)
  and the fundraising page 100/100 (LCP 0.90 s, 6.9 KB gzip), no script files and no third-party
  requests. FR-003's isolation covers reads: the gate is shared, and a failed `process` stops
  fundraising's publish step (research.md R4).

## Campaign stories (FR-050 to FR-055)

A campaign may have a story, "Why I'm running for <charity>", on the fundraising page. With no story
the page has no section and no placeholder (FR-044). A story is text an AI helped draft, so it goes
through the owner's approval (constitution Principle VIII):

- **Drafts stay out of the repo.** The owner's raw answers and every unapproved draft stay outside
  it, because the repo is public: not in a file, a PR, a commit message or a test. Previews and tests
  use made-up text only.
- **Facts come from the owner or the site's stored data** (FR-051). Where a draft would need a fact
  neither holds, it asks the owner instead of inventing one.
- **Only approved text enters a PR.** It goes in `data/running/owner/stories/<campaign-id>.yaml`, the
  one place story text lives, as plain text: blank lines separate paragraphs, with no HTML or Markdown,
  and the page renders it escaped.
- **`scripts/approve-story.ts` records the approval, after the owner's explicit yes:**
  `node scripts/approve-story.ts <campaign-id> [--date=YYYY-MM-DD]` writes the `approved` block, the
  date and the sha256 of the text as parsed, and keeps the text and comments. It never prints the
  text, and it reminds whoever runs it to update the JustGiving page.
- **The gate refuses anything else.** `validate-data` stops the update, so the live site stays as it
  was, when `approved` is missing, when the text no longer matches its hash, when the date is in the
  future, or when the file name isn't a campaign's ID. The first two are in the loader, so the store
  and a plain `astro build` refuse them too, before `dist/` is emptied.
- **A revised text repeats all of it:** the owner's approval, the script, a PR, and the JustGiving
  update (FR-054). The site never writes to JustGiving, so the owner pastes the approved text there.

The owner's edits to a draft become lessons in `VOICE.md` when the first story is approved (FR-053).

## Journey story (specs/003-journey-story)

The owner's fitness journey at `/running/story/`, in chapters, oldest first: each with a name, a date
or period, the owner's prose and a "What I learned" box, then a closing section for someone at the
start and a short "not medical advice" note. Text the owner approved, word for word, from owner files
only: no provider, no client JavaScript, no "Last updated" (it isn't a data view).

- **Drafts and raw answers stay outside the repository** (FR-036), as for campaign stories: not in a
  file, PR, commit message or test. Only approved text enters, in the files below. Specs, plans, PRs and
  this note describe the story by its shape only.
- **Files** (`data/running/owner/journey/`, schemas `owner/journey-*`, data-model.md):
  - `chapters/<id>/chapter.yaml`: `id` (the folder's name and the page anchor `#<id>`, a slug set from
    the chapter's name when first written and **never changed**, FR-051), `name`, `when` (a day
    `2001-03-15`, a month `2001-03` or a period `2001-03/2001-09`; shown "15 Mar 2001", "March 2001",
    "March to September 2001"), `order` (only to break a tie on the same start), `prose`, `takeaway`,
    up to two `figures` and up to three `photos`, then `approved`. Its photos sit beside it.
  - `closing.yaml` (`heading`, `text`), `note.yaml` (`text`) and `page.yaml` (`title` at most 70
    characters, `description` at most 160, `share_text` at most 90 with no digit, `link_label`).
  - `section.yaml`'s `story_link` (`href: /running/story/`, `label` equal to `link_label`): the
    landing page's panel.
- **Inline markup**, the only two forms (`domain/journey.ts`, `parseProse`): `{{figure-id}}` places a
  figure (inside a sentence it reads "12.3 kg (Garmin Index S2)"; alone in its paragraph it's set
  apart with its label and date; never the first paragraph), and `[text](/path/)` or
  `[text](/path/#anchor)` links a page of this site (chapters' prose and the closing section only).
  Anything else that looks like markup (a tag, stray braces or brackets, an external link) is refused
  by paragraph number. A value that starts with `*` (Markdown emphasis) is a YAML alias: quote it.
- **Figures**: each has `category`, `label`, `as_of`, the exact approved `text`, and `source`: `owner`,
  or `stored` with a `ref` to the record (a run, a health point, a manual-metrics entry or a race with
  an official time). A stored figure needs the record to exist and to be no earlier than the first of
  its kind; before that only the owner can supply it. `garmin` names the attribution shown beside it
  (a device, `Garmin`, or `derived`), and must match a stored figure's record. The share image carries
  `share_text` only, which can't hold a digit, so no figure reaches it.
- **Approval** works as for campaign stories, per file: `node scripts/approve-story.ts
  --journey=<chapter-id|closing|note|page> [--date=YYYY-MM-DD]`, run **only after the owner's explicit
  yes**, writes `approved.date` and `approved.sha256`: the hash of the file's named fields
  (`JOURNEY_HASHED_FIELDS` in `data/store/files.ts`) as parsed, plus each listed photo's bytes. Line
  endings, comments and fields outside the list don't move it. The loader refuses a file with no
  approval or a changed one, so the store, a plain `astro build` and `validate-data` all stop on it,
  naming the file, entry and field, never quoting text (FR-034, FR-035).
- **Adding a chapter** touches nothing else (SC-008): a new folder named by its id, the approved file,
  then `approve-story --journey=<id>`. **Correcting one**: edit the file, keep its id, and approve it
  again with that day's date; every other chapter's hash is unchanged. **Removing one**: delete its
  folder. Removing the last also needs `story_link` removed (validation refuses a link with no
  chapter); the page, menu item, share image and sitemap entry then go with the next deploy.
- **Links are checked on every deploy** (`check-links`, after the build): a chapter linking to a page
  the build didn't make stops the deploy, the bot's included, naming the chapter. So before a page a
  chapter links to goes away, the chapter is edited and re-approved first. The same goes for a link to
  another chapter's anchor.
- **Photos**: `node scripts/add-chapter-photo.ts --chapter=<id> --source=<path outside the repo>
  --caption="…" --description="…"` strips all metadata, applies the orientation, caps the long edge,
  writes the file beside the chapter and lists it; the chapter then needs approving again (FR-033). At
  approval the owner confirms FR-062: no other people outside races, and no recognisable strangers in a
  race crowd. A photo beside a chapter that its `chapter.yaml` doesn't list is warned about: it's
  neither shown nor approved, but it would be public in git.
- **The reserved video place** is in `StoryChapter.astro`, after the photos and before the takeaway.
  Adding a video touches the chapter schema (a new optional field), the `video` field in the chapter,
  its own approval (a new hashed field or its own hash, decided then), the component, and `scan-*` if
  it brings files. `video` isn't in `JOURNEY_HASHED_FIELDS`, so adding the field to the schema and a
  chapter leaves every approval intact (SC-013, drilled at graduation).
- **What holds back launch**: chapters need the approved `note.yaml` and `page.yaml` (FR-008, FR-039);
  the closing section doesn't. An empty or all-comment journey file is refused, naming it. A chapter
  id that would repeat another element's id on the page (`main`, `story-chapter-list`,
  `story-closing-title`, another chapter's `-title` or `-learned`) is refused before it's approved.
- **Nothing shows before a chapter**: `integration.ts` adds the story area (page, "Story" second in
  the menu, `/og/running-story.png`, sitemap entry) only when `journeyChapterIds()` finds one. "Story" isn't
  repeated in the landing's section links while the panel sits above them.
- **Components**: `StoryPage.astro`, `StoryChapter.astro`, `StoryProse.astro`, `StoryFigure.astro`,
  `ChapterList.astro` (a closed "Chapters" list from four chapters, with "Back to chapters" after each),
  `StoryClosing.astro`, `StoryNote.astro`; styles in `styles/story.css`. Data: `data/journey.ts`
  (`loadJourney`). Share image: `og/story.png.ts`.
- **Previews (tests only)**: with `SHELL_PREVIEW=1`, `/story-preview/<state>/` renders made-up journeys
  from `tests/fixtures/story-preview/` (`generate.ts`, fixed seeds, generated photos): one chapter, three
  chapters, long (12 chapters of about 600 words, with photos), figures, no closing, same day, four
  chapters, photos.
- **Tests and drills**: `tests/unit/journey*.test.ts`, `story-page.test.ts`, `approve-story.test.ts`,
  `check-links.test.ts`, `scan-privacy.test.ts`, `add-chapter-photo.test.ts`,
  `tests/contract/journey-schemas.test.ts`; `tests/e2e/story.spec.ts` and `tests/a11y/story.spec.ts`
  over the previews; `story-none.spec.ts` (nothing before a chapter, SC-002) and `story-launch.spec.ts`
  (menu, Donate on a phone's first screen, growth, a dead link, removal, SC-006, SC-008) on scratch
  copies of the real site.
- **Known limits**: a stored weight or body-fat figure's expected attribution is the scale named in
  `section.yaml` today, since health points don't record their device. If the scale changes, older
  chapters with such figures stop validating until that rule learns the date of the change
  (`BACKLOG.md`).
- **Graduation (T071–T075, 2026-11-06)**, on made-up text: Lighthouse (mobile, local, the budget
  script's settings via `--path=`) gives the `long` preview (12 chapters, photos) 100/100, LCP 0.91 s,
  14.4 KB gzip of HTML and CSS, no script file and no third-party request (its lazy photos load none at
  first); the landing page 100, LCP 1.13 s, 13.0 KB. Zero axe violations in all eight preview states,
  light and dark, in forced colours, and with the chapter list open; Tab reaches every link and
  control in every state; nothing scrolls sideways at 320 px; the same text with JavaScript off. The
  adversarial review found four faults, each fixed with a test: Markdown emphasis (`*word*`, a YAML
  alias) crashed the loader and quoted the word; an emptied journey file passed validation; a chapter
  id could repeat another element's id; an unlisted chapter photo went unnoticed. A gate drill on a
  scratch copy planted each "can it deploy" fault (`spikes/graduation/out/drill.ts`, not kept): every
  one stopped at the step it should, naming the file, and no message quoted the story.

## Known limits

- **Share images are built daily.** Messaging apps cache them, so a shared link can show an
  older day count.
- **Share previews and the screen-reader pass** were the owner's checks at go-live (T111,
  2026-10-24), and both were fine. The fuller hallway test (T148) was skipped: the phase-by-phase
  live reviews on phone and desktop covered it.
- **Training runs share one share image** (`/og/running-run.png`), by design: a per-run image
  would add a file per run for little gain.
- **The health page grows** by roughly 40 KB gzip a year (see the budgets above); bounding its
  tables is in `BACKLOG.md`.

- `components/SectionLayout.astro`: the layout for every Running page. Shared `Base` in the warm
  Running theme (`styles/theme.css`), the section nav from the route registry, the page heading,
  Garmin attribution (below) and "Last updated".
- `components/LastUpdated.astro`: FR-005/006. It shows the build-time value from `refresh.json`
  (or the live site's, in a deploy build: `data/live.ts`), then fetches the live one from
  `/running/api/freshness`.
- `data/store/`: Running's store (contracts/storage.md). `running-store.ts` is the `RunningStore`
  interface, `json-file-store.ts` implements it over `data/running/`, `files.ts` maps each file
  to its schema and loads it, and `schemas.ts` lists the schemas (`RUNNING_SCHEMAS`), whose types
  `scripts/gen-types.ts` writes into `generated/` (gitignored).
- `validate.ts`: the referential checks of contracts/data-files.md on top of the schemas.
  `scripts/validate-data.ts` runs it in the gate.
- `data/load.ts`: the only way Running code reads data (`runningStore()`, `sectionSettings()`,
  `buildFreshness()`). `sectionSettings()` takes section.yaml's defaults from its schema, also
  before the file exists. Every loader (`data/goals.ts`, `landing.ts`, `training.ts`, `races.ts`,
  `health.ts`) takes `today` and a store (default: the site's) and is memoised per store and day
  by `data/memo.ts`, so a test or preview store gets its own results and nothing needs clearing.
  `loadGoals()` evaluates every goal for today.
- `domain/`: pure functions, unit-tested with "today" passed in. `distances.ts` (the named race
  distances, from `schemas/distances.json`, which ingest reads too), `pace.ts` (`formatPace`),
  `efforts.ts` (the Best Effort index), `composition.ts` (body fat's build-time 7-day mean), `manual-metrics.ts` (the owner's
  Garmin training status and race predictions, latest per distance), `goals.ts` (goal status and
  progress, data-model §5) and `goal-text.ts` (the words and figures cards show).
- `links.ts`: a run's and a race's page address (`runHref`, `raceHref`).
- Goals (US2): `pages/goals.astro` at `/running/goals/`, `components/GoalCard.astro`,
  `AchievedGoalCard.astro` and `AsOf.astro`, and the share image `og/goals.png.ts`. The two cards'
  common styles are in `styles/goal-card.css`; `styles/theme.css` also holds `.breadcrumb`.
- Landing (US1): `pages/index.astro` at `/running/`, fed by `data/landing.ts` (`loadLanding()`).
  `components/Hero.astro` (focus race, `Countdown.astro`, target, Garmin prediction, charity, a
  the `fundraising` slot, which holds `FundraisingCard.astro` when the focus race's campaign has
  figures, and `TrainingBuild.astro`), the featured
  goals as compact `GoalCard`/`AchievedGoalCard`s (lead card full width on wide screens),
  `ThisWeek.astro`, `RunCard.astro`, `StoryLink.astro` and `SectionLinks.astro`. Share image:
  `og/landing.ts` (`/og/running.png`, "N days to Brighton"). Domain: `domain/races.ts` (the
  upcoming-race state machine, days remaining, target labels) and `domain/weeks.ts` (this week,
  the training build, the latest run).
- Training (US3): `pages/training.astro` at `/running/training/` and `pages/training/[year].astro`,
  fed by `data/training.ts` (`loadTraining()`): `PeriodTotals.astro` (week/month/year columns and
  all-time totals, `domain/periods.ts`), `RunList.astro` (by month, all runs or races only) and
  `YearLinks.astro`. Share images `og/training.png.ts` and the shared `og/year.png.ts`.
- Run pages: `pages/runs/[id].astro` (in the Training area since US3) with `RunSummary`,
  `RunSeriesCharts` (shared `XYChart`, against distance or elapsed time), `HrZones`,
  `SplitsTable`, `RunBestEfforts`, `RunDynamics` and `TreadmillBadge`; their figures come from
  `domain/run-detail.ts`. One shared share image, `og/run.png.ts` (`/og/running-run.png`).
- Races (US4): `pages/races.astro` at `/running/races/` and `pages/races/[slug].astro`, both thin
  wrappers round `RacesPage.astro` (`UpcomingRaces`, `PBTable`, `RaceHistory`) and
  `RacePage.astro` (the result, `RaceMap`, the run detail components above, `PhotoGallery`), fed
  by `data/races.ts` (`loadRaces(today, store)`) over `domain/races.ts` (`raceHistory()`) and
  `domain/pbs.ts`. The PB table's any-run efforts come from the goals' Best Effort index
  (`domain/efforts.ts`), so PBs and race-time goals follow one set of rules. `RaceMap` is a
  build-time SVG (`domain/race-map.ts`) with MapLibre and OpenFreeMap tiles loaded only on a click
  (the one JS-budget exception); photos come from `data/photos.ts` through `astro:assets`.
  Share images `og/races.png.ts` and `og/race.ts`.
- Health (US5): `pages/health.astro` at `/running/health/`, a thin wrapper round
  `HealthPage.astro`, fed by `data/health.ts` (`loadHealth(today, store)`) over
  `domain/health.ts` (ranges, daily readings and their 7-day average, targets from the goals, lab
  comparisons within 7 days, the HRV start note, fitness/fatigue/form). Charts are
  `MetricTrendChart` (shared `LineChart` + `RangeToggle`, opening on 1 year, with target lines and
  diamond lab markers), `FitnessChart` (fitness and fatigue, then form on its own axis) and
  `HrvChart`; `MetricNow` holds each headline, `LabComparison` the lab-against-Garmin lines,
  `RacePredictions` the four distances beside their goals (a trend per distance once there are two
  dated entries) and `TrainingStatus` the latest status and its history. Share image
  `og/health.png.ts` (generic words, no figures). Owner exclusions are removed by the processor,
  before publishing.
- **Health preview (tests only):** with `SHELL_PREVIEW=1`, `/health-preview/` renders the same
  `HealthPage` over `tests/fixtures/health-preview/` (synthetic series, lab results, several dated
  manual entries and an HRV baseline band; `generate.ts` writes them), because the owner has no lab
  results yet and only one dated entry of each manual figure.
- **Race preview (tests only):** with `SHELL_PREVIEW=1`, `/race-preview/` renders the same
  `RacesPage` and `RacePage` over the synthetic races in `tests/fixtures/race-preview/`
  (`generate.ts` writes them), so race pages, maps and photos are tested before there is a real
  race. Deploy builds never include it.
- **Heart-rate zones** are Garmin's on every published run since the refresh after #53 (T159);
  the run schema's transitional old-zone shape was removed in #54.
- Dates: pages are built for today in Europe/London. The 00:17 UTC refresh run deploys every day
  (T105), so countdowns and "New" badges follow the UK date; `Countdown` corrects the day count
  in the browser.
- `integration.ts` also validates all Running data when a build starts, so bad owner data stops
  the build before Astro empties `dist/` (US2.7).

## Garmin attribution (FR-077, T152)

A condition of the intervals.icu API terms (effective 2025-10-23): every view of Garmin-sourced
data follows Garmin's API brand guidelines.

**Source:** the Garmin Developer API Brand Guidelines, V 6.30.2025:

- <https://developer.garmin.com/brand-guidelines/api-brand-guidelines/>
- <https://developer.garmin.com/downloads/brand/Garmin-Developer-API-Brand-Guidelines.pdf>

They were first read on 2026-10-17 through published excerpts, because the cloud sandbox can't
reach developer.garmin.com. The PDF itself (still V 6.30.2025, one page) was read in full at
go-live (T112, 2026-10-24) and matches what follows; nothing changed.

**What the guidelines ask:**

- **Wording:** "Garmin [device model]" on every use of Garmin device-sourced data. That covers
  dashboards, activity feeds, overview cards and summary views, and also detailed views, reports
  and historical views. When the device model isn't known, Garmin is listed as the source.
- **Derived data:** use wording like "Insights derived in part from Garmin device-sourced data",
  never a made-up "Garmin … model".
- **Form:** either the Garmin tag logo followed by the device, or appropriately sized text.
- **Placement:** title level, directly beneath or next to the primary heading of the data view.
  Exported images (charts, social images) carry it too.

**How this section follows them** (`components/GarminAttribution.astro`):

- **Text only:** "Source: Garmin" or "Source: Garmin <device>", and for intervals.icu's
  fitness/fatigue/form, "Derived in part from Garmin device-sourced data". There is no logo, so
  there are no brand assets in the repo.
- **Which device** (owner decision, 2026-10-18):
  - **Runs** carry the watch that recorded them (published `device`, from intervals.icu's
    `device_name`), so a run page names its own watch (`device={run.device}`).
  - **Multi-run views** name each watch in view, newest first (`device={runDevices(runs)}`,
    `domain/attribution.ts`). With more than three watches they fall back to plain "Garmin".
  - **Weight and body fat** name the scale from `section.yaml` `garmin_devices.scale`
    (`<GarminAttribution scale />`).
  - **Watch wellness** (VO2 max, HRV, resting HR) and the manual figures say plain "Garmin",
    because no per-day device is recorded.
  - **The HRM 600 strap** isn't named, because the recording device is the watch.
- **Under every page heading:** each page that shows Garmin data passes `garmin` to
  `SectionLayout`, which puts the attribution directly under the `<h1>`.
- **On every chart, tile and card:** each one showing Garmin data also carries it at its own
  heading. Charts use `ChartFigure`'s `source` slot, which puts it right under the chart title.
- **In share images:** a share image showing Garmin data passes `attribution` to the OG renderer
  (a race's card does when its time is the watch's; an official or hand-entered time isn't Garmin
  data).
- **Races:** the races page names the watches behind the PB table and history at each heading;
  a race page names its watch under the `<h1>` and at the route map (the GPS is the watch's). A
  hand-entered race shows no Garmin attribution. The interactive map also carries
  OpenFreeMap/OpenMapTiles/OpenStreetMap attribution.
- **Manual figures:** the owner's manual Garmin figures (training status, race predictions) are
  attributed the same way.
- **Health:** plain "Source: Garmin" under the heading, because the page mixes the scale, the
  watch's wellness and the manual figures; each chart then names its own source (the scale for
  weight and body fat, plain "Garmin" for VO2 max, resting HR and HRV, and "Derived in part from
  Garmin device-sourced data" for fitness/fatigue/form). The lab comparisons name the device side
  the same way.

The story e2e specs (T095, T109, T123, T137, T144) assert it on each page.

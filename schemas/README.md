# schemas/

JSON Schema (draft 2020-12) for every data file, Running's and the CV's: the single source of
truth for the site (TypeScript, ajv) and the ingest (Python, jsonschema). File layout and cross-cutting rules
are in [contracts/data-files.md](../specs/001-running-section/contracts/data-files.md).

- `published/*.schema.json`: machine-written, sanitised JSON in `data/running/published/`.
  `schema_version` is required.
- `owner/*.schema.json`: hand-edited YAML in `data/running/owner/`. Mapping files may set
  `schema_version` (default: current). List files (goals, upcoming races, run overrides, health
  exclusions, campaigns) can't carry it, so they are always the current version.
- `owner/journey-*.schema.json`: the journey story's files under `data/running/owner/journey/`
  ([spec 003's data model](../specs/003-journey-story/data-model.md)), each holding approved text
  only and an `approved` block (`date`, `sha256`) written by `scripts/approve-story.ts --journey`:
  - `journey-chapter`: `chapters/<chapter-id>/chapter.yaml`, one chapter: its id (the folder
    name), name, `when` (a day, a month or a period), optional `order`, prose with
    `{{figure-id}}` placeholders and site links, a takeaway, at most two figures (each with a
    category from the approved list, its text in that category's units, and `stored` with a `ref`
    or `owner`) and at most three photos (file, alt text, caption) beside it. Its `$defs` (`line`,
    `paragraph`, `paragraphs`) are shared by the other journey schemas.
  - `journey-page`: `page.yaml`, the story page's title, description, share text (no digits) and
    landing-link label.
  - `journey-note`: `note.yaml`, the one-paragraph note that the story isn't medical advice.
  - `journey-closing`: `closing.yaml`, the optional closing section's heading and text.
- `cv/*.schema.json`: the CV's files in `data/cv/` ([spec 004's contracts](../specs/004-interactive-cv/contracts/content-files.md)).
  They are written by `scripts/import-cv.ts` from the private career record's export, never by
  hand: each item carries `approved` (`date`, `source`, `sha256` of its named fields), and a hand
  edit breaks it. Text budgets aren't in the schemas (`src/sections/cv/domain/budgets.ts` checks
  them, so the message can give the count):
  - `cv/page`: `page.yaml`, the header, the page's title and description, the email in two parts,
    an optional LinkedIn link, `as_of` (the timeline's last month), `listed` and
    `sharing_rules_confirmed`.
  - `cv/blocks`: `blocks.yaml`, the text blocks in page order (one pitch; value stories on value
    blocks only).
  - `cv/timeline`: `timeline.yaml`, the themes (one to eight), threads, roles, changes and next
    items. Its `$defs` (`id`, `line`, `when`, `approval`) are shared by the other CV schemas, by
    reference to this file, so gen-types declares each type once.
  - `cv/downloads`: `downloads.yaml`, at most two approved PDFs in `data/cv/downloads/`, each kind
    with its fixed file name.
  - `cv/export`: the career record's export, the import's only input (never stored here; tests use
    made-up exports in `tests/fixtures/cv-export/`).
- `writing/*.schema.json`: Writing's files in `data/writing/` ([spec 005's contracts](../specs/005-writing/contracts/content-files.md)).
  Every object is closed (`additionalProperties: false`), so no free field can carry a source's text
  into the repository, and each rule's `x-error` names its limit without quoting the value. Text
  budgets are in the schemas; the rules across fields (the take's author, the file name, the week,
  cites, quotes, prose links) are `src/sections/writing/domain/check-brief.ts`'s:
  - `writing/section`: `section.yaml`, `/writing/`'s title, description and intro. Its existence
    switches Writing on.
  - `writing/strand`: `agentic-perspectives/strand.yaml`, the intro page's title, description, intro,
    `how_made` and the note shown on every brief (200 characters).
  - `writing/sources`: `agentic-perspectives/sources.yaml`, the followed sources, projected from the
    private allowlist by its script, never typed.
  - `writing/brief`: `agentic-perspectives/briefs/<YYYY-MM-DD>.yaml`, one brief: its week, one to five
    items, the take (`by: owner` to build), the optional *What I'm trying* and corrections, and the
    manifest of cited sources.
  Fixtures in `fixtures/writing/{section,strand,sources,brief}/`, one invalid file per rule.
- `home/page.schema.json`: the home page's own words, `data/home/page.yaml` ([spec 006's contract](../specs/006-home-page/contracts/home-text.md)):
  the title, description and share text, the hero's two link labels, the Running and Writing doors'
  heading and link label, the *What I'm building* and *What's coming* lists (one to five items, each
  with an id, one line of plain text, an optional link to a page of this site and an optional `until`),
  an optional photo and the owner's `approved` block (`date`, `sha256`), written by
  `scripts/approve-story.ts --home` over every other field (and the photo's bytes). The rules across
  fields (unique ids, the hash, the photo file, job-seeking phrases, private terms, links to published
  pages) are `src/home/text.ts`'s and `src/home/guards/`'s. Fixtures in `fixtures/home/page/`.
- `defs.schema.json`: shared building blocks (dates, run IDs, owner times and distances), used
  through `$ref: ../defs.schema.json#/$defs/...`.
- `distances.json`: each named race distance in metres, the one table for both languages
  (`src/sections/running/domain/distances.ts`, `awingest.distances`). Contract tests in both
  keep it in step with `defs.schema.json`'s `distanceName` enum and its messages.
- `fixtures/<schema>/{valid,invalid}/`: shared cases, run by `tests/contract/schemas.test.ts` and
  `ingest/tests/contract/test_schemas.py`. Add a fixture with every schema change.

Conventions:

- Every object is closed (`additionalProperties: false`), so a typo is an error, not ignored. A
  contract test enforces it, and also checks that no coordinate, start-time or provider free-text
  key validates in any published schema except `race-track`.
- `x-error` is an annotation, not a JSON Schema keyword. It holds the owner-facing message for
  the node, e.g. `is not a valid time (expected mm:ss or h:mm:ss)`; `src/shared/storage/schemas.ts`
  uses it to turn ajv errors into FR-070 file/entry/field messages.
- `tsType` steers `scripts/gen-types.ts` (json-schema-to-typescript) where the generated type
  would be awkward, e.g. tuples. Types are generated into each section's store, e.g.
  `src/sections/running/data/store/generated/` (gitignored), by the `prebuild`, `pretest` and
  `predev` hooks.
- Goals use `discriminator` on `type`, so ajv reports errors for the goal's own type only.
- Owner YAML is read with YAML 1.2 core-schema rules in both languages, so `3:30:00` and
  `2027-04-04` stay strings (Python: `awingest.yaml12`, not plain PyYAML).

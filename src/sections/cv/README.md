# CV section

A self-contained section (constitution Principle VII): it owns its page, components, data store,
validation, import and share image, and uses only `src/shared/` (layout, storage machinery, share-image
size, date formatting). `integration.ts` injects its routes once the CV exists; `astro.config.mjs` adds the
section and its sitemap filter.

This is the section's graduation design note (spec 004 T104). The contracts it builds on are
[content files](../../../specs/004-interactive-cv/contracts/content-files.md),
[routes](../../../specs/004-interactive-cv/contracts/routes.md),
[timeline UI](../../../specs/004-interactive-cv/contracts/timeline-ui.md) and
[gate](../../../specs/004-interactive-cv/contracts/gate.md). It holds no CV wording: every word of the CV
is the owner's, approved in his private career record.

## Where the text comes from

- **The career record** (a private repository, outside this one) holds the drafts, the owner's approval
  of each item, and the sharing rules with the date he last re-confirmed them. Its own script writes an
  **export**: `export.json` and the approved PDFs, into a local folder outside every repository. Drafts
  and the export never enter this repository; only what `import-cv` writes does.
- **`node scripts/import-cv.ts --from=<export.json> --rules-checked=<YYYY-MM-DD> [--dry-run]`** is the
  only way text reaches `data/cv/`. It checks the export against `schemas/cv/export.schema.json` and
  every rule the CV's files must pass (approval on every item, budgets, references, threads of two or
  more changes, a card for each change, role and next item, no phone number anywhere, PDFs readable and
  without a phone number in their text or metadata), and refuses an export without
  `page.sharing_rules_confirmed`, or one whose date is later than `--rules-checked` (FR-023: the agent
  re-checks the approved text against the re-confirmed rules first). Then it writes the four files,
  each item stamped `approved: {date, source, sha256}`, copies the PDFs into `data/cv/downloads/`, and
  reloads them through the store. `--dry-run` writes nothing.
- **`node scripts/compare-cv.ts --from=<export.json>`**, after a build, compares the built page with
  the export word for word, through each item's `data-cv-item` and `data-cv-field`. It prints
  `no differences`, or one line per difference (kind, id, field). That summary goes in the content PR.

## The files (`data/cv/`)

| File | Holds |
|---|---|
| `page.yaml` | Name, headline, location, the page's title and description, the email in two parts, LinkedIn, `as_of` (the data's month), `listed`, `sharing_rules_confirmed` |
| `blocks.yaml` | The pitch and the other text blocks, value stories inside their block |
| `timeline.yaml` | Themes (each with a lane colour), threads, roles, changes and next items, one card each |
| `downloads.yaml` | Each PDF's kind, file name and title |
| `downloads/*.pdf` | The approved PDFs, byte for byte |

The schemas are in `schemas/cv/`; `npm run gen-types` writes their types into
`data/store/generated/`.

## Approvals

Each item's approval is the sha256 of the canonical JSON of its **named** fields (`domain/hashes.ts`,
`HASHED_FIELDS`): never "everything but `approved`", so a setting such as `listed` or
`sharing_rules_confirmed` doesn't move a hash, and a field added later doesn't break existing
approvals. A download's hash covers its kind, file name, title and the sha256 of the PDF's bytes, so a
PDF swapped under the same name needs a fresh approval. The store recomputes every hash on load.

## Checks and their messages

- **The store** (`data/store/`) refuses to return anything while any error stands: a missing or stale
  approval, a schema fault, an unexpected file. The page, the share image and the build all load
  through it, so no build path renders text that isn't approved (FR-022).
- **`validate.ts`** adds the rules across items (references, one pitch, threads, budgets, months
  within `as_of`, phone numbers) and reads each PDF (`pdf.ts`, with unpdf). `npm run validate-data`
  runs it in the gate; the build's first hook runs the store and the PDF check, so a bad file stops
  the build before Astro empties `dist/`.
- **`scan-privacy`** looks for phone numbers in `data/cv/` and the built page, with its excerpts
  redacted. **`check-links`** checks the page's anchors and download links, naming the item a broken
  link sits in.
- **Every message names the file, the kind and the id, and the field and rule; none quotes CV text**
  (contracts/content-files.md *Messages*). The sentinel test in `tests/unit/cv-validate.test.ts`
  plants a marker in every text field and checks that no message from the store, validation, import
  or compare prints it.

## The page

- **`/cv/`** reads in FR-002's order: the header, the pitch, the timeline, the other blocks, contact,
  downloads. The email is in words with its parts in `data-user` and `data-domain`; the script makes it
  a link, and the joined address is never in the HTML. No phone number, ever.
- **Two forms, one HTML.** From 1024 px the landscape swimlanes (`Swimlanes.astro`, labels placed at
  build from the fonts' widths, every mark named on the whole career, a layer per role's zoom built in
  advance); with scripts a card opens in a dialog over it, without them the lists and cards follow it
  (owner, 9 Dec 2026, T117). Below 1024 px the phone drill: themes with a strip each, then a theme's changes, then one
  card, with a trail, the back button and Escape. Without scripts both read in order as linked sections.
- **Anchors** are built from item ids only (`components/words.ts`): `#cv`, `#theme-<id>`, `#roles`,
  `#threads`, `#thread-<id>`, `#next`, `#change-<id>`, `#role-<id>`, `#next-<id>`, `#value-<id>`. A
  shared link keeps working across re-imports as long as the career record keeps the item's id.
- **Motion**: the picture sweeps in (2.5 s) and the phone strips grow (1.5 s) the first time they're
  drawn in view; levels slide, cards rise, zooms fade. A key, a click or tap, or scrolling the timeline
  out of view shows the finished picture at once; a wheel or a touch pan doesn't (it would flash and
  vanish for anyone scrolling past; owner, slice 4). With reduced motion nothing moves
  (`tests/e2e/cv-motion.spec.ts`).
- **Print** shows the no-script order with the swimlanes first at any paper width, no controls, and a
  line pointing to the PDFs.
- **Share image**: `/og/cv.png` (`og/card.ts`), the approved title above the overview's strips in the
  section's light colours, no other words. The section draws it with satori and sharp itself, as the
  shared card is words only.

## Downloads

Each approved PDF is served at `/cv/<file>` under its own name (`pages/download.ts`), and the downloads
block shows its title, size and "Last updated" (its approval date; the page's only date). A newer
approved PDF comes in through the next export and `import-cv`, replacing the old one at the same link.
A listed PDF missing from `data/cv/downloads/` is hidden, with a warning.

## Unlisted, and going public

`page.yaml`'s `listed` is the one switch (`unlisted.ts`; FR-004). While it's `false`:

- the page carries `<meta name="robots" content="noindex">`;
- the build appends `X-Robots-Tag: noindex` rules for `/cv/*.pdf` and `/og/cv.png` to `dist/_headers`
  (Cloudflare applies it to responses served straight from assets and doesn't serve the file; read
  2026-12-01);
- the sitemap leaves out `/cv/` and anything under it;
- no menu or page links to `/cv/`.

**Going public** (T118) is one PR: `listed: true` through the career record's export and `import-cv`
(every CV change comes through the import), "CV" added to the site's top-level navigation and a link from
the home page. After the merge the live checks run reversed: indexable, in the sitemap, the PDFs without
`X-Robots-Tag`.

## Previews and drills

- **Previews** (`SHELL_PREVIEW=1` builds only): `/cv-preview/<state>/`, with its PDFs at
  `/cv-preview/<state>/<file>` and its share image at `/og/cv-preview-<state>.png`, over made-up
  exports in `tests/fixtures/cv-export/` (`typical`, `stress`, `minimal`, `unlisted-off`), imported
  through the real `import-cv` by `tests/fixtures/cv-preview/generate.ts`.
- **`tests/e2e/cv-none.spec.ts`**: a copy of the site without `data/cv/` has no `/cv/`, no sitemap
  entry and no link.
- **`tests/e2e/cv-launch.spec.ts`**: a copy with the made-up CV imported passes the gate, compares with
  no differences, stops a hand-edited card and planted phone numbers without quoting them, keeps a
  download's link when a newer PDF replaces it, builds the share image, and flips the unlisted switch
  both ways.
- Playwright and axe run over the previews at every level, width, colour scheme and forced colours;
  Lighthouse's nightly run checks `/cv/` once it exists.

## Known limits

- The email in words only slows simple scrapers: the PDFs carry the address, as any CV must.
- A printed page shows the swimlanes in whatever zoom the reader had chosen.
- An item's id is its link: renaming it in the career record breaks links shared to its card.

# Writing section

Spec 005 (`specs/005-writing/`). Writing is the site's professional section for written pieces: for now
the weekly **Agentic Perspectives** brief, later the living page (slice 3) and the owner's own posts
(slice 4). It is a self-contained section (constitution Principle VII): it imports only the shared
layout, storage and share-image helpers, and nothing from another section.

Writing exists only once `data/writing/section.yaml` does (research.md R1). Until the content PR adds
it, a deploy build has no `/writing/`, no feed and no share image (`tests/e2e/writing-none.spec.ts`).

## The files (`data/writing/`)

| File | What it holds | Written by |
|---|---|---|
| `section.yaml` | `/writing/`'s title, description and intro; its existence switches Writing on | The owner's approved words |
| `agentic-perspectives/strand.yaml` | The intro page's title, description, intro, `how_made`, and the `note` every brief shows | The owner's approved words |
| `agentic-perspectives/sources.yaml` | The followed sources: id, name, kind, homepage, how each is read, when its terms were checked | The private repository's projection script, never typed |
| `agentic-perspectives/briefs/<YYYY-MM-DD>.yaml` | One brief: its week, one to five items, the take, the optional *What I'm trying* and corrections, and the manifest of cited sources | The weekly pipeline's PR (the first by a local session), edited by the owner |

Schemas: `schemas/writing/*.schema.json`, every object closed, so no free field can carry a source's
text into this public repository. The contract is `specs/005-writing/contracts/content-files.md`.

## How a brief arrives

The private repository (`writing-sources`) fetches the followed sources, prepares the week, and has a
locked-down agent draft the brief from the stored items. Its checks run there first (below), then a
draft PR opens here with the one brief file. The take arrives as `by: agent`. The owner edits the
brief, rewrites or keeps the take, and sets `by: owner`; the merge is publication (constitution
Principle VI as amended to 1.1.0, Principle VIII). The first brief is drafted the same way, by hand, in
a local session.

## The take: why the build refuses `by: agent`

`main` has no required checks, so a PR merged while its Gate is red must still not publish an agent's
view as the owner's. Every build path runs the same rules: `validate-data` in the gate, the build's
first hook (`checkWritingBuild` in `integration.ts`, before Astro empties `dist/`, so the last good
site stays), and `WritingStore` itself, which refuses to return anything the validator refuses, so a
preview, a dev server or a page can't render it either.

## The manifest: the bridge between the public and private checks

A brief's `sources` list is the only place an outside address can come from: prose may link only to
the site's own pages. Here the Gate checks that every item cites a manifest entry, every entry is cited,
and every outside link on a built Writing page is a manifest URL or a followed source's homepage. What
only the private side can check, because only it holds the stored text (FR-025): that each manifest
entry matches a stored item exactly, and that no 12-word run of the brief's prose matches a stored
item outside a declared quote (contracts/gate.md *What the public Gate can't check*).

## Quotes

Quotes are declared per item (`quotes: [{ source, text }]`) and shown as `<blockquote>` with their
source. Across a brief, at most 30 words from any one source (FR-011). A double-quoted span of more
than 12 words in prose is refused: it must be declared, so it is counted.

## Checks and their messages

Every message names the file, the entry (`item <id>`, `source <id>`) and the field and rule, never
Writing's text (a sentinel test proves it): `<file>  <entry>  field <field>: <rule>`.

| Check | Where | Refuses |
|---|---|---|
| Schemas and layout | `validate-data`, build, `WritingStore` | A file off its schema; a missing `strand.yaml` or `sources.yaml` beside `section.yaml`; any other file; a brief whose id isn't its file name |
| The take | same | `by: agent`, or empty text (FR-012) |
| Sources cited | same | An item citing nothing or an unknown id; a manifest entry nobody cites; duplicate ids (FR-009) |
| No outside links in prose | same | A URL, a `www.` or `//` address, an HTML tag, a Markdown link that isn't a site path, in any prose or one-line field (FR-010) |
| Quotes | same | Over 30 words from one source; a quote from a source not in the manifest (FR-011) |
| Undeclared quotes | same | A double-quoted span over 12 words (FR-011) |
| Items | same | None (schema); fewer than three is a warning only (FR-008) |
| The week | same | `to` not the id; `from` not six or thirteen days before |
| Outbound links | `check-links` | An outside link on a `/writing/` page that isn't a cited source or a followed homepage, named by its item |
| Privacy | `scan-privacy` | A phone number in `data/writing/` or `dist/writing/`, reported redacted |
| Feed, look | `tests.yml` | The feed not well-formed or not newest first; `.theme-writing`'s tokens drifting from `.theme-cv`'s |

## The pages (`components/`, `pages/`, `og/`)

- `/writing/` (`WritingList.astro`): the intro, the strand's link, the latest brief's date, every piece
  newest first with its kind, date, title and summary.
- `/writing/agentic-perspectives/` (`StrandIntro.astro`, `FollowedSources.astro`): what the strand is,
  how a brief is made, the sources by kind, then every brief.
- `/writing/agentic-perspectives/<YYYY-MM-DD>/` (`BriefPage.astro`): the Friday the brief was drafted
  for. Title, the week as two `<time>` elements, the summary, the items (`BriefItem.astro`, each with
  `data-writing-item` for check-links), *My take*, *What I'm trying*, the note, corrections, then
  previous, next and *All briefs*.
- `/writing/feed.xml` (`feed.ts` over `domain/feed.ts`, `@astrojs/rss`): every brief, newest first.
- Share images (`og/card.ts`): the page's title, or a brief's title, week and headlines, in the
  section's colours with the shared Inter WOFF files.
- `paths.ts` holds every address, so the previews render the same components with their own.

No client script, no third-party request, no comments or tracking (FR-006). The look is the CV's
tokens and fonts, copied into `styles/writing.css` (research.md R7).

## Previews and drills

- `SHELL_PREVIEW=1` builds add `/writing-preview/<state>/` (and its intro, briefs and feed) and
  `/og/writing-preview-<state>[...].png`, from made-up files written by
  `tests/fixtures/writing-preview/generate.ts`: `first`, `typical` (eight briefs), `stress` (every
  text at its budget, long addresses, quotes at the limit) and `short` (one item, a correction).
- `tests/e2e/writing-none.spec.ts`: a deploy build without `data/writing/` has nothing of Writing.
- `tests/e2e/writing-launch.spec.ts`: a copy of the site with `typical`'s files passes the gate, and
  each planted fault (an agent's take, an outside link in prose or in the built page, a phone number)
  is stopped by the step that should stop it, without quoting the text.

## Known limits

- A cited source's quote text is shown as text and never checked for addresses: it can't become a
  link, and the private side checks it against the stored item.
- A prose link to a site path is checked by `check-links` on a deploy build only; a preview's prose
  links point at the real `/writing/` tree.

# Contract: pages, feed and share images

Every route is injected by `src/sections/writing/integration.ts`, only once `data/writing/section.yaml` exists.

| Route | Built from | Shows |
|---|---|---|
| `/writing/` | Section, every brief and post | The intro line; every piece newest first, each with date, title, summary and kind (*Brief* or *Post*) (FR-001); a link to the strand's intro (US1 scenario 1) |
| `/writing/agentic-perspectives/` | Strand, followed sources, briefs | What the strand is, how a brief is made, the followed sources by kind with links to their homepages (FR-007), then every brief newest first |
| `/writing/agentic-perspectives/<YYYY-MM-DD>/` | A brief | Title, the week in words ("5 to 11 December 2026"), the summary, the items (headline, what happened, why it matters, quotes, *Sources:* with each cited title, author and date linked to its URL), *My take*, the optional *What I'm trying*, the note, any corrections (dated), then previous, next and *All briefs* (FR-015) |
| `/writing/agentic-perspectives/where-its-heading/` | Living page (slice 3) | Revised date, the trends with links to their briefs, *What changed* and past change notes (FR-029, FR-030) |
| `/writing/<slug>/` | A post (slice 4) | Title, date, body, the how-it-was-made note where present |
| `/writing/feed.xml` | Every brief and post (not the living page) | RSS 2.0 via `@astrojs/rss`: title, link, `pubDate` (the brief's date or the post's), description (the summary), newest first (FR-004, US3) |
| `/og/writing.png`, `/og/writing-agentic-perspectives.png`, `/og/writing-brief-<date>.png`, `/og/writing-where-its-heading.png` (slice 3), `/og/writing-<slug>.png` (slice 4) | As the page | 1200 x 630: the title, and for a brief the week in words and up to five item headlines; the section's colours (FR-005) |

## Every Writing page

- `Base` with `theme="theme-writing"`, a unique title and description, its share image and alt text, and
  `type="article"` for a brief or post.
- `<link rel="alternate" type="application/rss+xml" title="Writing" href="/writing/feed.xml">` in the `head`
  slot (FR-004, US3 scenario 3).
- No client script, no third-party request, no comments, no tracking (FR-006).
- Readable at 320 px with no sideways scrolling: long titles and URLs wrap (`overflow-wrap: anywhere` on source
  lines), sources stack (spec edge case).
- The note and the take are always shown; a brief without them can't build (FR-012, FR-013).
- Dates in words, `<time datetime>` for each, the week as two `<time>` elements joined by "to" (UI tips).

## The home page and the site

`src/pages/index.astro` gains one line linking `/writing/` (FR-002) in the content PR, when the section exists.
Writing's pages are in the sitemap and open to search engines from launch (FR-002). The site's 404 page is
unchanged.

## Previews (`SHELL_PREVIEW=1` only)

`/writing-preview/<state>/` (the list), `/writing-preview/<state>/agentic-perspectives/`,
`/writing-preview/<state>/agentic-perspectives/<date>/`, `/writing-preview/<state>/feed.xml` and
`/og/writing-preview-<state>.png`, from made-up files in `tests/fixtures/writing-preview/<state>/`. States:
`first` (one brief), `typical` (eight briefs; a post joins in slice 4), `stress` (five items, long titles, many sources and
quotes), `short` (a one-item brief and a correction). Deploy builds never set it.

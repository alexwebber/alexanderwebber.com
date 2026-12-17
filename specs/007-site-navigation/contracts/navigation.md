# Contract: the site header and section navigation

**Feature**: [../spec.md](../spec.md) | **Plan**: [../plan.md](../plan.md) | **Data**: [../data-model.md](../data-model.md)

The UI contract every page meets, and the component interfaces that produce it. Tests assert this contract by
role and name, not by class.

## Markup

```text
body
├── a.skip-link "Skip to content"
├── header.site-header                    (the one banner, FR-001, FR-015)
│   └── .wrap
│       ├── a.site-name href="/"  "Alexander Webber"
│       └── nav aria-label="Site"          (SiteMenu; no script, FR-008)
│           └── ul > li > a[href][aria-current?]   CV? · Running · Writing?
├── main#main > .wrap
│   ├── (the page heading block: <h1>, and Running's Garmin line / a brief's dateline)
│   ├── nav aria-label="Running"|"Writing"  (SectionNav, at most one per page, never in the banner)
│   │   └── ul > li > a[href][aria-current?]
│   ├── (Running: "Last updated")
│   └── (the page's content, unchanged)
└── footer
```

- The banner holds exactly one `nav`, "Site", and no section links (FR-006, SC-002).
- `aria-current`: `page` for a link to the page being viewed, `true` for the page's section (menu) or area
  (row); nothing else marked (FR-003, FR-010).
- Accessible names on one page are distinct: "Site", "Running" or "Writing", and the in-page ones that stay
  ("Chapters", "Briefs", "Where you are in the timeline", Training's year links).
- No `role="tablist"` / `tab`: the row's items are ordinary links.

## Component interfaces

**`Base.astro`** (`src/shared/layout/`), gains two props, loses the `nav` slot:

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `menu` | `readonly NavItem[]` | `virtual:site-menu`'s `siteMenu` | override for previews and tests only |
| `section` | `string` | none | the menu href of the page's section (research.md R5) |

**`SiteMenu.astro`** (new, `src/shared/layout/`): `items`, `section?`; renders nothing else; no `<script>`.

**`SectionNav.astro`** (was `Nav.astro`): `label`, `items`, `current?` as today, plus `swipe?: boolean`
(default `true`; `false` emits no `<script>` and no sideways scrolling).

**`virtual:site-menu`**: `export const siteMenu: readonly NavItem[]`, provided by `src/home/integration.ts`
from `siteMenu(flags)`; typed by a declaration file in `src/shared/layout/`. Only `Base.astro` imports it.

**Callers**: `SectionLayout` (`section="/running/"`, renders the row), `CvPage` (`section="/cv/"`),
`WritingList` / `StrandIntro` / `BriefPage` (`section="/writing/"`, render `WritingNav` in the page, pass an
optional `menu` through for previews), `HomePage` (`menu={siteMenu(...)}` from its props), `stub.astro` and
`404.astro` (nothing).

## Layout

| Width | Header | Tab row |
|---|---|---|
| >= 48rem | name left, menu right, one line | one line, every tab shown, no fade, no scroll |
| 22.5rem to 48rem | name and menu on one line when they fit; otherwise the menu moves whole to its own line under the name, at the start | one line, swipes sideways on its own, fades at its end, edge to edge, marked tab scrolled into view (script) |
| < 22.5rem (320 px) | gaps tighten to `--space-3`, so two links share the name's line; three don't fit and take their own line | as above |

The wrap is the flex row's, never a breakpoint naming a link count. Measured from the mock-up at 320 px, the
name is about 174 px and two links about 95 px; a third adds about 73 px, so with Writing live the menu also
takes its own line on phones narrower than about 400 px (360, 375, 390 px), not only at 320 px. That is FR-005's
rule ("share one line whenever they fit"); the spec's example names only 320 px (plan.md, *For the owner*).

- The page never scrolls sideways at any width from 320 to 1920 px (SC-004); the menu never swipes or wraps
  within itself.
- Tab: current tab bold, text colour, accent bar as a bottom border; a 1px `--color-border` rule under the row.
  Menu: current link bold, text colour, accent underline 2px. Targets at least 24 x 24 px; focus visible.
- Forced colours: the bar, the rule and the underline are borders or text decoration (drawn as system colours).
- Print: the "Site" nav is not printed (`@media print`).
- Donate (Running landing, open campaign): bottom within 780 px at 360 and 320 px wide with two and three menu
  links; and the existing 360 x 640 guard (24 px to spare) holds (FR-013).

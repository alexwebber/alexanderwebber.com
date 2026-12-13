---
name: chart
description: Build or change a chart in this project's Astro site — a build-time SVG with no client measuring, an accessible name and a text alternative, colours from the tokens (the dataviz series or the CV's lanes) checked for contrast, labels placed so they never overlap or widen the page at 320 px, round dots on a stretched SVG, forced colours, and tests that assert geometry rather than pixels. Use whenever a chart, strip, axis, swimlane or other data picture is built or restyled.
---

# A chart

Read `speckit-house-process-tips-ui-accessibility` first (dots, nowrap labels, target labels,
text-node overlap checks) and the `dataviz` skill for the form and colour method. Pages: `section-page`;
tests: `tests` and `page-tests`; states the data can't show: `preview-state`; images for the owner:
`pr-screenshots`.

## Pick the form

| Shape | Copy | How it's drawn |
|---|---|---|
| A measure over time or distance (weight, pace, elevation) | `src/shared/charts/LineChart.astro`, `XYChart.astro` | SVG `viewBox="0 0 1000 1000"`, `preserveAspectRatio="none"`, stretched over the plot; every label is HTML placed by percentage over it |
| Counts per period | `src/shared/charts/BarChart.astro` | the same |
| Progress to a target | `src/shared/charts/ProgressBar.astro` | HTML boxes |
| Marks on a career scale in a narrow row (phone strips) | `src/sections/cv/components/Strip.astro`, `Axis.astro`, `Bar.astro` | stretched SVG for the marks; the axis and bars as HTML |
| A wide picture with text inside it (the CV's landscape swimlanes) | `Strip.astro` for marks; this skill's *Labels inside an SVG* | one SVG at its natural size, labels as SVG text placed at build |

Scales and ticks are pure functions with unit tests: `src/shared/charts/scales.ts`
(`tests/unit/chart-scales.test.ts`) and `src/sections/cv/domain/scale.ts`
(`tests/unit/cv-scale.test.ts`). Packing into rows is `src/sections/cv/domain/pack.ts`. Reuse these
before writing another.

## Rules every chart keeps

- **Built at build, no measuring in the browser.** Everything a reader needs is in the HTML without
  scripts (constitution; spec 004 FR-014). A script may move, light or dim marks. It never decides
  where they go.
- **Wrap a chart in `ChartFigure`**, unless its page gives the same in words. The caption names it and
  states the key message, and `<details>` holds the data table. On the CV the lists and cards are
  the alternative.
- **An accessible name says what it shows.** Use `role="img"` and `aria-label` (or `<title>` and
  `<desc>`) on a picture, `aria-hidden="true"` on a mark whose meaning is in words beside it. On a
  link inside an SVG (`<a href>`), the name carries the label, the dates and the group, and the
  test is `toHaveAccessibleName`.
- **Meaning never by colour or shape alone.** A value mark has its star and words in its accessible name ("(the story is below)" on the CV).
  A rough date has a dashed edge and "About" in words. A lane has its name shown. Ongoing work has an
  arrow and "now" in words.

## Colour

- **Only tokens, never a literal colour.** Running charts use `--series-1` to `--series-8`
  (`src/shared/design/tokens.css`, the dataviz palette). The CV uses `--cv-lane-1` to
  `--cv-lane-8` and `--cv-role` (`src/sections/cv/styles/cv.css`, the visual CV's palette, with a
  dark set). A mark takes its group's colour through one custom property (`--cv-lane`) set on the
  group, not one rule per colour.
- **Every new colour gets a contrast check** in `tests/unit/design-tokens.test.ts`, light and dark:
  text at 4.5:1, marks against the surface at 3:1.
- **Dimming** (a followed thread) is opacity on the others (20%), never a lighter colour, so dark mode
  and forced colours keep working.
- **Forced colours:** a mark drawn only by `fill` or `background` vanishes. Draw bars with
  `stroke: CanvasText` (or a border). Show the selection in `Highlight`. Groups are told apart by
  their names and order. Check it in `tests/a11y/` with `forcedColors: 'active'`.

## Marks

- **Dots on a stretched SVG:** a zero-length path (`M x y h0`) with round caps and
  `vector-effect: non-scaling-stroke`, so it stays round at any width. Hundreds of dots fit in one
  path. This is only for a stretched SVG with no links on its marks.
- **Marks a reader can click, in an SVG that scales evenly** (the swimlanes): filled `rect` and
  `circle`, not stroked lines or zero-length dots. An SVG element's box leaves out its stroke, so a
  stroked mark has an empty box: Playwright calls it "not visible" and the overlap test can't see it.
  Give each mark a clear hit `rect` the height of its row, and have tests click that, since a link's
  centre can fall between its mark and its label.
- **A mark highlighted as current** needs more than an ink edge, since a lane colour can be close to
  the ink: draw a band behind it.
- **Periods** are lines with non-scaling strokes. A minimum mark width, with a gap of a quarter of it
  between marks in a row, keeps back-to-back periods apart at 320 px (`pack.ts`).
- **Coordinates written with commas and letters between them**, rounded to one decimal. The privacy
  scan reads the whole built page, and a run of digits in a path once read as a phone number (spec 004
  slice 2).

## Labels

- **HTML labels over a stretched SVG** are placed by percentage. Any with `white-space: nowrap` get
  `contain: inline-size`, so data-driven text can't widen the page.
- **A target line's label goes at its start**, since at the end it meets the last point.
- **An axis's last tick is the data date in words** on the CV ("Nov 2026"). A tick label that would
  meet it is hidden, at the narrow widths only.

### Labels inside an SVG (placed at build)

- Estimate widths from advance widths per character for the real font and weight
  (`src/sections/cv/domain/metrics.json`, from `npm run gen-cv-metrics`, which reads the WOFF
  files' tables with Node's zlib: copy it for another font). Make the estimate deliberately wide
  (spec 004 adds 6% plus 2 units), since fonts render differently on Linux CI.
- Wrapped text is one `<text>` with a `<tspan>` per line and spaces between them. Separate `<text>`
  elements split a link's name, and axe reports label-content-name-mismatch.
- **Year lines go before the text** in the SVG's order, and lane names get a halo in the page colour
  (`paint-order: stroke`, `Canvas` in forced colours), so a long name never has a line through it.
- A label goes in the first free row of its lane where its estimated width fits before the next
  occupied span. Otherwise it is marked "no room" (`data-label-room="false"`) and shows on hover and
  focus, and always on its card.
- Compute placement for every scale the picture can show, the whole career and each zoom, at build,
  and carry it as data attributes, so a zoom only swaps positions.
- **The browser test is the guarantee, not the estimate:** no two visible label or mark boxes
  overlap, measured from text-node ranges (`Range.getBoundingClientRect`) and mark boxes, at every
  width the form shows. Assert geometry, never pixel counts. Copy `noOverlap` from
  `tests/e2e/cv-phone.spec.ts`. Chrome returns boxes for SVG text inside a `display: none` group, so
  skip text whose element has no `getClientRects()` first (`tests/e2e/cv.spec.ts`).

## Interaction (when the spec asks for it)

- Every mark that opens something is a real link to an anchor that exists without scripts. The
  script enhances it (a card opens beneath the chart, focus goes to the card's heading, Escape
  brings focus back to the mark).
- Focus rings on SVG links: style `a:focus-visible` inside the SVG with an outline or a drawn ring in
  `Highlight` under forced colours, and look at it in a screenshot (`pr-screenshots`'
  `,focus=<selector>`, added in spec 004's T076).
- The picture is one Tab stop with a roving tabindex: Tab enters at the first mark, arrow keys move
  in time order and between groups, and Tab leaves. Put `tabindex="-1"` on the `<svg>`: otherwise
  Chrome makes the SVG itself a Tab stop before its first link. Test the whole keyboard path in
  `tests/e2e/`.
- Motion: none under `prefers-reduced-motion`. The finished picture is the state without scripts.

## Weight and checks

- An SVG sent at every width counts towards the page budget at every width. Measure the built HTML
  gzipped against the page's budget (spec 004: 150 KB) over the largest preview state, and record it
  in the PR.
- Look at screenshots of every state at 320, 360 and 1024 px and up, light and dark, before showing
  the owner (`pr-screenshots`). Overlaps and clipped labels show up there first.

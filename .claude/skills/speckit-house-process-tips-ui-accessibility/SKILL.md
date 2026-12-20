---
name: speckit-house-process-tips-ui-accessibility
description: 'Agent tips for UI and accessibility: short labels that mustn''t wrap, keyboard-path tests, visually-hidden inputs, round chart dots on a stretched SVG, 320 px overflow from nowrap and hidden labels, stretched grid items, focus in sideways lists, target size under a summary, time ranges, target labels, what only screenshots catch, nowrap axis labels in a chart''s minimum width, notification opt-ins when the browser shows no prompt, focus after popstate, SVG strokes, hidden text and Tab stops, details that keep the reader''s place, and a focused skip link''s target size; and stroked SVG text printed twice in a PDF, IntersectionObserver and clip-path, a design''s gaps and emphasis, layout details settled on real pages in CI''s font. Read before changing page layout, CSS toggles, charts, or keyboard and screen-reader behaviour.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-ui-accessibility.md
  version: 0.32.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: UI and accessibility

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **Keep short labels with hyphens or dates on one line** (`white-space: nowrap`). "sub-43:00"
  broke after the hyphen on a phone, and tests passed; only a screenshot showed it. Look at a
  phone-width screenshot before raising a UI PR.
- **Keyboard-path tests key focus stops on `href` plus link text.** De-duplicating by `href`
  alone stopped early, because the site name and the footer both link to `/`.
- **Always hide `input.visually-hidden`, even when focused.** The common
  `.visually-hidden:not(:focus):not(:active)` rule (meant for skip links) reveals a hidden radio
  when its label is clicked, because the radio takes focus. In CSS-only toggles a native radio
  popped in and shifted the options.
- **Chart dots on a stretched SVG** (`preserveAspectRatio="none"`): draw each as a zero-length
  segment (`M x y h0`) with round caps and `vector-effect: non-scaling-stroke`, all in one path.
  They stay round at any aspect ratio, and hundreds of readings cost one element.
- **Check the 320 px fit in every state, not only the one in front of you.** A `white-space:
  nowrap` date beside a heading pushed one preview state into sideways scrolling; the active
  state looked fine. A "fits 320px" test across every state caught it.
- **Hidden labels still take up layout.** Minor axis labels with `visibility: hidden` at a
  chart's edge widened the page at 320 px though nobody saw them. Find these by walking text
  nodes' ranges, not element boxes.
- **A percentage height on a shared card shell resolves against a stretched grid item,** so a
  card placed lower in the grid overflowed. Every test passed; only a phone screenshot caught it.
- **In a sideways-scrolling list, set `scroll-padding-inline` to the gutter and fade.** Chrome
  treats a link with a sliver showing at the edge as in view and doesn't scroll, so a keyboard
  user sees a faded fragment. Only a Tab-through test found it.
- **A short inline link right under a `<summary>` fails axe's `target-size`** (WCAG 2.2): its box
  is only the text's height. `display: inline-block` makes the line height the target. Run axe
  with each `<details>` open.
- **`<time datetime>` has no range form.** A period is two `<time>` elements joined by text.
- **On a chart climbing towards a target, label the target line at its start;** at the end the
  label collides with the last point.
- **Look at a screenshot of every changed page.** A page that dropped the standard line under its
  `<h1>` ("Last updated") left the next heading reading as a subtitle. Every test passed; only the
  screenshot showed it.
- **A chart's `nowrap` axis labels count towards its minimum width,** so data-driven labels can
  widen a page: a weekly data change altered which dates showed and widened a page by half a pixel
  at 320 px under Linux's font. `contain: inline-size` on the label cells keeps them out of the
  minimum width. Data-driven text needs the same care as fixed text (alexanderwebber.com).
- **A notification opt-in must handle a browser that says nothing.** In a normal Chrome tab on
  Android, `Notification.requestPermission()` resolved `"default"` with no prompt at all
  (Chrome's quiet permission UI, 2026-12-08). Show the current permission state, and on
  `"default"` or `"denied"` explain how to allow notifications from the address bar's site
  controls (the tune icon, then Permissions, then Notifications). Cover it with an end-to-end
  test that stubs `requestPermission` to return `"default"`.
- **On back and forward, Chrome focuses the element the URL's fragment names (when it's
  focusable) after `popstate`,** overriding focus a hash router set. Restore it in a `setTimeout`,
  and test focus after `goBack()` (alexanderwebber.com).
- **SVG in Chrome:** a stroked shape's `getBoundingClientRect` leaves out the stroke, so Playwright
  calls a stroked line "not visible"; text inside a `display: none` group still returns range
  boxes; and an inline `<svg>` holding links becomes a Tab stop of its own unless it has
  `tabindex="-1"` (alexanderwebber.com).
- **Chrome prints stroked SVG text twice.** A label with a halo (`stroke` with `paint-order:
  stroke`) became two text runs in the PDF, so its text layer read "BBuuiilltt" for copying,
  search, screen readers and CV parsers, while the page looked right. Draw the halo as a separate
  copy behind the label with a no-op filter (`<filter><feOffset dx="0" dy="0"/></filter>`), which
  Chrome prints as an image, and read back any generated PDF's text before shipping it.
- **IntersectionObserver counts the target's own `clip-path`,** so a sweep that starts fully
  clipped reads as out of view on its first frame: observe a wrapper of the animated element.
  Playwright's phone emulation drew frames about 0.25 s apart, so a timing test counts from the
  first frame after the scroll (`requestAnimationFrame`), not from the scroll call.
- **A detail opened from a picture must keep the reader's place.** A check that the opened card
  was "in the viewport" passed while the page jumped 620 px to a card beneath the picture. Also
  assert that the page doesn't scroll, and that what the detail's buttons change stays in view
  (alexanderwebber.com).
- **A focused skip link that overlays the header fails axe's target-size check.** Put it in the
  flow when focused (family-admin).
- **Judge a phone mock-up as a reader, one real-size screen at a time, before showing it.** An agent's own check for overlaps passed two dense timeline mock-ups that the owner found unreadable at once. A picture designed for paper doesn't shrink to a phone: for dense records, drill down (categories with a summary strip, then one category over time, then one item) with a pinned trail and the browser's back button.
- **Before showing a design, check its gaps and its emphasis.** Every row the design follows
  through elsewhere has its follow-through (a column filled beside three lanes and empty beside
  the fourth reads as a dead end), and a highlight says something about everything left plain
  (five stars for "added value" among 52 changes read as if the rest added little).
- **Settle a layout detail on the real pages, in CI's font, before the spec states it.** A
  throwaway uncommitted edit to the real layout, shot with the project's screenshot script at
  320 px as well as the usual phone, showed what canvas mock-ups hadn't: the header's links
  wrapped in one section's font and not in another's. Measure the widest text with DejaVu Sans
  (CI's Linux) and Roboto (Android) injected: the bold site name was 33 px wider on CI than in a
  mock-up shot on Windows, and wrapped at 360 px. Only then write "fits at N px" into the spec, so
  the owner settles any trade-off before the build (alexanderwebber.com).
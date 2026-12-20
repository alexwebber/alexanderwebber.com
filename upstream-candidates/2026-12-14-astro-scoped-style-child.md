Extracting markup into a child component drops the parent's scoped-style attribute from the moved
elements: Astro passes the parent's `data-astro-cid-*` to the child as a prop set to `true`, which a spread
renders as `="true"` on one element only. Put it back bare on each moved element, or expect every page
using it to change in a `dist/` diff. (spec 006, 2026-12-14)

axe-core 4.14.1 reports `color-contrast` on a button under dark scheme plus forced colours from the authored
colour (1.33:1) while Chromium draws it yellow on black; check the drawn pixels before treating it as real.
(spec 006, 2026-12-17)

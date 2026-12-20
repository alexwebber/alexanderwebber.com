A computed-style comparison of two builds served side by side differs run to run in widths and heights
when web fonts arrive at different moments; block the font files on both sides (`context.route`) so both lay
out with the fallback, and compare `@font-face` and preloads separately. (spec 006, 2026-12-14)

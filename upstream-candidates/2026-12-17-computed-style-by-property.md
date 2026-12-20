A computed-style comparison must compare property by property: `getComputedStyle` lists custom properties
(`--x`) in stylesheet order, so joining its list into one string called every element changed when only the
CSS rules' order had moved; and pair elements without `style`, `link` and `script`, or one extra inline
style block shifts every pairing after it. (spec 006, 2026-12-17)

# 2026-12-28: Inter Tight and Space Grotesk from Fontsource 6.0.1

Decision made by the agent within the standing maintenance rule (adopt core framework and key library
updates; hold only with a recorded reason).

- **`@fontsource/inter-tight` and `@fontsource/space-grotesk`, 5.3.0 → 6.0.1.** Version 6 builds the
  files from the fonts' sources and ships WOFF2 only: every `.woff` file is gone
  ([migration guide](https://github.com/fontsource/fontsource/blob/main/website/docs/getting-started/migrate-v6.mdx)).
  The names of the `.woff2` files the pages load are unchanged.
- **The share images** (`src/shared/og/render.ts`, `src/sections/cv/og/card.ts`) read Space Grotesk's
  WOFF2, which Satori now supports (its README, and 0.67.1 is installed). The bundled Inter files stay
  WOFF: they are our own copies, not the package's.
- **The CV's label widths** (`scripts/gen-cv-metrics.ts`) are read from the WOFF2 files with Node's own
  Brotli, so there is still no font library. All 231 characters both versions map have the same width at
  both weights, so no label moves. Version 6 maps 55 more characters and drops one (Ă).
- **An optical size fault in version 6**
  ([fontsource #2022](https://github.com/fontsource/fontsource/issues/2022)) changed the widths of
  Piazzolla and Source Serif 4. Ours have none: the equal widths above show it.

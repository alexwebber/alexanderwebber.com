# 2026-12-23: Astro 7.5.3, MapLibre GL 6.23.1, Wrangler 4.177.0

Decision made by the agent within the standing maintenance rule (adopt core framework and key library
updates; hold only with a recorded reason).

- **Astro 7.5.2 → 7.5.3**: fixes only. The nearest to us is pages built without their CSS when the
  build runs from a Windows path typed with different casing.
- **MapLibre GL 6.23.0 → 6.23.1**: three fixes (symbols on globe terrain, the compact attribution
  inside a hidden element, centimetre-scale distances).
- **Wrangler 4.176.0 → 4.177.0**: drops the Cloudflare SDK, and with it the deprecated
  `node-domexception`. Its one feature changes `wrangler init`, which we don't use. A deploy dry run
  reads 548 files and lists all 4 bindings. It still recommends `cf` 1.0; no move yet.
- **Build output against `main`**: 294 files identical. Only MapLibre's three bundles and the
  `RaceMap` script that loads them changed.
- **Lockfile**: 72 entries removed and 45 changed, because Astro and Vite now share one copy of
  Rolldown 1.5.1 with the top level, and Wrangler's SDK is gone.
- **Audit**: 2 high and 3 moderate, all one chain: `astro` → `svgo` → `css-select` → `domutils` and
  `css-what` (`domutils` up to 4.0.2 can be slow or overflow the stack on hostile documents). It isn't
  from this bump. svgo runs only at build time, on our own SVG files, so no visitor's input reaches it.
  No compatible fix: svgo 4.1.0, the latest, asks for `css-select` 6. Dependabot raises no alert.
- **TypeScript** stays at 6.0.3 (`2026-12-20-core-versions.md`): `@astrojs/check` 0.9.12 still accepts
  only 5.x and 6.x.

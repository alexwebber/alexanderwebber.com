# 2026-12-23: MapLibre GL 6.23.1 and Wrangler 4.177.0; Astro held at 7.5.2

Decision made by the agent within the standing maintenance rule (adopt core framework and key library
updates; hold only with a recorded reason).

- **Astro 7.5.3 tested and held** (pinned to exactly 7.5.2, `holds` in `process/hooks.ts`). Its new CSS
  splitting turns `RaceMap`'s `maplibre-gl.css?url` import into an empty JavaScript chunk, which the
  map's script loads when the page opens. Nothing of MapLibre may be requested before "Load interactive
  map" is clicked, and `tests/e2e/races.spec.ts` caught it on phone and desktop. Astro has the bug as
  [#19147](https://github.com/withastro/astro/issues/19147), with a fix open in
  [#19148](https://github.com/withastro/astro/pull/19148). None of 7.5.3's fixes is one we need. Take
  the first release with the fix, and restore the `^` range then.
- **MapLibre GL 6.23.0 → 6.23.1**: three fixes (symbols on globe terrain, the compact attribution
  inside a hidden element, centimetre-scale distances). The 19 race tests pass with it on Astro 7.5.2.
- **Wrangler 4.176.0 → 4.177.0**: drops the Cloudflare SDK, and with it the deprecated
  `node-domexception`. Its one feature changes `wrangler init`, which we don't use. A deploy dry run
  lists all 4 bindings. It still recommends `cf` 1.0; no move yet.
- **Audit**: 2 high and 3 moderate, all one chain: `astro` → `svgo` → `css-select` → `domutils` and
  `css-what` (`domutils` up to 4.0.2 can be slow or overflow the stack on hostile documents). It isn't
  from this bump. svgo runs only at build time, on our own SVG files, so no visitor's input reaches it.
  No compatible fix: svgo 4.1.0, the latest, asks for `css-select` 6. Dependabot raises no alert.
- **TypeScript** stays at 6.0.3 (`2026-12-20-core-versions.md`): `@astrojs/check` 0.9.12 still accepts
  only 5.x and 6.x.

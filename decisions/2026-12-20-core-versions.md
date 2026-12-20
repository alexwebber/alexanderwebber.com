# 2026-12-20: Core versions pass and TypeScript 7.1.2 recheck

Decision made by the agent within the standing maintenance rule (adopt core framework and key
library updates; hold only with a recorded reason).

- **Adopted:** `astro` 7.4.14 → 7.5.2 (Node floor unchanged at `>=22.23.4`), `wrangler` 4.171.0 →
  4.176.0 (dry run clean: 545 assets, all 4 bindings; note Wrangler now prints a banner noting
  `cf` 1.0 as Cloudflare's recommended CLI), `maplibre-gl` 6.21.0 → 6.23.0, and `satori` 0.64.3 →
  0.67.1 (0.65 switched text shaping from `harfbuzzjs` to `harfrust`).
- **Share images & build comparison against `main`'s old `node_modules`:** all 11 deploy OG PNGs
  in `dist/og/` are byte-identical, and `tests/unit/og.test.ts` passes (60/60). The only `dist/`
  differences are MapLibre's bundles (`maplibre-gl` JS/CSS/worker and `RaceMap`'s script hash) and
  `Timeline`'s script chunk hash in `cv/index.html` (10 bytes smaller under Astro 7.5.2's bundler).
- **`fflate` override removed:** `satori@0.67.1` pins `fflate@0.7.5` directly (verified with
  `npm ls fflate`), so `overrides.fflate` is removed from `package.json`, along with its check in
  `process/hooks.ts` and `.claude/skills/session-start/SKILL.md`.
- **Audit:** `npm audit fix` bumped `semver` 7.8.5 → 7.8.6 (clearing moderate
  `GHSA-rfgr-cjwv-66j6`). 0 high/critical vulnerabilities; 4 moderate remain in `css-what` via
  `astro` → `svgo` (build-time SVG optimizer, no non-breaking fix).
- **TypeScript 7.1.2 tested and kept held at 6.0.3:** TypeScript 7.1.2 is now stable, meeting the
  2026-11-29 hold's first condition. Tested with `astro check`: `@astrojs/check@0.9.12` (peer range
  `^5.0.0 || ^6.0.0`) still refuses TypeScript 7.x (`astro check does not currently support
  TypeScript 7.0`), pointing to `@astrojs/ts-content-mapper` (`0.2.1`, explicitly marked
  experimental by Astro) with `tsc --noEmit --runExternalCode`. Hold updated in `process/hooks.ts`
  to revisit once `@astrojs/ts-content-mapper` leaves experimental or Astro deprecates `astro check`.

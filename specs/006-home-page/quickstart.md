# Quickstart: validating the home page

How to prove each part works, from made-up previews to go-live. Run JS suites from PowerShell with the
repository's Node; `npm test` wraps Vitest here (`scripts/process/vitest.ts`). The routes and states are in
[contracts/routes.md](contracts/routes.md); the refusals in [contracts/guards.md](contracts/guards.md).

## 1. Setup

```powershell
npm ci
npm run gen-types
$env:SHELL_PREVIEW = '1'; npm run build; Remove-Item Env:SHELL_PREVIEW
npx astro preview
```

Open `/home-preview/typical/` and the other states. A deploy build (no `SHELL_PREVIEW`) still serves the stub at
`/` while `data/cv/page.yaml` has `listed: false`.

## 2. The text file and its approval (FR-017, SC-005)

```powershell
npm test -- tests/unit/home tests/contract/schemas.test.ts
npm run validate-data
```

Every case below is planted alone in a scratch copy, fails with a message naming file, list, item and field, and
no message contains the sentinel word planted in every text field:

| Planted | Expected |
|---|---|
| One character of `coming.items[0].text` changed | `... the text has changed since the owner approved it on <date>: the owner must approve it again` |
| An unknown key; a 61-character `title`; a list with 6 items | Schema messages, the value never quoted |
| `until: someday` | Schema: `is not a date or a known condition (writing-live)` |
| A file `data/home/notes.txt` | `is not an expected home page file` |
| "open to work" in a list item | `... says the owner is looking for work (FR-018)` |
| A term from a made-up private-terms file (`PRIVATE_TERMS` set for the test) | `... holds a private term (FR-016)`, the term not in the output |
| `link: /cv/` with the CV unlisted; `link: /writing/` with Writing not live | `... points at a page this build doesn't publish` |

Then `npm run build` over the same scratch copy, listed, stops in `astro:build:start` with the same message and
`dist/` untouched. With no private-terms list and `live-freshness` set, the build fails with the "no list"
message; without it, it warns.

## 3. The switch both ways (US5, SC-006)

`tests/e2e/cv-launch.spec.ts` builds a scratch copy each way:

- **Unlisted:** `/` is byte-for-byte the stub (with 005's Writing line if merged), `/og/site.png` is the stub's
  card, and no file in `dist/` links `/cv/`.
- **Listed:** `/` has the header's "CV" and the hero's **Read my CV**, both to `/cv/`; `/og/site.png` is the new
  card; spec 004's listed checks pass.

## 4. The page (US1 to US4, FR-001 to FR-023, SC-001, SC-003, SC-004, SC-007, SC-008)

```powershell
npx playwright test tests/e2e/home.spec.ts tests/a11y/home.spec.ts
npm test -- tests/unit/home tests/unit/running-home.test.ts tests/unit/cv-home.test.ts tests/unit/writing/home.test.ts tests/unit/check-boundaries.test.ts tests/unit/og.test.ts
node scripts/check-boundaries.ts
node scripts/lighthouse-budget.mjs --path=/home-preview/typical/ --path=/home-preview/long/
```

At 320, 360, 375, 390, 768, 1024, 1440 and 1920 px, light and dark, forced colours, scripts off:

- **First screen** at 320 x 568, 360 x 640, 375 x 667 and 390 x 844: the name, headline, the header's "CV" and
  **Read my CV** are in view, with and without the photo (SC-001; the mock-ups had 230 px or more to spare).
- **Hero**: one `<h1>`; the headline and pitch equal `/cv-preview/<same state>/`'s, word for word (SC-004);
  LinkedIn only when set; no photo box without a photo.
- **Running door**: each figure equals the one Running's own entry computes from the same fixture for the pinned
  day (SC-003); in `finished`, no Donate and the final total; in `exceeded`, the bar full and the real figures;
  in `stale` and `stale-figures`, the notice; in `no-running`, the heading and link only.
- **Writing**: in `writing-not-live`, no `/writing/` link anywhere and the `writing-live` item shows; in
  `writing-live`, the door with Writing's line and "Writing" in the header.
- **Lists**: side by side from 48rem, stacked below; an item past its `until` is gone.
- No sideways scroll; axe finds nothing; no script but `Nav`'s inline one; no third-party request (SC-007).
- **Each source removed** (fundraising, runs, freshness, photo, LinkedIn, Writing): the page builds and shows no
  empty box (SC-008).
- **Lighthouse (mobile)**: performance >= 90, accessibility 100, LCP <= 2.5 s, same-origin JS <= 10 KB gzip,
  HTML+CSS+JS <= 150 KB gzip (SC-002).
- **The professional theme's lift** (research.md R6): `/cv-preview/*` and `/writing-preview/*` pages' computed
  styles and `dist/` unchanged before and after; `tests/unit/design-tokens.test.ts` checks the theme's pairs.
- **Running unchanged**: after `StaleNotice.astro` is extracted, Running's pages in `dist/` are unchanged.

## 5. The owner's review before go-live (SC-009)

1. The PR's screenshots of `/home-preview/real/`: phone and desktop, light and dark.
2. The agent builds with `SHELL_PREVIEW=1`, starts `npx astro preview --host` on the laptop and gives him
   `http://<laptop-ip>:4321/home-preview/real/` to open on his phone over home Wi-Fi; he finds the CV, Running,
   Donate and (once live) Writing each in one tap. The agent stops the server afterwards.
3. The page's words go to him in in-chat question rounds before the PR that carries them merges; his edits go
   into `VOICE.md`.

## 6. Go-live day (with spec 004's T118)

1. The career export sets `listed: true`; `import-cv` writes it (and the LinkedIn address, once given).
2. The full gate passes locally and in the PR; the switch test (step 3) passes on the real data.
3. After merge and deploy: `https://alexanderwebber.com/` shows the new page on a phone and a desktop, **Read
   my CV** reaches `/cv/`, `/og/site.png` is the new card, and the sitemap lists `/cv/`.
4. The photo, when approved, follows in its own PR (`scripts/add-home-photo.ts`, the crop and shape put to him
   with screenshots first).

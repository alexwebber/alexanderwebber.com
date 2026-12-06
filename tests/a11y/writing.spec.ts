// Writing's accessibility (spec 005 T046; WCAG 2.2 AA; contracts/routes.md *Every Writing page*), over
// the made-up previews (SHELL_PREVIEW=1, tests/fixtures/writing-preview/): zero axe violations on every
// page of every state, in light and dark, and in forced colours on the phone project with the boxes drawn
// by a background (the take, a quote) keeping their borders; the heading outline (one h1, no level
// skipped); and a Tab sweep from the top reaching every link of the page, each focused element fully in
// view.
import { expect, test, type Page } from '@playwright/test';
import { loadWriting } from '../../src/sections/writing/data/writing.ts';
import { briefPath, listPath, strandPath } from '../../src/sections/writing/paths.ts';
import { PREVIEW_STATES, previewPaths, previewStore, type PreviewState } from '../fixtures/writing-preview/store.ts';
import { axe, fullSweep, outline, sweepOnlyInDark } from '../helpers/a11y.ts';

/** Every page of a state: the list, the intro and each brief. */
function pages(state: PreviewState): string[] {
  const paths = previewPaths(state);
  return [listPath(paths), strandPath(paths), ...loadWriting(previewStore(state))!.briefs.map((b) => briefPath(paths, b.brief.id))];
}

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
}

for (const state of PREVIEW_STATES) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${state}: every page passes axe in ${colorScheme} mode`, async ({ page }) => {
      sweepOnlyInDark(colorScheme);
      await page.emulateMedia({ colorScheme });
      for (const path of pages(state)) {
        await open(page, path);
        expect(await axe(page), path).toEqual([]);
      }
    });
  }

  test(`${state}: every page passes axe in forced colours, the take and quotes keeping their borders`, async ({ page }) => {
    test.skip(!fullSweep(), 'forced colours are swept in the phone project');
    await page.emulateMedia({ forcedColors: 'active' });
    for (const path of pages(state)) {
      await open(page, path);
      expect(await axe(page), path).toEqual([]);
      for (const box of await page.locator('main :is(.writing-take, .writing-quote)').all()) await expect(box).not.toHaveCSS('border-top-style', 'none');
    }
  });

  test(`${state}: headings in order, and Tab reaches every link with each in view`, async ({ page }) => {
    for (const path of pages(state)) {
      await open(page, path);
      await outline(page);
      expect(await page.locator('main h1').count(), path).toBe(1);
      // Tag every visible link, then Tab from the top until each has been focused, checking its box.
      const total = await page.evaluate(() => {
        const els = [...document.querySelectorAll('a[href]')].filter((el) => el.getClientRects().length > 0);
        els.forEach((el, i) => el.setAttribute('data-sweep', String(i)));
        return els.length;
      });
      const seen = new Set<string>();
      for (let presses = 0; presses < total + 5 && seen.size < total; presses++) {
        await page.keyboard.press('Tab');
        const focused = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const r = el.getBoundingClientRect();
          return { index: el.getAttribute('data-sweep'), inView: r.top >= -1 && r.left >= -1 && r.bottom <= window.innerHeight + 1 && r.right <= window.innerWidth + 1 };
        });
        if (focused.index === null) continue;
        expect(focused.inView, `${path}: link ${focused.index} in view when focused`).toBe(true);
        seen.add(focused.index);
      }
      expect(seen.size, `${path}: links reached by Tab`).toBe(total);
    }
  });
}

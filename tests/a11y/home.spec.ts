// The new home page's accessibility (spec 006 T031, T035, T043; FR-022; WCAG 2.2 AA), over every preview
// state (tests/fixtures/home-preview/): zero axe violations in light, dark and forced colours, a sound
// heading outline with one h1, named regions, every link reached by Tab with a visible focus ring and in
// view, distinct link names, the door's figures in words and its bar and buttons distinguishable in
// forced colours. The page without scripts is checked in tests/e2e/home.spec.ts (axe can't run there).
// The page over the repository's real data, `real` (T050), is swept with the made-up states.
import { expect, test, type Page } from '@playwright/test';
import { PREVIEW_STATES, REAL_STATE, previewHome, realHome, type PreviewState } from '../fixtures/home-preview/store.ts';
import { axe, fullSweep, outline, sweepOnlyInDark } from '../helpers/a11y.ts';

type HomePreview = PreviewState | typeof REAL_STATE;
const home = (state: HomePreview) => (state === REAL_STATE ? realHome() : previewHome(state));

async function open(page: Page, state: HomePreview) {
  const response = await page.goto(`/home-preview/${state}/`);
  expect(response?.status(), state).toBe(200);
}

for (const state of [...PREVIEW_STATES, REAL_STATE]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${state}: passes axe in ${colorScheme} mode`, async ({ page }) => {
      sweepOnlyInDark(colorScheme);
      await page.emulateMedia({ colorScheme });
      await open(page, state);
      expect(await axe(page)).toEqual([]);
    });
  }

  test(`${state}: passes axe in forced colours, the buttons and the bar keep an edge`, async ({ page }) => {
    test.skip(!fullSweep(), 'forced colours are swept in the phone project');
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page, state);
    expect(await axe(page)).toEqual([]);
    for (const button of await page.locator('.home-button, .fundraising-donate').all()) await expect(button).not.toHaveCSS('border-top-style', 'none');
    for (const bar of await page.getByRole('meter').all()) await expect(bar).not.toHaveCSS('border-top-style', 'none');
  });

  test(`${state}: one h1, headings never skip a level, and the hero and doors are named regions`, async ({ page }) => {
    const { hero, text, writing } = home(state);
    await open(page, state);
    await outline(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('region', { name: hero.name, exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: text.running.heading, exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: text.writing.heading, exact: true })).toHaveCount(writing.live ? 1 : 0);
  });

  test(`${state}: every link has a name of its own: no two names lead to different places`, async ({ page }) => {
    await open(page, state);
    const links = await page.locator('a[href]').evaluateAll((as) => as.map((a) => ({ name: (a.textContent ?? '').replace(/\s+/g, ' ').trim(), href: a.getAttribute('href') })));
    const byName = new Map<string, Set<string>>();
    for (const { name, href } of links) byName.set(name, (byName.get(name) ?? new Set()).add(href!));
    expect([...byName].filter(([, hrefs]) => hrefs.size > 1)).toEqual([]);
    expect(links.every(({ name }) => name.length > 0)).toBe(true);
  });
}

for (const state of ['typical', 'writing-live', 'finished'] as const) {
  test(`${state}: Tab reaches every link, each with a visible focus ring, fully in view`, async ({ page }) => {
    await open(page, state);
    const count = await page.locator('a[href]').evaluateAll((as) => {
      as.forEach((a, i) => a.setAttribute('data-tab-index', String(i)));
      return as.length;
    });
    const seen = new Set<string>();
    for (let presses = 0; presses < count + 5 && seen.size < count; presses++) {
      await page.keyboard.press('Tab');
      const focused = page.locator(':focus');
      const index = await focused.getAttribute('data-tab-index');
      if (index === null) continue;
      seen.add(index);
      if (await focused.evaluate((el) => el.classList.contains('skip-link'))) continue;
      await expect(focused).not.toHaveCSS('outline-style', 'none');
      const box = (await focused.boundingBox())!;
      const viewport = page.viewportSize()!;
      expect(box.y).toBeGreaterThanOrEqual(-1);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
    }
    expect(seen.size).toBe(count);
  });
}

test("the door's figures are in words and the bar is a named meter (FR-022)", async ({ page }) => {
  await open(page, 'typical');
  const door = page.locator('[data-running-door]');
  await expect(door.locator('[data-fundraising-lead]')).toHaveText('£1,250 raised of £2,000');
  await expect(door.locator('[data-fundraising-secondary]')).toContainText('37 supporters');
  const meter = door.getByRole('meter');
  await expect(meter).toHaveAccessibleName('Fundraising target £2,000: progress');
  await expect(meter).toHaveAttribute('aria-valuetext', '£1,250 of £2,000, 62%');
});

test('the photo has its text alternative, and the page none without one', async ({ page }) => {
  const { text } = previewHome('typical');
  await open(page, 'typical');
  await expect(page.locator('[data-home-hero]').getByRole('img')).toHaveAccessibleName(text.photo!.alt);
  await open(page, 'no-photo');
  await expect(page.locator('[data-home-hero]').getByRole('img')).toHaveCount(0);
});

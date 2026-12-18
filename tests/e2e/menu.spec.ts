// Running's tab row (spec 007 US2, FR-009 to FR-011, SC-007; was the Running menu in the header, owner
// 2026-11-06). The row is in the page, never in the banner: under the page heading and its Garmin line,
// before "Last updated". It marks the page's own tab (aria-current="page"), or on a run, a year, a race
// and a story chapter that area's tab ("true"). On a phone it is one line that swipes sideways instead of
// wrapping, so it never pushes the landing page's Donate below the first screen: only the list scrolls,
// never the page; it fades out at its end; the current tab is scrolled into view on load (a small inline
// script), and a tab that takes keyboard focus scrolls into view by itself. Without JavaScript the list
// starts at its beginning. A desktop shows every tab. Every Running page in the row is checked, so a new
// area is covered.
//
// Above the row, the site header keeps the name and the menu's two links on one line at 320 and 360 px
// (spec 007 FR-005, SC-005), the name 16 px below 360 px and 20 px from it (owner, 17 Dec 2026: T012's
// measurement, option A). These run under each machine's own font, CI's DejaVu Sans the widest.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { PHONE_ONLY } from '../helpers/projects.ts';

const menu = (page: Page) => page.getByRole('navigation', { name: 'Running', exact: true });
const list = (page: Page) => menu(page).getByRole('list');
const siteMenu = (page: Page) => page.getByRole('banner').getByRole('navigation', { name: 'Site', exact: true });

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
}

/** The row's lines: its items' distinct tops. */
const lines = (page: Page) => list(page).locator('li').evaluateAll((items) => new Set(items.map((li) => Math.round(li.getBoundingClientRect().top))).size);

/** The row's links, from the landing page. */
async function menuPaths(page: Page): Promise<string[]> {
  await open(page, '/running/');
  const hrefs = await menu(page).getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')!));
  expect(hrefs.length).toBeGreaterThan(4);
  return hrefs;
}

/** The first link on `path` whose href matches `pattern`, if any. */
async function firstLink(page: Page, path: string, pattern: RegExp): Promise<string | undefined> {
  await open(page, path);
  const hrefs = await page.getByRole('main').getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
  return hrefs.find((href) => pattern.test(href));
}

/** How far a link sits outside the list's clear part (inside its padding, before the fade): 0 if fully shown. */
const outside = (link: Locator) =>
  link.evaluate((a) => {
    const ul = a.closest('ul')!;
    const box = ul.getBoundingClientRect();
    const style = getComputedStyle(ul);
    const left = box.left + parseFloat(style.paddingLeft);
    const right = box.right - parseFloat(style.paddingRight);
    const r = a.getBoundingClientRect();
    return Math.max(0, left - r.left, r.right - right);
  });

test.describe('its place and marks', () => {
  test('on every area\'s page: one row, in main and not the banner, after the heading block and before "Last updated", its own tab marked', PHONE_ONLY, async ({ page }) => {
    for (const path of await menuPaths(page)) {
      await open(page, path);
      await expect(page.getByRole('navigation', { name: 'Running', exact: true }), path).toHaveCount(1);
      await expect(page.getByRole('banner').getByRole('navigation', { name: 'Running', exact: true }), path).toHaveCount(0);
      await expect(page.getByRole('main').getByRole('navigation', { name: 'Running', exact: true }), path).toHaveCount(1);
      await expect(menu(page).locator('a[aria-current="page"]'), path).toHaveAttribute('href', path);
      await expect(menu(page).locator('[aria-current]'), path).toHaveCount(1);
      // The row comes straight after the heading block (the <h1> and any Garmin line) and before "Last
      // updated", where the page has one (the story has none).
      const order = await page.locator('main').evaluate((main) => {
        const nav = main.querySelector('nav[aria-label="Running"]')!;
        const header = main.querySelector('.page-header')!;
        const updated = main.querySelector('[data-last-updated]');
        return {
          afterHeader: nav.previousElementSibling === header,
          beforeUpdated: updated ? (nav.compareDocumentPosition(updated) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 : true,
        };
      });
      expect(order, path).toEqual({ afterHeader: true, beforeUpdated: true });
    }
  });

  test("a run, a year, a race and a story chapter mark their area's tab as the current location", PHONE_ONLY, async ({ page }) => {
    const run = await firstLink(page, '/running/training/', /^\/running\/runs\/[^/]+\/$/);
    const year = await firstLink(page, '/running/training/', /^\/running\/training\/\d{4}\/$/);
    // A race page where one is built from the data; otherwise the test-only race preview.
    const race = (await firstLink(page, '/running/races/', /^\/running\/races\/[^/]+\/$/)) ?? '/race-preview/riverside-half-2026/';
    const pages: [string | undefined, string][] = [
      [run, '/running/training/'],
      [year, '/running/training/'],
      [race, '/running/races/'],
      ['/story-preview/four-chapters/', '/running/story/'],
    ];
    for (const [path, area] of pages) {
      if (!path) continue; // nothing of that kind published yet
      await open(page, path);
      await expect(page.getByRole('banner').getByRole('navigation', { name: 'Running', exact: true }), path).toHaveCount(0);
      await expect(menu(page).locator('[aria-current]'), path).toHaveCount(1);
      await expect(menu(page).locator('[aria-current="true"]'), path).toHaveAttribute('href', area);
    }
  });

  test('is navigation of ordinary links, not tabs that switch panels (FR-010)', PHONE_ONLY, async ({ page }) => {
    await open(page, '/running/goals/');
    await expect(menu(page).getByRole('tab')).toHaveCount(0);
    await expect(page.getByRole('tablist')).toHaveCount(0);
    // The current tab's mark is a border and bold, never colour alone (R8).
    const mark = await menu(page).locator('a[aria-current="page"]').evaluate((a) => {
      const style = getComputedStyle(a);
      return { border: parseFloat(style.borderBottomWidth), style: style.borderBottomStyle, weight: Number(style.fontWeight) };
    });
    expect(mark.border).toBeGreaterThanOrEqual(2);
    expect(mark.style).toBe('solid');
    expect(mark.weight).toBeGreaterThanOrEqual(600);
  });
});

test.describe('on a phone', () => {
  for (const width of [360, 320]) {
    test(`at ${width} px the row is one line that scrolls on its own, and no page scrolls sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      for (const path of await menuPaths(page)) {
        await open(page, path);
        expect(await lines(page), path).toBe(1);
        const sizes = await list(page).evaluate((ul) => ({ scroll: ul.scrollWidth, client: ul.clientWidth, overflow: getComputedStyle(ul).overflowX }));
        expect(sizes.scroll, path).toBeGreaterThan(sizes.client);
        expect(sizes.overflow, path).toBe('auto');
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
      }
    });

    // Owner, 17 Dec 2026 (T012): the name and the menu's two links share one line on every Running page
    // and the CV page, in every font we test; CI's DejaVu Sans is the widest, with 3 px to spare at 360.
    test(`at ${width} px the name and the menu share one line on Running's pages and the CV page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      for (const path of [...(await menuPaths(page)), '/cv/']) {
        await open(page, path);
        const size = await page.locator('.site-name').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
        expect(size, path).toBe(width < 360 ? 16 : 20);
        const links = siteMenu(page).getByRole('link');
        // The menu's links follow the data (CV while listed): one link fits whatever the font, and with
        // three the menu takes its own line (FR-005).
        expect(await links.count(), path).toBeGreaterThanOrEqual(1);
        if ((await links.count()) !== 2) continue;
        const name = (await page.getByRole('banner').getByRole('link', { name: 'Alexander Webber', exact: true }).boundingBox())!;
        for (const box of await links.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect))) {
          expect(box.top, path).toBeLessThan(name.y + name.height);
          expect(box.bottom, path).toBeGreaterThan(name.y);
          expect(box.right, path).toBeLessThanOrEqual(width);
        }
      }
    });
  }

  test("each page's own tab is fully in view, clear of the fade, as the page opens (SC-007)", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    for (const path of await menuPaths(page)) {
      await open(page, path);
      const current = menu(page).locator('a[aria-current="page"]');
      await expect(current, path).toHaveAttribute('href', path);
      expect(await outside(current), path).toBeLessThan(1);
    }
  });

  test('the row runs edge to edge with its rule, and the tabs keep 24 px targets', async ({ page }) => {
    for (const width of [320, 360]) {
      await page.setViewportSize({ width, height: 640 });
      await open(page, '/running/');
      const nav = (await menu(page).boundingBox())!;
      expect(nav.x).toBeCloseTo(0, 0);
      expect(nav.width).toBeCloseTo(width, 0);
      expect(await menu(page).evaluate((el) => getComputedStyle(el).borderBottomStyle)).toBe('solid');
      for (const box of await menu(page).getByRole('link').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect))) {
        expect(box.height).toBeGreaterThanOrEqual(24);
        expect(box.width).toBeGreaterThanOrEqual(24);
      }
    }
  });

  test('the list fades out at its end, and the last tab shows clearly once scrolled to', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await open(page, '/running/');
    expect(await list(page).evaluate((ul) => getComputedStyle(ul).maskImage)).toMatch(/linear-gradient/);
    const last = menu(page).getByRole('link').last();
    expect(await outside(last)).toBeGreaterThan(0);
    await list(page).evaluate((ul) => { ul.scrollLeft = ul.scrollWidth; });
    expect(await outside(last)).toBeLessThan(1);
  });

  // Without the list's scroll-padding, a link with a sliver showing at the edge counted as in view,
  // and focus left it there, faded.
  test('a tab reached by keyboard scrolls fully into view, clear of the fade', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await open(page, '/running/');
    const last = menu(page).getByRole('link').last();
    expect(await outside(last)).toBeGreaterThan(0);
    // Real Tab presses: skip link, site name, the site's menu, then the row.
    const href = await last.getAttribute('href');
    const inRow = () => page.evaluate((h) => document.activeElement?.closest('nav[aria-label="Running"]') !== null && document.activeElement?.getAttribute('href') === h, href);
    for (let i = 0; i < 20 && !(await inRow()); i++) {
      await page.keyboard.press('Tab');
    }
    await expect(last).toBeFocused();
    await expect.poll(() => outside(last)).toBeLessThan(1);
  });

  test.describe('with JavaScript off', () => {
    test.use({ javaScriptEnabled: false });

    test('the list starts at its beginning, and every tab is still there', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      const paths = await menuPaths(page);
      await open(page, paths.at(-1)!);
      expect(await list(page).evaluate((ul) => ul.scrollLeft)).toBe(0);
      await expect(menu(page).getByRole('link')).toHaveCount(paths.length);
    });
  });
});

test('on a desktop every tab shows: one line, nothing to scroll, no fade (US2.7)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of await menuPaths(page)) {
    await open(page, path);
    expect(await lines(page), path).toBe(1);
    const state = await list(page).evaluate((ul) => ({ scroll: ul.scrollWidth, client: ul.clientWidth, mask: getComputedStyle(ul).maskImage }));
    expect(state.scroll, path).toBeLessThanOrEqual(state.client);
    expect(state.mask, path).toBe('none');
    for (const link of await menu(page).getByRole('link').all()) await expect(link, path).toBeInViewport();
  }
});

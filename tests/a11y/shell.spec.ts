// The shared shell in a real browser (T072-T076, T152): axe (WCAG 2.2 AA rules) in light and
// dark, no sideways scroll at 320px, keyboard use of the skip link, range toggle and data table,
// and the freshness script's three outcomes. /shell-preview/ exists only in a build made with
// SHELL_PREVIEW=1 (astro.config.mjs; tests.yml builds that way). Its data is all synthetic,
// including a fixed build-time freshness, so results don't depend on what the repo has published.
//
// The site's header and section rows (spec 007 T028; SC-008, FR-007, FR-015; research.md R8): axe over
// every page type (tests/helpers/page-types.ts) in light and dark; the current tab's bar and the menu's
// underline still drawn in forced colours, and only on the current ones; the "Site" menu not printed.
import { expect, test, type Page } from '@playwright/test';
import { axe, fullSweep, sweepOnlyInDark } from '../helpers/a11y.ts';
import { open as openType, PAGE_TYPES } from '../helpers/page-types.ts';

const PREVIEW = '/shell-preview/';

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), `${path} is missing: build with SHELL_PREVIEW=1 first`).toBe(200);
}

async function expectNoAxeViolations(page: Page) {
  expect(await axe(page)).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    for (const path of ['/', PREVIEW]) {
      test(`${path} passes axe`, async ({ page }) => {
        sweepOnlyInDark(colorScheme);
        await open(page, path);
        await expectNoAxeViolations(page);
      });
    }

    test('axe also passes with the data table open and another range chosen', async ({ page }) => {
      test.skip(!fullSweep(), 'swept in the phone project');
      await open(page, PREVIEW);
      await page.getByText('All time', { exact: true }).click();
      await page.getByText('Show the data').first().click();
      await expectNoAxeViolations(page);
    });
  });
}

test('an address with no page gets the site\'s own "page not found" page, which passes axe', async ({ page }) => {
  const response = await page.goto('/running/no-such-page/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('main').getByRole('link', { name: "Alexander Webber's home page" })).toHaveAttribute('href', '/');
  await expect(page.getByRole('main').getByRole('link', { name: 'Running', exact: true })).toHaveAttribute('href', '/running/');
  await expectNoAxeViolations(page);
});

// --- The site's header and section rows (spec 007) --------------------------------------------------
// axe's rules don't change with the viewport, so these sweeps run in the phone project only.

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode, the header and rows`, () => {
    test.use({ colorScheme });

    for (const type of PAGE_TYPES) {
      test(`${type.name} passes axe (SC-008)`, async ({ page }) => {
        test.skip(!fullSweep(), 'swept in the phone project');
        test.setTimeout(120_000);
        for (const path of await type.paths(page)) {
          await openType(page, path, type.status);
          expect(await axe(page), path).toEqual([]);
        }
      });
    }
  });
}

const siteNav = (page: Page) => page.getByRole('banner').getByRole('navigation', { name: 'Site', exact: true });

test("in forced colours the current tab's bar and the menu's underline are drawn, and only on the current ones (FR-007, R8)", async ({ page }) => {
  test.skip(!fullSweep(), 'viewport-independent: the phone project');
  await page.emulateMedia({ forcedColors: 'active' });
  await openType(page, '/running/goals/');
  const row = page.getByRole('main').getByRole('navigation', { name: 'Running', exact: true });
  const bars = await row.getByRole('link').evaluateAll((links) =>
    links.map((a) => {
      const style = getComputedStyle(a);
      return { current: a.hasAttribute('aria-current'), style: style.borderBottomStyle, width: parseFloat(style.borderBottomWidth), color: style.borderBottomColor, background: getComputedStyle(a.closest('main')!).backgroundColor };
    }),
  );
  const drawn = (bar: (typeof bars)[number]) => bar.style !== 'none' && bar.width >= 2 && bar.color !== 'rgba(0, 0, 0, 0)' && bar.color !== bar.background;
  expect(bars.filter((bar) => bar.current).map(drawn)).toEqual([true]);
  expect(bars.filter((bar) => !bar.current).filter(drawn), 'a bar under a tab that is not current').toEqual([]);

  const lines = await siteNav(page).getByRole('link').evaluateAll((links) =>
    links.map((a) => {
      const style = getComputedStyle(a);
      return { current: a.hasAttribute('aria-current'), line: style.textDecorationLine, color: style.textDecorationColor, thickness: style.textDecorationThickness };
    }),
  );
  const underlined = (l: (typeof lines)[number]) => l.line.includes('underline') && l.color !== 'rgba(0, 0, 0, 0)';
  expect(lines.filter((l) => l.current).map(underlined)).toEqual([true]);
  expect(lines.filter((l) => l.current)[0]!.thickness).toBe('2px');
  expect(lines.filter((l) => !l.current).filter(underlined)).toEqual([]);
});

test('printed, no page carries the site\'s menu, the CV above all (R8)', async ({ page }) => {
  test.skip(!fullSweep(), 'viewport-independent: the phone project');
  await page.emulateMedia({ media: 'print' });
  for (const path of ['/cv/', '/', '/running/']) {
    await openType(page, path);
    // By CSS, not role: a role query skips hidden elements, so it would pass with no menu at all.
    const menu = page.locator('header.site-header nav[aria-label="Site"]');
    await expect(menu, path).toHaveCount(1);
    await expect(menu, path).toBeHidden();
  }
});

test('no sideways scrolling at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of ['/', PREVIEW]) {
    await open(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBe(0);
  }
});

test('the skip link is the first Tab stop and moves focus to main', async ({ page }) => {
  await open(page, PREVIEW);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('Garmin attribution sits right under the page heading and on each chart', async ({ page }) => {
  await open(page, PREVIEW);
  const underHeading = page.locator('h1 + [data-garmin-attribution]');
  await expect(underHeading).toHaveText('Source: Garmin');
  await expect(page.locator('figcaption [data-garmin-attribution]')).toHaveCount(2);
});

test.describe('range toggle', () => {
  const panel = (page: Page, range: string) => page.locator(`.range-panel[data-range="${range}"]`);

  test('shows one range at a time, 1 year first', async ({ page }) => {
    await open(page, PREVIEW);
    await expect(panel(page, '1y')).toBeVisible();
    await expect(panel(page, '3m')).toBeHidden();
    await expect(panel(page, 'all')).toBeHidden();
  });

  test('is operable by keyboard and exposed as radios', async ({ page }) => {
    await open(page, PREVIEW);
    const group = page.getByRole('group', { name: 'Weight chart range' });
    await expect(group.getByRole('radio')).toHaveCount(3);
    await group.getByRole('radio', { name: '1 year' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(group.getByRole('radio', { name: '3 months' })).toBeChecked();
    await expect(panel(page, '3m')).toBeVisible();
    await expect(panel(page, '1y')).toBeHidden();
  });

  test('each chart is an image with its own text alternative', async ({ page }) => {
    await open(page, PREVIEW);
    await expect(page.getByRole('img', { name: 'Weight, last year Weight fell about 3 kg over the last year.' })).toBeVisible();
  });
});

test('the data table opens from the keyboard', async ({ page }) => {
  await open(page, PREVIEW);
  const summary = page.locator('summary').first();
  await summary.focus();
  await page.keyboard.press('Enter');
  const table = page.getByRole('region', { name: 'Weight: data' });
  await expect(table).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'Date' })).toBeVisible();
  await table.focus();
  await expect(table).toBeFocused();
});

test.describe('last updated', () => {
  const notice = (page: Page) => page.locator('[data-stale-notice]');
  const text = (page: Page) => page.locator('[data-last-updated-text]');

  test('shows the live time and hides the notice while fresh', async ({ page }) => {
    const recent = new Date(Date.now() - 2 * 3_600_000).toISOString().replace(/\.\d+Z$/, 'Z');
    await page.route('**/running/api/freshness', (route) => route.fulfill({ json: { intervals: { last_success_at: recent }, generated_at: recent } }));
    await open(page, PREVIEW);
    await expect(text(page)).toHaveText('Last updated 2 hours ago');
    await expect(notice(page)).toBeHidden();
  });

  test('shows the notice when the live data is older than the threshold', async ({ page }) => {
    const old = new Date(Date.now() - 30 * 3_600_000).toISOString().replace(/\.\d+Z$/, 'Z');
    await page.route('**/running/api/freshness', (route) => route.fulfill({ json: { intervals: { last_success_at: old }, generated_at: old } }));
    await open(page, PREVIEW);
    await expect(text(page)).toHaveText('Last updated 30 hours ago');
    await expect(notice(page)).toBeVisible();
    await expect(notice(page)).toContainText('may be out of date');
  });

  test('keeps the build-time text and notice when the endpoint fails', async ({ page }) => {
    await page.route('**/running/api/freshness', (route) => route.fulfill({ status: 503, body: '' }));
    await open(page, PREVIEW);
    // The preview page fixes its build-time value at 1 Jan 2026 09:00 UTC, stale at build.
    await expect(text(page)).toHaveText('Last updated 1 Jan 2026, 09:00');
    await expect(notice(page)).toBeVisible();
  });
});

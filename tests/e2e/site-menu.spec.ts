// The site's header on every page type (spec 007 T027; US1, US3.4; FR-001 to FR-006, FR-015; SC-001 to
// SC-005), over the page types in tests/helpers/page-types.ts: home, the CV, each Running area, a run, a
// year, a race, a story chapter, the 404 and a Writing-live preview. What each page should hold comes
// from the repository's data (the CV's `listed`, Writing's `live`) through siteMenu(), so absence checks
// follow the data.
//
// On both projects: one banner holding the name and the "Site" menu and no section links; the menu's
// marks as data-model.md's page-type table says; at most one section row, in `main`, with its tab
// marked; every navigation named apart from the others; CV and Running each one tap away. On a desktop:
// the name left and the menu right of one line. On a phone (sizes set in the test): the name and the
// menu's two links on one line at 320 and 360 px on the page types tests/e2e/menu.spec.ts doesn't cover
// (it holds that check, and the name's size, for every Running area and the CV page); with three links
// (the Writing-live preview, and a third link added in the page) the menu on its own line at 320 px with
// every link in view and none swiping, and at every phone width the menu sharing the name's line exactly
// when the two fit (the wrap is the flex row's, never a breakpoint, R7); no sideways scroll at 320 to
// 1920 px, light and dark.
import { expect, test, type Page } from '@playwright/test';
import { open, PAGE_TYPES, type PageType } from '../helpers/page-types.ts';
import { PHONE_ONLY } from '../helpers/projects.ts';

const banner = (page: Page) => page.getByRole('banner');
const siteNav = (page: Page) => banner(page).getByRole('navigation', { name: 'Site', exact: true });
const onProject = (name: 'mobile-360' | 'desktop', why: string) => test.skip(test.info().project.name !== name, why);

/** Every navigation's accessible name on the page (aria-label, or the text aria-labelledby points at). */
const navNames = (page: Page) =>
  page.locator('nav').evaluateAll((navs) =>
    navs.map(
      (nav) =>
        nav.getAttribute('aria-label') ??
        (nav.getAttribute('aria-labelledby') ?? '')
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
          .join(' ')
          .trim(),
    ),
  );

/** The header's geometry: the name, the menu, the row's inner width and gap, and whether the menu scrolls. */
const header = (page: Page) =>
  page.evaluate(() => {
    const wrap = document.querySelector<HTMLElement>('.site-header .wrap')!;
    const style = getComputedStyle(wrap);
    const box = (el: Element) => el.getBoundingClientRect().toJSON() as DOMRect;
    const nav = wrap.querySelector('nav[aria-label="Site"]')!;
    const ul = nav.querySelector('ul')!;
    return {
      name: box(wrap.querySelector('.site-name')!),
      menu: box(nav),
      links: [...nav.querySelectorAll('a')].map(box),
      left: wrap.getBoundingClientRect().left + parseFloat(style.paddingLeft),
      right: wrap.getBoundingClientRect().right - parseFloat(style.paddingRight),
      gap: parseFloat(style.columnGap),
      swipes: ul.scrollWidth > ul.clientWidth,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      width: innerWidth,
    };
  });

type Header = Awaited<ReturnType<typeof header>>;
const oneLine = (h: Header) => h.menu.top < h.name.bottom && h.menu.bottom > h.name.top;

/** Adds a third link (Writing) to the page's menu, as Writing going live will; nothing if it has three. */
async function addThirdLink(page: Page): Promise<void> {
  const list = siteNav(page).getByRole('list');
  const before = await siteNav(page).getByRole('link').count();
  await list.evaluate((ul) => {
    if (ul.querySelectorAll('li').length >= 3) return;
    const li = ul.lastElementChild!.cloneNode(true) as HTMLElement;
    const a = li.querySelector('a')!;
    a.removeAttribute('aria-current');
    a.setAttribute('href', '/writing/');
    a.textContent = 'Writing';
    ul.append(li);
  });
  await expect(siteNav(page).getByRole('link')).toHaveCount(Math.max(before, 3));
}

for (const type of PAGE_TYPES) {
  test.describe(type.name, () => {
    test('one banner: the name and the menu from the data, marked as the page-type table says; at most one section row, in main; every nav named apart (SC-002, SC-003, FR-015)', PHONE_ONLY, async ({ page }) => {
      const paths = await type.paths(page);
      expect(paths.length, 'a page of this type is built').toBeGreaterThan(0);
      for (const path of paths) {
        await open(page, path, type.status);
        await expect(banner(page), path).toHaveCount(1);
        // The banner's links are the name's and the menu's, in order, and nothing else: no section links.
        const links = await banner(page).getByRole('link').evaluateAll((els) => els.map((a) => [a.getAttribute('href'), a.textContent!.trim()]));
        expect(links, path).toEqual([['/', 'Alexander Webber'], ...type.menu.map((item) => [item.href, item.label])]);
        await expect(banner(page).getByRole('navigation'), path).toHaveCount(1);
        await expect(siteNav(page), path).toHaveCount(1);
        // data-model.md *Current location*: "page" on a link to this page, "true" on the page's section.
        const marks = await siteNav(page).getByRole('link').evaluateAll((els) => els.map((a) => a.getAttribute('aria-current')));
        expect(marks, path).toEqual(type.menu.map((item) => (item.href === path ? 'page' : item.href === type.section ? 'true' : null)));
        // The section row: none, or exactly one, in main, its tab marked.
        await expect(page.getByRole('navigation', { name: /^(Running|Writing)$/ }), path).toHaveCount(type.row ? 1 : 0);
        if (type.row) {
          const row = page.getByRole('main').getByRole('navigation', { name: type.row.label, exact: true });
          await expect(row, path).toHaveCount(1);
          const [href, mark] = type.row.mark(path)!;
          await expect(row.locator('[aria-current]'), path).toHaveCount(1);
          await expect(row.locator(`a[aria-current="${mark}"]`), path).toHaveAttribute('href', href);
        }
        const names = await navNames(page);
        expect(names.filter((name) => name === ''), `${path}: every nav is named`).toEqual([]);
        expect(names.length, `${path}: no two navs share a name (${names.join(', ')})`).toBe(new Set(names).size);
      }
    });

    test('CV and Running are each one tap away, through the menu (SC-001)', PHONE_ONLY, async ({ page }) => {
      for (const path of await type.paths(page)) {
        for (const label of ['CV', 'Running']) {
          const item = type.menu.find((i) => i.label === label);
          if (!item) continue; // CV only while it is listed: the banner check above holds its absence
          await open(page, path, type.status);
          await siteNav(page).getByRole('link', { name: label, exact: true }).click();
          await expect(page, `${label} from ${path}`).toHaveURL(new RegExp(`${item.href}$`));
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        }
      }
    });

    test('on a desktop the name sits on the left and the menu on the right of one line (US1.6)', async ({ page }) => {
      onProject('desktop', 'a desktop check');
      for (const path of await type.paths(page)) {
        await open(page, path, type.status);
        const h = await header(page);
        expect(Math.abs(h.name.left - h.left), `${path}: the name at the left`).toBeLessThanOrEqual(1);
        expect(Math.abs(h.menu.right - h.right), `${path}: the menu at the right`).toBeLessThanOrEqual(1);
        expect(oneLine(h), `${path}: one line`).toBe(true);
      }
    });

    test('no sideways scroll at 320, 360, 768, 1024, 1440 and 1920 px, light and dark (SC-004)', async ({ page }) => {
      onProject('mobile-360', 'the widths are set here, so one project covers them');
      test.setTimeout(180_000);
      const paths = await type.paths(page);
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        for (const path of paths) {
          await page.setViewportSize({ width: 320, height: 800 });
          await open(page, path, type.status);
          for (const width of [320, 360, 768, 1024, 1440, 1920]) {
            await page.setViewportSize({ width, height: 800 });
            const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            expect(over, `${path}, ${colorScheme}, ${width} px`).toBe(0);
          }
        }
      }
    });
  });
}

// tests/e2e/menu.spec.ts holds this for every Running area and the CV page, with the name's size.
const ONE_LINE_ELSEWHERE = new Set(['each Running area', 'the CV']);

test.describe('on a phone', () => {
  for (const type of PAGE_TYPES.filter((t) => !ONE_LINE_ELSEWHERE.has(t.name) && t.menu.length <= 2)) {
    for (const width of [320, 360]) {
      test(`${type.name}: at ${width} px the name and the menu share one line, nothing swiping (US1.5, SC-005)`, async ({ page }) => {
        onProject('mobile-360', 'phone widths');
        await page.setViewportSize({ width, height: 640 });
        for (const path of await type.paths(page)) {
          await open(page, path, type.status);
          const h = await header(page);
          expect(oneLine(h), path).toBe(true);
          expect(h.swipes, path).toBe(false);
          for (const link of h.links) expect(link.right, path).toBeLessThanOrEqual(width);
        }
      });
    }
  }

  // Three links: the Writing-live preview's real menu, and the Running and CV pages with Writing's link
  // added in the page (it isn't live yet). Where they go depends on the font: CI's DejaVu Sans is the
  // widest we test, and there the menu takes its own line at 320 px on every page type; in Windows'
  // Segoe UI the CV page's three links still fit beside the name at 320 px. So US3.4's own line is held
  // where its *Given* holds (the name and three links don't fit), and the next test holds the rule itself.
  const writing = PAGE_TYPES.find((t) => t.name === 'the Writing-live preview')!;
  const threeLinks = async (page: Page): Promise<string[]> => [...(await writing.paths(page)), '/running/', '/cv/'];

  test('with three links at 320 px every link is in view and none swipes; where they don\'t fit beside the name, the menu sits on its own line under it, at its start (US3.4, SC-005)', async ({ page }, testInfo) => {
    onProject('mobile-360', 'phone widths');
    await page.setViewportSize({ width: 320, height: 640 });
    const seen: string[] = [];
    for (const path of await threeLinks(page)) {
      await open(page, path);
      await addThirdLink(page);
      await page.evaluate(() => document.fonts.ready);
      const h = await header(page);
      const fits = h.name.width + h.gap + h.menu.width <= h.right - h.left;
      seen.push(`${path}: ${oneLine(h) ? 'beside the name' : 'own line'}`);
      if (!fits) {
        expect(h.menu.top, `${path}: under the name`).toBeGreaterThanOrEqual(h.name.bottom - 0.5);
        expect(Math.abs(h.menu.left - h.name.left), `${path}: at the start`).toBeLessThanOrEqual(1);
      }
      expect(h.swipes, path).toBe(false);
      for (const link of h.links) {
        expect(link.left, path).toBeGreaterThanOrEqual(0);
        expect(link.right, path).toBeLessThanOrEqual(320);
      }
      expect(h.sideways, path).toBe(0);
    }
    testInfo.annotations.push({ type: 'measured', description: seen.join('; ') });
  });

  test('with three links the menu shares the name\'s line exactly when the two fit, at every phone width (FR-005, R7)', async ({ page }, testInfo) => {
    onProject('mobile-360', 'phone widths');
    const seen: string[] = [];
    for (const path of await threeLinks(page)) {
      const lines: string[] = [];
      for (const width of [320, 360, 375, 390, 414, 430]) {
        await page.setViewportSize({ width, height: 640 });
        await open(page, path);
        await addThirdLink(page);
        await page.evaluate(() => document.fonts.ready);
        const h = await header(page);
        const need = h.name.width + h.gap + h.menu.width;
        const room = h.right - h.left;
        lines.push(`${width} ${oneLine(h) ? 'shares' : 'own line'}`);
        if (Math.abs(need - room) < 1) continue; // a subpixel tie: either is right
        expect(oneLine(h), `${path} at ${width} px: needs ${need.toFixed(1)} of ${room.toFixed(1)} px`).toBe(need <= room);
        expect(h.sideways, path).toBe(0);
      }
      seen.push(`${path}: ${lines.join(', ')}`);
    }
    testInfo.annotations.push({ type: 'measured', description: seen.join('; ') });
  });
});

// The mark's underline is one line below the descenders: broken around Running's "g", it left a tail that
// read as "Running," (owner's live review, 17 Dec 2026). A descender reaches about 0.24em in the fonts we
// test, so the line starts at least 0.25em below the baseline and never skips ink.
test('the menu\'s underline runs unbroken below the descenders (owner, 17 Dec 2026)', async ({ page }) => {
  for (const path of ['/running/', '/cv/']) {
    await open(page, path);
    const mark = await siteNav(page).locator('a[aria-current]').evaluate((a) => {
      const style = getComputedStyle(a);
      return { skipInk: style.textDecorationSkipInk, offset: parseFloat(style.textUnderlineOffset), size: parseFloat(style.fontSize) };
    });
    expect(mark.skipInk, path).toBe('none');
    expect(mark.offset / mark.size, path).toBeGreaterThanOrEqual(0.25);
  }
});

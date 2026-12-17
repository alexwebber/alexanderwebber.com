// The new home page in a real browser (spec 006 T029, T035, T038, T042, T043; US1 to US4; FR-001, FR-004
// to FR-015, FR-021, FR-023; SC-001, SC-004, SC-007, SC-008), over the test-only previews (SHELL_PREVIEW=1,
// tests/fixtures/home-preview/): a made-up CV, Running tree, Writing and home text per state, with "today"
// pinned to 10 Nov 2026 (store.ts). Expectations come from each state's fixtures, never the real data;
// the one page over the real data, `real` (T050), takes them from that data, at the end of this file.
// The switch at `/` both ways is in tests/e2e/cv-launch.spec.ts; the build's refusals in home-guards.spec.ts.
import { expect, test, type Page } from '@playwright/test';
import { visibleItems } from '../../src/home/lists.ts';
import { siteMenu } from '../../src/home/site-menu.ts';
import { today as londonToday } from '../../src/shared/format/dates.ts';
import { PREVIEW_STATES, PREVIEW_TODAY, REAL_STATE, STATE_SOURCES, previewHome, realHome, type PreviewState } from '../fixtures/home-preview/store.ts';
import { PHONE_ONLY } from '../helpers/projects.ts';

const path = (state: PreviewState) => `/home-preview/${state}/`;

async function open(page: Page, state: PreviewState): Promise<string> {
  const response = await page.goto(path(state));
  expect(response?.status(), state).toBe(200);
  return (await response!.text()) ?? '';
}

const hero = (page: Page) => page.locator('[data-home-hero]');
const door = (page: Page) => page.locator('[data-running-door]');
const writingDoor = (page: Page) => page.locator('[data-writing-door]');
// The site's menu, in the page's one banner (spec 007 FR-001).
const siteNav = (page: Page) => page.getByRole('banner').getByRole('navigation', { name: 'Site', exact: true });
const words = (s: string) => s.replace(/\s+/g, ' ').trim();

// --- The hero (T029; US1) ----------------------------------------------------------------------------

for (const state of PREVIEW_STATES) {
  test(`${state}: one h1, the name; the headline and pitch are the CV's, word for word (SC-004)`, PHONE_ONLY, async ({ page }) => {
    const { hero: h, text } = previewHome(state);
    await open(page, state);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(h.name);
    await expect(hero(page).locator('[data-home-headline]')).toHaveText(h.headline);
    await expect(hero(page).locator('[data-home-pitch] p')).toHaveText(h.pitch);
    await expect(hero(page).getByRole('link', { name: text.hero.cv_label, exact: true })).toHaveAttribute('href', '/cv/');
    const linkedin = hero(page).getByRole('link', { name: text.hero.linkedin_label, exact: true });
    if (h.linkedin) await expect(linkedin).toHaveAttribute('href', h.linkedin);
    else await expect(linkedin).toHaveCount(0);
    await expect(hero(page).locator('[data-home-photo]')).toHaveCount(text.photo ? 1 : 0);
    if (text.photo) await expect(hero(page).getByRole('img')).toHaveAttribute('alt', text.photo.alt);
  });
}

for (const state of ['typical', 'no-linkedin', 'long'] as const) {
  test(`${state}: the hero equals /cv-preview/${STATE_SOURCES[state].cv}/'s headline and pitch (SC-004)`, PHONE_ONLY, async ({ page }) => {
    await page.goto(`/cv-preview/${STATE_SOURCES[state].cv}/`);
    const headline = await page.locator('.cv-headline').innerText();
    const pitch = await page.locator('.cv-block-pitch p[data-cv-field^="paragraphs."]').allInnerTexts();
    await open(page, state);
    expect(await hero(page).locator('[data-home-headline]').innerText()).toBe(headline);
    expect(await hero(page).locator('[data-home-pitch] p').allInnerTexts()).toEqual(pitch);
  });
}

test.describe('the first screen (SC-001; research.md R11)', () => {
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [375, 667],
    [390, 844],
  ] as const) {
    for (const state of ['typical', 'no-photo'] as const) {
      test(`${state} at ${width} x ${height}: the name, headline, the header's CV and Read my CV are in view`, async ({ page }) => {
        test.skip(test.info().project.name !== 'mobile-360', 'phone sizes, on the phone project');
        await page.setViewportSize({ width, height });
        await open(page, state);
        const { text } = previewHome(state);
        for (const target of [
          page.locator('h1'),
          hero(page).locator('[data-home-headline]'),
          siteNav(page).getByRole('link', { name: 'CV', exact: true }),
          hero(page).getByRole('link', { name: text.hero.cv_label, exact: true }),
        ]) {
          const box = (await target.boundingBox())!;
          expect(box.y, `${await target.innerText()} starts in view`).toBeGreaterThanOrEqual(0);
          expect(box.y + box.height, `${await target.innerText()} ends in view`).toBeLessThanOrEqual(height);
          expect(box.x + box.width).toBeLessThanOrEqual(width);
        }
      });
    }
  }
});

// --- The header (FR-004, FR-005; owner decision 2; spec 007: the site's menu, built by siteMenu) ---------

for (const state of ['typical', 'writing-not-live', 'writing-live'] as const) {
  test(`${state}: the header keeps the site name, then the menu: CV, Running${STATE_SOURCES[state].writing ? ', Writing' : ''}`, PHONE_ONLY, async ({ page }) => {
    const { hero: h, writing } = previewHome(state);
    await open(page, state);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.locator('.site-header .site-name')).toHaveText('Alexander Webber');
    const expected = siteMenu({ cvListed: h.listed, writingLive: writing.live });
    expect(expected.map((item) => item.label)).toEqual(['CV', 'Running', ...(STATE_SOURCES[state].writing ? ['Writing'] : [])]);
    const links = siteNav(page).getByRole('link');
    await expect(links).toHaveText(expected.map((item) => item.label));
    for (const [i, { href }] of expected.entries()) await expect(links.nth(i)).toHaveAttribute('href', href);
    // The home page is no section's: nothing marked (spec 007 data-model.md *Current location*).
    await expect(siteNav(page).locator('[aria-current]')).toHaveCount(0);
  });
}

test('the menu stays on one line at 320 px (FR-004)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, 'typical');
  const tops = await siteNav(page).getByRole('link').evaluateAll((links) => links.map((l) => Math.round(l.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
});

// --- Running's door (T035; US2; FR-009 to FR-012; SC-008) -----------------------------------------------

interface DoorExpectation {
  race?: string;
  countdown?: string;
  result?: string;
  lead?: string;
  donate?: string;
  final?: boolean;
  latest?: string;
  updated?: string;
  stale?: boolean;
  meter?: string;
}

const SEASIDE_DONATE = 'https://www.justgiving.com/page/example-seaside-2027';
const LATEST = 'Latest run 9 Nov 2026 Distance 16.2 km Pace 5:12 /km';
const FULL: DoorExpectation = {
  race: 'Seaside Marathon',
  countdown: '145 days to go',
  lead: '£1,250 raised of £2,000',
  donate: SEASIDE_DONATE,
  latest: LATEST,
  updated: 'Last updated 10 Nov 2026',
  meter: '62',
};

const DOORS: Record<PreviewState, DoorExpectation> = {
  typical: FULL,
  'no-photo': FULL,
  'no-linkedin': FULL,
  long: FULL,
  'writing-live': FULL,
  'writing-not-live': FULL,
  'no-fundraising': { race: 'Seaside Marathon', countdown: '145 days to go', latest: LATEST, updated: 'Last updated 10 Nov 2026' },
  'no-runs': { race: 'Seaside Marathon', countdown: '145 days to go', lead: '£1,250 raised of £2,000', donate: SEASIDE_DONATE, updated: 'Last updated 10 Nov 2026', meter: '62' },
  'no-running': {},
  stale: { ...FULL, updated: 'Last updated 8 Nov 2026', stale: true },
  'stale-figures': { ...FULL, stale: true },
  'race-day': { ...FULL, race: 'Autumn Marathon', countdown: 'Race day', donate: 'https://www.justgiving.com/page/example-autumn-2026' },
  'after-race': { ...FULL, race: 'Riverside Marathon', countdown: 'Result coming soon', lead: 'Raised £1,800 for Example hospice', donate: 'https://www.justgiving.com/page/example-riverside-2026', meter: '90' },
  finished: { ...FULL, race: 'Riverside Marathon', countdown: undefined, result: undefined, lead: 'Raised £2,340 for Example hospice · Riverside Marathon: 3:18:42', donate: undefined, final: true, meter: '100' },
  exceeded: { ...FULL, lead: '£2,340 raised of £2,000', meter: '100' },
};

for (const state of PREVIEW_STATES) {
  test(`${state}: Running's door shows what its data has, and nothing for what it lacks`, PHONE_ONLY, async ({ page }) => {
    const e = DOORS[state];
    const { text } = previewHome(state);
    await open(page, state);
    const d = door(page);
    await expect(d.getByRole('heading', { level: 2 })).toHaveText(text.running.heading);
    await expect(d.getByRole('link', { name: text.running.link_label, exact: true })).toHaveAttribute('href', '/running/');
    const part = (selector: string, expected: string | undefined) =>
      expected === undefined ? expect(d.locator(selector)).toHaveCount(0) : expect(d.locator(selector)).toHaveText(expected, { useInnerText: true });
    await part('.door-race-name', e.race);
    await part('[data-door-countdown]', e.countdown);
    await part('[data-door-result]', e.result);
    await part('[data-fundraising-lead]', e.lead);
    if (e.latest === undefined) await expect(d.locator('[data-door-latest]')).toHaveCount(0);
    else expect(words(await d.locator('[data-door-latest]').innerText())).toBe(e.latest);
    await part('[data-door-updated]', e.updated);
    const donate = d.getByRole('link', { name: 'Donate on JustGiving', exact: true });
    if (e.donate === undefined) await expect(donate).toHaveCount(0);
    else await expect(donate).toHaveAttribute('href', e.donate);
    await expect(d.locator('[data-fundraising-final]')).toHaveCount(e.final ? 1 : 0);
    if (e.meter === undefined) await expect(d.getByRole('meter')).toHaveCount(0);
    else await expect(d.getByRole('meter')).toHaveAttribute('aria-valuenow', e.meter);
    await expect(d.locator('[data-door-stale]')).toHaveCount(e.stale ? 1 : 0);
    // Nothing in the door is an empty box (SC-008).
    for (const box of await d.locator(':scope > *').all()) expect(words(await box.innerText()).length, 'an empty part').toBeGreaterThan(0);
  });
}

// --- Writing (T038; US3; FR-013) ------------------------------------------------------------------------

for (const state of PREVIEW_STATES) {
  test(`${state}: Writing's door and link only while Writing is live`, PHONE_ONLY, async ({ page }) => {
    const { text, writing } = previewHome(state);
    await open(page, state);
    const links = page.locator('a[href^="/writing/"]');
    if (!STATE_SOURCES[state].writing) {
      await expect(links).toHaveCount(0);
      await expect(writingDoor(page)).toHaveCount(0);
      return;
    }
    await expect(writingDoor(page).getByRole('heading', { level: 2 })).toHaveText(text.writing.heading);
    await expect(writingDoor(page).locator('[data-writing-line]')).toHaveText(writing.line);
    await expect(writingDoor(page).getByRole('link', { name: text.writing.link_label, exact: true })).toHaveAttribute('href', '/writing/');
    await expect(siteNav(page).getByRole('link', { name: 'Writing', exact: true })).toHaveAttribute('href', '/writing/');
  });
}

test('the doors: Running alone takes the full width; with Writing, side by side from 48rem and stacked below', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await open(page, 'writing-not-live');
  const full = (await page.locator('[data-home-doors]').boundingBox())!.width;
  expect(Math.abs((await door(page).boundingBox())!.width - full)).toBeLessThan(1);
  await open(page, 'writing-live');
  const [running, writing] = [(await door(page).boundingBox())!, (await writingDoor(page).boundingBox())!];
  expect(Math.abs(running.y - writing.y)).toBeLessThan(1);
  expect(writing.x).toBeGreaterThan(running.x + running.width - 1);
  await page.setViewportSize({ width: 360, height: 800 });
  const [r, w] = [(await door(page).boundingBox())!, (await writingDoor(page).boundingBox())!];
  expect(w.y).toBeGreaterThanOrEqual(r.y + r.height);
});

// --- The lists (T042; US4; FR-014, FR-015) --------------------------------------------------------------

for (const state of PREVIEW_STATES) {
  test(`${state}: the lists show the items still current on the build day, linked only as given`, PHONE_ONLY, async ({ page }) => {
    const { text, writing } = previewHome(state);
    await open(page, state);
    for (const name of ['building', 'coming'] as const) {
      const list = page.locator(`[data-home-list="${name}"]`);
      const items = visibleItems(text[name], { today: PREVIEW_TODAY, writingLive: writing.live });
      if (items.length === 0) {
        await expect(list).toHaveCount(0);
        continue;
      }
      await expect(list.getByRole('heading', { level: 2 })).toHaveText(text[name].title);
      await expect(list.getByRole('listitem')).toHaveText(items.map((i) => i.text));
      for (const item of items) {
        const link = list.locator(`[data-home-item="${item.id}"] a`);
        if (item.link) await expect(link).toHaveAttribute('href', item.link);
        else await expect(link).toHaveCount(0);
      }
    }
  });
}

test("ended items are gone: the race's after race day, Writing's once Writing is live", PHONE_ONLY, async ({ page }) => {
  await open(page, 'after-race');
  await expect(page.locator('[data-home-item="race"]')).toHaveCount(0);
  await open(page, 'writing-not-live');
  await expect(page.locator('[data-home-item="race"]')).toHaveCount(1);
  await expect(page.locator('[data-home-item="writing"]')).toHaveCount(1);
  await open(page, 'writing-live');
  await expect(page.locator('[data-home-item="writing"]')).toHaveCount(0);
});

test('the lists sit side by side at 1024 px and stack at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await open(page, 'typical');
  const box = async (name: string) => (await page.locator(`[data-home-list="${name}"]`).boundingBox())!;
  let [building, coming] = [await box('building'), await box('coming')];
  expect(Math.abs(building.y - coming.y)).toBeLessThan(1);
  expect(coming.x).toBeGreaterThan(building.x + building.width - 1);
  await page.setViewportSize({ width: 360, height: 800 });
  [building, coming] = [await box('building'), await box('coming')];
  expect(coming.y).toBeGreaterThanOrEqual(building.y + building.height);
});

// --- The whole page (T043; FR-021 to FR-023; SC-007) ----------------------------------------------------

const WIDTHS = [320, 360, 375, 390, 768, 1024, 1440, 1920];

for (const state of PREVIEW_STATES) {
  test(`${state}: no sideways scroll from 320 to 1920 px, light and dark (FR-021)`, async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 320, height: 800 });
      await open(page, state);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `${colorScheme} at ${width} px`).toBe(0);
      }
    }
  });

  // The menu's inline script went with spec 007: the site menu has none (its FR-008).
  test(`${state}: no script, and no request leaves the site (SC-007, FR-023; spec 007 FR-008)`, PHONE_ONLY, async ({ page, baseURL }) => {
    const outside: string[] = [];
    page.on('request', (request) => {
      if (!request.url().startsWith(baseURL!) && !request.url().startsWith('data:')) outside.push(request.url());
    });
    const html = await open(page, state);
    await page.waitForLoadState('networkidle');
    expect(outside).toEqual([]);
    await expect(page.locator('script')).toHaveCount(0);
    expect(html).not.toMatch(/<script\b/);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const state of ['typical', 'finished', 'stale'] as const) {
    test(`${state}: the page is whole`, PHONE_ONLY, async ({ page }) => {
      const { hero: h, text } = previewHome(state);
      await open(page, state);
      await expect(page.locator('h1')).toHaveText(h.name);
      await expect(hero(page).getByRole('link', { name: text.hero.cv_label, exact: true })).toBeVisible();
      await expect(door(page).getByRole('link', { name: text.running.link_label, exact: true })).toBeVisible();
      await expect(door(page).locator('.door-race-name')).toBeVisible();
      if (state === 'stale') await expect(door(page).locator('[data-door-stale]')).toBeVisible();
    });
  }
});

// --- The real page (T050; research.md R2) ---------------------------------------------------------------
// /home-preview/real/ is the page over the repository's own data (store.ts realHome()), as `/` will render
// it once the CV is listed, for the owner's review before go-live. Its expectations come from that data,
// never a pinned list: Running's figures are bot-published, and the lists follow the build day.

test.describe('real: the page over the repository data', () => {
  const REAL = `/home-preview/${REAL_STATE}/`;

  test('every approved word shows as approved, with the real CV hero and the lists still current', PHONE_ONLY, async ({ page }) => {
    const { hero: h, text, writing } = realHome();
    const today = londonToday(new Date());
    const response = await page.goto(REAL);
    expect(response?.status()).toBe(200);
    const html = await response!.text();
    await expect(page).toHaveTitle(text.title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', text.description);
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', text.share_alt);
    await expect(page.locator('h1')).toHaveText(h.name);
    await expect(hero(page).locator('[data-home-headline]')).toHaveText(h.headline);
    await expect(hero(page).locator('[data-home-pitch] p')).toHaveText(h.pitch);
    await expect(hero(page).getByRole('link', { name: text.hero.cv_label, exact: true })).toHaveAttribute('href', '/cv/');
    const linkedin = hero(page).getByRole('link', { name: text.hero.linkedin_label, exact: true });
    if (h.linkedin) await expect(linkedin).toHaveAttribute('href', h.linkedin);
    else await expect(linkedin).toHaveCount(0);
    await expect(siteNav(page).getByRole('link', { name: 'CV', exact: true })).toHaveAttribute('href', '/cv/');
    await expect(door(page).getByRole('heading', { level: 2 })).toHaveText(text.running.heading);
    await expect(door(page).getByRole('link', { name: text.running.link_label, exact: true })).toHaveAttribute('href', '/running/');
    await expect(writingDoor(page)).toHaveCount(writing.live ? 1 : 0);
    const shown: string[] = [text.title, text.description, text.share_alt, text.hero.cv_label, text.running.heading, text.running.link_label];
    for (const name of ['building', 'coming'] as const) {
      const list = page.locator(`[data-home-list="${name}"]`);
      const items = visibleItems(text[name], { today, writingLive: writing.live });
      if (items.length === 0) {
        await expect(list).toHaveCount(0);
        continue;
      }
      await expect(list.getByRole('heading', { level: 2 })).toHaveText(text[name].title);
      await expect(list.getByRole('listitem')).toHaveText(items.map((i) => i.text));
      for (const item of items) {
        const link = list.locator(`[data-home-item="${item.id}"] a`);
        if (item.link) await expect(link).toHaveAttribute('href', item.link);
        else await expect(link).toHaveCount(0);
      }
      shown.push(text[name].title, ...items.map((i) => i.text));
    }
    // Character for character in the served HTML too, curly apostrophes included (no escaping, no lost space).
    for (const words of shown) expect(html.includes(words), words).toBe(true);
  });

  test('no sideways scroll from 320 to 1920 px, light and dark, and no request leaves the site (FR-021, FR-023)', async ({ page, baseURL }) => {
    const outside: string[] = [];
    page.on('request', (request) => {
      if (!request.url().startsWith(baseURL!) && !request.url().startsWith('data:')) outside.push(request.url());
    });
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 320, height: 800 });
      expect((await page.goto(REAL))?.status()).toBe(200);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `${colorScheme} at ${width} px`).toBe(0);
      }
    }
    await page.waitForLoadState('networkidle');
    expect(outside).toEqual([]);
  });
});

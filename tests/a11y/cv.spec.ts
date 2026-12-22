// The CV page's accessibility (spec 004 T063; WCAG 2.2 AA; contracts/timeline-ui.md), over the
// made-up previews typical and stress (and minimal, but for the landscape scenes): zero axe violations at every level of the drill, in light and
// dark, and in forced colours on the phone project (boxes drawn by background keep a border); the
// heading outline; the trail's navigation named; and a Tab sweep of each level from the timeline's
// heading reaching every link and control of the level and the trail, each focused element fully in
// view and clear of the sticky trail. Without scripts, axe over the whole page in reading order. The
// drill's checks run below 1024 px (the desktop project at 1023); the landscape form's (T080) at 1280:
// axe in light and dark with a card open, a thread followed and a role zoomed; forced colours keeping
// lanes, value and threads apart; every mark of the picture named.
import { expect, test, type Page } from '@playwright/test';
import { loadCv, type CvView } from '../../src/sections/cv/data/cv.ts';
import { previewStore } from '../fixtures/cv-preview/store.ts';
import { axe, outline, schemeTag } from '../helpers/a11y.ts';
import { PHONE_ONLY } from '../helpers/projects.ts';

const STATES = ['typical', 'stress'] as const;
/** The drill and the no-script layout also over minimal (one theme, one change; T102): it has no thread or role for the landscape scenes. */
const DRILL_STATES = [...STATES, 'minimal'] as const;

/** The drill shows below 1024 px: the desktop project checks it at 1023 (the landscape form is below). */
async function drillWidth(page: Page): Promise<void> {
  if (test.info().project.name === 'desktop') await page.setViewportSize({ width: 1023, height: 720 });
}

/** Every level of the drill, by its address: the overview, lists, and cards of each kind. */
function levels(cv: CvView): string[] {
  const t = cv.timeline;
  const theme = t.themes.find((th) => th.changes.some((c) => c.thread && c.story)) ?? t.themes[0]!;
  const change = theme.changes.find((c) => c.thread && c.story) ?? theme.changes[0]!;
  const thread = t.threads[0];
  return [
    '#cv',
    `#theme-${theme.theme.id}`,
    `#change-${change.id}`,
    ...(thread ? ['#threads', `#thread-${thread.thread.id}`, `#change-${thread.changes[0]!.id}-in-${thread.thread.id}`] : []),
    ...(t.roles.length > 0 ? ['#roles', `#role-${t.roles[0]!.id}`] : []),
    ...(t.next.length > 0 ? ['#next', `#next-${t.next[0]!.id}`] : []),
  ];
}

async function open(page: Page, state: string, hash: string) {
  await drillWidth(page);
  const response = await page.goto(`/cv-preview/${state}/${hash}`);
  expect(response?.status(), state).toBe(200);
  await expect(page.locator('html')).toHaveClass(/cv-ready/);
}

for (const state of DRILL_STATES) {
  const cv = loadCv(previewStore(state))!;
  for (const hash of levels(cv)) {
    // Light mode sweeps every state and drill level on both viewports. Dark and forced colours sweep
    // every level on stress (the largest DOM) plus the overview (#cv) of typical and minimal, since
    // all states share the same templates and CSS (decisions/2026-12-22-maint-lighthouse-playwright.md).
    const fullThemeSweep = state === 'stress' || hash === '#cv';
    const schemes: readonly ('light' | 'dark')[] = fullThemeSweep ? ['light', 'dark'] : ['light'];
    for (const colorScheme of schemes) {
      test(`${state} ${hash}: passes axe in ${colorScheme} mode`, schemeTag(colorScheme), async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await open(page, state, hash);
        expect(await axe(page)).toEqual([]);
      });
    }

    if (fullThemeSweep) {
      test(`${state} ${hash}: passes axe in forced colours, boxes keeping their borders`, PHONE_ONLY, async ({ page }) => {
        await page.emulateMedia({ forcedColors: 'active' });
        await open(page, state, hash);
        expect(await axe(page)).toEqual([]);
        for (const box of await page.locator('#cv .cv-level.is-current :is(.cv-tile, .cv-row, .cv-step, .cv-follow a, .cv-value-panel, .cv-thread-panel)').all()) {
          await expect(box).not.toHaveCSS('border-top-style', 'none');
        }
      });
    }

    test(`${state} ${hash}: headings in order, the trail named, and Tab reaches every link and control in view`, async ({ page }) => {
      await open(page, state, hash);
      await outline(page);
      const crumbs = page.getByRole('navigation', { name: 'Where you are in the timeline', exact: true });
      if (hash === '#cv') await expect(crumbs).toBeHidden();
      else await expect(crumbs).toBeVisible();

      // Tag every visible link and button of the trail and the level, then Tab from the timeline's heading.
      const total = await page.evaluate(() => {
        const els = [...document.querySelectorAll('#cv [data-crumbs] :is(a[href], button), #cv .cv-level.is-current :is(a[href], button)')].filter((el) => el.getClientRects().length > 0);
        els.forEach((el, i) => el.setAttribute('data-sweep', String(i)));
        return els.length;
      });
      expect(total).toBeGreaterThan(0);
      await page.locator('#cv-heading').focus();
      const seen = new Set<string>();
      for (let presses = 0; presses < total + 5 && seen.size < total; presses++) {
        await page.keyboard.press('Tab');
        const focused = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          const crumbs = document.querySelector<HTMLElement>('#cv [data-crumbs]');
          const r = el?.getBoundingClientRect();
          const under = crumbs && !crumbs.hidden && !crumbs.contains(el) ? crumbs.getBoundingClientRect().bottom : 0;
          return el && r ? { sweep: el.getAttribute('data-sweep'), top: r.top, bottom: r.bottom, left: r.left, right: r.right, under, height: innerHeight, width: innerWidth, name: el.textContent?.trim().slice(0, 40) } : undefined;
        });
        if (!focused?.sweep) continue;
        seen.add(focused.sweep);
        expect(focused.top, `${focused.name} is clear of the trail`).toBeGreaterThanOrEqual(focused.under - 1);
        expect(focused.bottom, focused.name).toBeLessThanOrEqual(focused.height + 1);
        expect(focused.left, focused.name).toBeGreaterThanOrEqual(-1);
        expect(focused.right, focused.name).toBeLessThanOrEqual(focused.width + 1);
      }
      expect(seen.size, 'every link and control of the trail and the level was reached by Tab').toBe(total);
    });
  }

  // axe can't run in a page with JavaScript off (it waits on the page's own timers, and the run hangs),
  // so the no-script layout is checked by loading the page without its scripts' effects: the drill's
  // classes come off <html>, and every level shows in reading order, as it does without scripts
  // (tests/e2e/cv-noscript.spec.ts checks that page itself, with scripts off).
  const noscriptSchemes: readonly ('light' | 'dark')[] = state === 'stress' ? ['light', 'dark'] : ['light'];
  for (const colorScheme of noscriptSchemes) {
    test(`${state}: the no-script layout (every level in order) passes axe in ${colorScheme} mode, headings in order`, schemeTag(colorScheme), async ({ page }) => {
      // Every level shows at once: a long page for axe.
      test.setTimeout(120_000);
      await page.emulateMedia({ colorScheme });
      await open(page, state, '');
      await page.evaluate(() => document.documentElement.classList.remove('cv-js', 'cv-ready'));
      await expect(page.locator('#cv .cv-level').last()).toBeVisible();
      expect(await axe(page)).toEqual([]);
      await outline(page);
    });
  }
}

// --- The landscape form (T080) -------------------------------------------------------------------------

type Scene = 'card open' | 'thread followed' | 'role zoomed';

/** The landscape form at 1280 px in one of the states a reader brings about. */
async function landscape(page: Page, state: string, cv: CvView, scene: Scene): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  const t = cv.timeline;
  const thread = t.threads[0];
  const hash = scene === 'card open' ? `#change-${t.changes[0]!.id}` : scene === 'thread followed' ? `#change-${thread!.changes[0]!.id}-in-${thread!.thread.id}` : `#role-${t.roles[0]!.id}`;
  const response = await page.goto(`/cv-preview/${state}/${hash}`);
  expect(response?.status(), state).toBe(200);
  await expect(page.locator('html')).toHaveClass(/cv-ready/);
  await expect(page.locator('#cv [data-swimlanes]')).toBeVisible();
  if (scene === 'thread followed') await expect(page.locator('#cv [data-swimlanes]')).toHaveClass(/is-following/);
  if (scene === 'role zoomed') {
    await page.locator('#cv .cv-level.is-current [data-zoom-to]').click();
    await expect(page.locator(`#cv .cv-sw-layer.is-shown`)).toHaveAttribute('data-zoom', t.roles[0]!.id);
  }
}

/** A colour the browser resolves a system colour keyword to, read from a probe element. */
const systemColour = (page: Page, keyword: string) =>
  page.evaluate((k) => {
    const probe = document.createElement('div');
    probe.style.color = k;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, keyword);

for (const state of STATES) {
  const cv = loadCv(previewStore(state))!;
  const landscapeFullTheme = state === 'stress';
  for (const scene of ['card open', 'thread followed', 'role zoomed'] as const) {
    const schemes: readonly ('light' | 'dark')[] = landscapeFullTheme ? ['light', 'dark'] : ['light'];
    for (const colorScheme of schemes) {
      test(`${state} landscape, ${scene}: passes axe in ${colorScheme} mode`, schemeTag(colorScheme), async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await landscape(page, state, cv, scene);
        expect(await axe(page)).toEqual([]);
        await outline(page);
      });
    }

    if (landscapeFullTheme) {
      test(`${state} landscape, ${scene}: in forced colours, lanes, value and the thread stay told apart`, PHONE_ONLY, async ({ page }) => {
        await page.emulateMedia({ forcedColors: 'active' });
        await landscape(page, state, cv, scene);
        expect(await axe(page)).toEqual([]);
        const picture = page.locator('#cv [data-swimlanes]');
        const text = await systemColour(page, 'CanvasText');
        // Lanes by their names, in order.
        await expect(picture.locator('.cv-sw-lane .cv-sw-name')).toHaveText([...(cv.timeline.roles.length > 0 ? ['Roles'] : []), ...cv.timeline.themes.map((th) => th.theme.name)]);
        // Bars, dots and the value star in CanvasText; the open card's mark in Highlight.
        for (const shape of await picture.locator('.cv-sw-layer.is-shown a:not(.is-current) :is(.cv-sw-bar, .cv-sw-dot, .cv-sw-star)').all()) await expect(shape).toHaveCSS('fill', text);
        // Value by the star's shape, wherever the layer shown has a value change (a zoom may have none).
        for (const value of await picture.locator('.cv-sw-layer.is-shown a.is-value').all()) await expect(value.locator('.cv-sw-star')).toBeVisible();
        if (scene === 'card open') {
          const current = picture.locator('.cv-sw-layer.is-shown a.is-current :is(.cv-sw-bar, .cv-sw-dot)').first();
          await expect(current).toHaveCSS('fill', await systemColour(page, 'Highlight'));
        } else if (scene === 'role zoomed') {
          // Zooming closed the card (owner, 9 Dec 2026, T117): the zoom is told by its bar's words.
          await expect(page.locator('#cv [data-zoom-bar]')).toBeVisible();
          await expect(page.locator('#cv [data-zoom-out]')).toHaveText('Whole career');
        } else {
          // The thread by the bar's words, not by colour.
          const thread = cv.timeline.threads[0]!;
          await expect(page.locator('#cv [data-thread-bar]')).toBeVisible();
          await expect(page.locator('#cv [data-thread-name]')).toHaveText(`Thread: ${thread.thread.name}`);
        }
      });
    }
  }

  test(`${state} landscape: every mark of the picture is named by its label, dates and lane`, async ({ page }) => {
    await landscape(page, state, cv, 'card open');
    const t = cv.timeline;
    const picture = page.locator('#cv [data-swimlanes]');
    await expect(picture).toHaveAccessibleName(/^Timeline (from \d{4}|up) to /);
    for (const c of t.changes) await expect(picture.locator(`.is-shown a[href="#change-${c.id}"]`)).toHaveAccessibleName(`${c.item.label}, ${c.when.text}, ${c.theme.name}${c.story ? ' (the story is below)' : ''}`);
    for (const r of t.roles) await expect(picture.locator(`.is-shown a[href="#role-${r.id}"]`)).toHaveAccessibleName(`${r.item.label}, ${r.when.text}, Role`);
    for (const n of t.next) await expect(picture.locator(`.cv-sw-next a[href="#next-${n.id}"]`)).toHaveAccessibleName(`${n.item.title}, Where next`);
  });
}

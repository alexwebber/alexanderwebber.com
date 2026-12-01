// The CV's motion (spec 004 T087; US3, FR-015 to FR-017, SC-002; quickstart.md §5; contracts/timeline-ui.md
// *Motion*), over the made-up preview `typical`, on both forms: the phone's drill (mobile-360) and the
// landscape picture (desktop, 1280 px).
// - The draw-in's animations all end within 3 s of the timeline coming into view, read from the
//   animations' own start and end times (the settle times are printed for the PR).
// - A press (mouse on the desktop, a tap on the phone) or a key press mid-way leaves nothing running.
// - It plays once per page view: scrolled out of view and back, nothing plays again.
// - A level change slides (phone) or a card rises (landscape), when motion is allowed.
// - With reduced motion nothing animates, no transition lasts longer than base.css's 0.01 ms, and the
//   drill (and on the desktop the zoom) still works.
// - With scripts off the finished picture shows, with nothing clipped.
// The draw-in starts when the shown form is well in view, so each test scrolls it to the top of the
// screen at once (the page scrolls smoothly otherwise).
import { expect, test, type Page } from '@playwright/test';

const SETTLE_MS = 3000;

async function open(page: Page) {
  const response = await page.goto('/cv-preview/typical/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveClass(/cv-ready/);
}

const timeline = (page: Page) => page.locator('#cv');
const isLandscape = (page: Page) => page.evaluate(() => innerWidth >= 1024);

/**
 * Scrolls the shown form (the picture's wrapper, or the phone's tiles) to the top; returns the time of
 * the next frame, when the browser first draws it in view (the phone emulation's frames can come a
 * quarter of a second apart, which a reader's phone doesn't).
 */
function scrollToIt(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((done) => {
        const shown = document.querySelector(innerWidth >= 1024 ? '#cv [data-landscape]' : '#cv .cv-overview .cv-tiles')!;
        shown.scrollIntoView({ block: 'start', behavior: 'instant' });
        requestAnimationFrame(() => done(performance.now()));
      }),
  );
}

/**
 * The timeline's animations now: how many run, their names, and when the last one ends (ms). A
 * transition base.css has cut to 0.01 ms for reduced motion (a button's colour) doesn't count; a CSS
 * animation always does.
 */
function animations(page: Page) {
  return page.evaluate(async () => {
    const list = document.getElementById('cv')!.getAnimations({ subtree: true });
    await Promise.allSettled(list.map((a) => a.ready));
    const live = list.filter(
      (a) => a.playState === 'running' && a.startTime !== null && (a instanceof CSSAnimation || Number(a.effect!.getComputedTiming().duration) > 0.01),
    );
    const ends = live.map((a) => Number(a.startTime) + Number(a.effect!.getComputedTiming().endTime));
    return {
      running: live.length,
      names: [...new Set(live.map((a) => (a as CSSAnimation).animationName))].sort(),
      firstStart: live.length > 0 ? Math.min(...live.map((a) => Number(a.startTime))) : null,
      lastEnd: ends.length > 0 ? Math.max(...ends) : null,
    };
  });
}

/** The draw-in's own animations running now (a level's slide or a layer's fade aside). */
async function drawing(page: Page) {
  const { names, running } = await animations(page);
  return running > 0 && names.some((n) => n === 'cv-sweep');
}

test.describe('motion allowed', () => {
  test('the timeline draws itself within 3 s of coming into view, then nothing runs', async ({ page }, testInfo) => {
    await open(page);
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/);
    const seen = await scrollToIt(page);
    await expect(timeline(page)).toHaveClass(/cv-drawing/);
    const a = await animations(page);
    expect(a.names).toContain('cv-sweep');
    expect(a.running).toBeGreaterThan(0);
    const settle = a.lastEnd! - seen;
    const run = a.lastEnd! - a.firstStart!;
    const form = (await isLandscape(page)) ? 'landscape' : 'phone';
    console.log(`draw-in, ${form}: settles ${Math.round(settle)} ms after coming into view (the animations run ${Math.round(run)} ms)`);
    testInfo.annotations.push({ type: 'settle', description: `${form}: ${Math.round(settle)} ms (runs ${Math.round(run)} ms)` });
    expect(settle).toBeLessThanOrEqual(SETTLE_MS);
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/, { timeout: SETTLE_MS + 1000 });
    expect((await animations(page)).running).toBe(0);
  });

  test('a press mid-way shows the finished picture at once', async ({ page }) => {
    await open(page);
    await scrollToIt(page);
    await expect(timeline(page)).toHaveClass(/cv-drawing/);
    await page.waitForTimeout(300);
    expect(await drawing(page)).toBe(true);
    // On the timeline's heading, which is no control, so nothing else happens.
    const box = (await page.locator('#cv-heading').boundingBox())!;
    if (await isLandscape(page)) {
      await page.mouse.move(box.x + 10, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.up();
    } else {
      await page.touchscreen.tap(box.x + 10, box.y + box.height / 2);
    }
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/);
    expect((await animations(page)).running).toBe(0);
  });

  test('a key press mid-way shows the finished picture at once', async ({ page }) => {
    await open(page);
    await scrollToIt(page);
    await expect(timeline(page)).toHaveClass(/cv-drawing/);
    await page.waitForTimeout(300);
    await page.keyboard.press('Shift');
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/);
    expect((await animations(page)).running).toBe(0);
  });

  test('scrolled out of view mid-way, it stops; it plays once per page view', async ({ page }) => {
    await open(page);
    await scrollToIt(page);
    await expect(timeline(page)).toHaveClass(/cv-drawing/);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/);
    expect((await animations(page)).running).toBe(0);
    await scrollToIt(page);
    await page.waitForTimeout(500);
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/);
    expect((await animations(page)).running).toBe(0);
  });

  test('a level change moves: a slide on the phone, a card rising on the landscape form', async ({ page }) => {
    await open(page);
    await scrollToIt(page);
    await page.keyboard.press('Shift');
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/);
    const landscape = await isLandscape(page);
    if (landscape) await page.locator('#cv .cv-sw-layer.is-shown a.cv-sw-mark.is-role .cv-sw-hit').first().click();
    else await page.locator('#cv .cv-overview a.cv-tile').first().click();
    const a = await animations(page);
    expect(a.names).toContain(landscape ? 'cv-rise' : 'cv-from-right');
    expect(a.lastEnd! - a.firstStart!).toBeLessThan(500);
    // The slide's marker (and the levels' sideways clip) goes once it's over.
    await expect(timeline(page)).not.toHaveAttribute('data-cv-dir', /./, { timeout: 1000 });
    if (!landscape) {
      await page.keyboard.press('Escape');
      expect((await animations(page)).names).toContain('cv-from-left');
    }
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('nothing animates, no transition lasts, and the drill and zoom still work', async ({ page }) => {
    await open(page);
    await scrollToIt(page);
    await page.waitForTimeout(500);
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/);
    expect((await animations(page)).running).toBe(0);

    const landscape = await isLandscape(page);
    if (landscape) {
      await page.locator('#cv .cv-sw-layer.is-shown a.cv-sw-mark.is-role .cv-sw-hit').first().click();
      await expect(page.locator('#cv .cv-level.is-current')).toHaveClass(/cv-card/);
      await page.locator('#cv .cv-level.is-current [data-zoom-to]').click();
      await expect(page.locator('#cv [data-zoom-bar]')).toBeVisible();
      await expect(page.locator('#cv .cv-sw-layer.is-shown')).not.toHaveAttribute('data-zoom', '');
    } else {
      await page.locator('#cv .cv-overview a.cv-tile').first().click();
      await expect(page.locator('#cv .cv-level.is-current')).not.toHaveClass(/cv-overview/);
    }
    expect((await animations(page)).running).toBe(0);
    await expect(timeline(page)).not.toHaveAttribute('data-cv-dir');
    await expect(timeline(page)).not.toHaveAttribute('data-cv-zoomed');

    // base.css makes every transition 0.01 ms (1e-05 s) with reduced motion: none is longer.
    const longest = await page.evaluate(() => {
      let most = 0;
      for (const el of [document.getElementById('cv')!, ...document.querySelectorAll('#cv *')]) {
        for (const d of getComputedStyle(el).transitionDuration.split(',')) most = Math.max(most, parseFloat(d));
      }
      return most;
    });
    expect(longest).toBeLessThanOrEqual(0.00001);
  });
});

test.describe('with scripts off', () => {
  test.use({ javaScriptEnabled: false });

  test('the finished picture shows, nothing clipped', async ({ page }) => {
    const response = await page.goto('/cv-preview/typical/');
    expect(response?.status()).toBe(200);
    const landscape = (page.viewportSize()?.width ?? 0) >= 1024;
    const shown = landscape ? page.locator('#cv [data-swimlanes]') : page.locator('#cv .cv-overview .cv-strip').first();
    await shown.scrollIntoViewIfNeeded();
    await expect(shown).toBeVisible();
    await expect(timeline(page)).not.toHaveClass(/cv-drawing/);
    await expect(shown).toHaveCSS('clip-path', 'none');
    if (landscape) await expect(page.locator('#cv .cv-sw-layer.is-shown .cv-sw-label').first()).toHaveCSS('opacity', '1');
  });
});

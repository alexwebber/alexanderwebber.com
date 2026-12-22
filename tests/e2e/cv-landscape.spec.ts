// The CV's landscape form (spec 004 T078; US2, FR-011 to FR-013, SC-003; quickstart.md §4;
// contracts/timeline-ui.md *The landscape form*), over the made-up previews typical and stress in the
// desktop project at 1024, 1440 and 1920 px:
// - every change, role and next item is in the picture, and on the whole career every one is named;
// - in a zoom, a label without room appears on hover and on focus;
// - the keyboard path: Tab enters at the first item, left and right move in time, up and down between
//   lanes, Enter opens the card in a dialog over the picture with focus on its heading and the page
//   where it was, Escape closes it with focus back on the mark, and the next Tab leaves the picture;
// - the dialog's close button and the browser's back button close it too; previous and next swap the
//   card in place (owner, 9 Dec 2026, T117);
// - "Follow this thread" closes the card and lights the thread's marks, dimming the rest; "Done" ends
//   it; a thread's address opens the card inside it, stepping through the thread;
// - a role zooms to its years (its mark spans the axis), closing its card, and "Whole career" and
//   Escape zoom out;
// - Escape steps out one thing at a time: the card, then the thread, then the zoom;
// - at 1023 px the phone form shows and the picture is hidden.
// Expectations come from the preview's data (loadCv). Marks are clicked and hovered on their row's
// clear rectangle (.cv-sw-hit): an SVG link's own box can have its centre between a mark and its label.
import { expect, test, type Page } from '@playwright/test';
import { loadCv, type CvView } from '../../src/sections/cv/data/cv.ts';
import { previewStore } from '../fixtures/cv-preview/store.ts';
import { DESKTOP_ONLY } from '../helpers/projects.ts';

const WIDTHS = [1024, 1440, 1920] as const;
const STATES = ['typical', 'stress'] as const;

async function open(page: Page, state: string, hash = '') {
  await page.goto('about:blank');
  const response = await page.goto(`/cv-preview/${state}/${hash}`);
  expect(response?.status(), state).toBe(200);
  await expect(page.locator('html')).toHaveClass(/cv-ready/);
}

const picture = (page: Page) => page.locator('#cv [data-swimlanes]');
/** An item's mark where the reader can reach it: the shown layer, or the next column. */
const mark = (page: Page, href: string) => picture(page).locator(`.cv-sw-layer.is-shown a[href="${href}"], .cv-sw-next a[href="${href}"]`);
const hit = (page: Page, href: string) => mark(page, href).locator('.cv-sw-hit, path.cv-sw-arrow').first();
const level = (page: Page) => page.locator('#cv .cv-level.is-current');
const dialog = (page: Page) => page.locator('#cv [data-card-dialog]');
const focusedHref = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('href') ?? document.activeElement?.id ?? null);

/** A role, and a change in a thread inside the role's years. */
function roleWithThread(cv: CvView) {
  for (const role of cv.timeline.roles) {
    for (const thread of cv.timeline.threads) {
      const change = thread.changes.find((c) => c.when.x0 < role.when.x1 && c.when.x1 > role.when.x0 && c.when.x0 >= role.when.x0);
      if (change) return { role, thread, change };
    }
  }
  throw new Error('no role holds a thread change');
}

for (const state of STATES) {
  const cv = loadCv(previewStore(state))!;
  const t = cv.timeline;

  for (const width of WIDTHS) {
    test.describe(`${state} at ${width} px`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
      });

      test('every change, role and next item is in the picture, and the phone overview is hidden', DESKTOP_ONLY, async ({ page }) => {
        await open(page, state);
        await expect(picture(page)).toBeVisible();
        await expect(page.locator('#cv .cv-overview')).toBeHidden();
        const shown = picture(page).locator('.cv-sw-layer.is-shown a.cv-sw-mark');
        expect((await shown.evaluateAll((els) => els.map((a) => a.getAttribute('href')))).sort()).toEqual([...t.changes.map((c) => `#change-${c.id}`), ...t.roles.map((r) => `#role-${r.id}`)].sort());
        for (const n of t.next) await expect(mark(page, `#next-${n.id}`)).toBeVisible();
        for (const a of await shown.all()) await expect(a).toBeVisible();
        // Every mark is named beside it or under it (owner, 9 Dec 2026, T117).
        await expect(picture(page).locator('.cv-sw-layer.is-shown a[data-label-room="false"]')).toHaveCount(0);
        await expect(picture(page).locator('.cv-sw-layer.is-shown .cv-sw-label')).toHaveCount(t.changes.length + t.roles.length);
      });

      test('in a zoom, a label without room shows on hover and on focus, and not otherwise', DESKTOP_ONLY, async ({ page }) => {
        await open(page, state);
        // The first role whose zoom has a mark without room for its label.
        const zoomTo = await picture(page).evaluate((svg) => svg.querySelector('.cv-sw-layer:not([data-zoom=""]) a[data-label-room="false"]')?.closest('.cv-sw-layer')?.getAttribute('data-zoom'));
        expect(zoomTo, 'a zoom with a label without room').toBeTruthy();
        await open(page, state, `#role-${zoomTo}`);
        await level(page).getByRole('button', { name: 'Zoom to these years', exact: true }).click();
        await expect(dialog(page)).not.toHaveAttribute('open');
        const target = picture(page).locator('.cv-sw-layer.is-shown a[data-label-room="false"]').first();
        const href = (await target.getAttribute('href'))!;
        const item = [...t.changes, ...t.roles].find((i) => `#${i.kind}-${i.id}` === href)!;
        const tip = target.locator('.cv-sw-tip');
        await expect(tip).toBeHidden();
        await target.locator('.cv-sw-hit').hover();
        await expect(tip).toBeVisible();
        await expect(tip).toHaveText(item.item.label);
        await page.mouse.move(0, 0);
        await expect(tip).toBeHidden();
        await target.focus();
        await expect(tip).toBeVisible();
      });

      test('the keyboard path: Tab in at the first item, arrows in time and between lanes, Enter opens, Escape returns to the mark', DESKTOP_ONLY, async ({ page }) => {
        await open(page, state);
        await page.locator('#cv-heading').focus();
        await page.keyboard.press('Tab');
        const roles = t.roles.map((r) => `#role-${r.id}`);
        expect(await focusedHref(page)).toBe(roles[0]);
        await page.keyboard.press('ArrowRight');
        expect(await focusedHref(page)).toBe(roles[1]);
        await page.keyboard.press('ArrowLeft');
        expect(await focusedHref(page)).toBe(roles[0]);
        // Down to the first theme's lane, then along it in time.
        await page.keyboard.press('ArrowDown');
        const laneOf = () => page.evaluate(() => [...document.querySelectorAll('#cv .cv-sw-layer.is-shown .cv-sw-marks')].findIndex((g) => g.contains(document.activeElement)));
        expect(await laneOf()).toBe(1);
        const first = t.themes[0]!.changes.map((c) => `#change-${c.id}`);
        expect(first).toContain(await focusedHref(page));
        await page.keyboard.press('Home');
        const fromOf = () => page.evaluate(() => Number(document.activeElement?.getAttribute('data-from')));
        const start = await fromOf();
        await page.keyboard.press('ArrowRight');
        expect(await fromOf()).toBeGreaterThanOrEqual(start);
        expect(await laneOf()).toBe(1);
        await page.keyboard.press('ArrowUp');
        expect(await laneOf()).toBe(0);
        await page.keyboard.press('ArrowDown');
        const href = (await focusedHref(page))!;

        // Enter opens the card in a dialog over the picture, focus on its heading, the page where it was.
        const scrolled = await page.evaluate(() => scrollY);
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(new RegExp(`${href}$`));
        await expect(dialog(page)).toHaveAttribute('open');
        await expect(dialog(page).locator(href)).toBeFocused();
        await expect(page.locator(href)).toBeInViewport();
        expect(await page.evaluate(() => scrollY)).toBe(scrolled);
        await expect(dialog(page)).toHaveAttribute('aria-labelledby', href.slice(1));
        await expect(mark(page, href)).toHaveClass(/is-current/);
        await expect(page.getByRole('navigation', { name: 'Where you are in the timeline', exact: true }).locator('li')).toHaveText(['Themes', (await page.locator(href).textContent())!.trim()]);

        // Escape closes it, focus back on its mark. Escape goes back through history: the handler
        // focuses the mark, the browser then moves focus to the address's element, and a timer puts it
        // back. Let that settle before the next key, as a reader's next key would (a Tab in the middle
        // went from the address's element back into the picture, once in CI on 1 Dec; the Tab before
        // the timer is the next test's).
        await page.keyboard.press('Escape');
        await expect(level(page)).toHaveClass(/cv-overview/);
        await expect(dialog(page)).not.toHaveAttribute('open');
        await expect.poll(() => focusedHref(page)).toBe(href);
        await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
        expect(await focusedHref(page)).toBe(href);
        expect(await page.evaluate(() => scrollY)).toBe(scrolled);
        await expect(mark(page, href)).not.toHaveClass(/is-current/);
        // The picture is one Tab stop: the next Tab leaves it.
        await page.keyboard.press('Tab');
        expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[data-swimlanes]')))).toBe(false);
      });

      test("a Tab pressed before the back button's refocus runs keeps its place", DESKTOP_ONLY, async ({ page }) => {
        // The page's timers wait on the test's paused clock, so the Tab always comes before the
        // history handler's refocus: the race #168's first CI run hit once. The refocus undoes only
        // the browser's own move to the address's element, never a key the reader pressed in between.
        // (install() alone lets time flow, and the race went either way.)
        await page.clock.install();
        await open(page, state);
        await page.clock.pauseAt(Date.now() + 60_000);
        const href = `#role-${t.roles[0]!.id}`;
        await mark(page, href).focus();
        await page.keyboard.press('Enter');
        await expect(page.locator(href)).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(level(page)).toHaveClass(/cv-overview/);
        expect(await focusedHref(page)).toBe(href);
        await page.keyboard.press('Tab');
        const inPicture = () => page.evaluate(() => Boolean(document.activeElement?.closest('[data-swimlanes]')));
        expect(await inPicture()).toBe(false);
        await page.clock.runFor(1000);
        expect(await inPicture()).toBe(false);
      });

      test("the dialog's close button and the back button close it; previous and next swap the card in place", DESKTOP_ONLY, async ({ page }) => {
        const [first, second] = t.themes[0]!.changes;
        await open(page, state);
        await hit(page, `#change-${first!.id}`).click();
        await expect(dialog(page)).toHaveAttribute('open');
        await dialog(page).locator('.cv-level.is-current .cv-steps:visible').getByRole('link', { name: `Next: ${second!.item.label}`, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`#change-${second!.id}$`));
        await expect(dialog(page)).toHaveAttribute('open');
        await expect(dialog(page).locator(`#change-${second!.id}`)).toBeFocused();
        await dialog(page).getByRole('button', { name: 'Close, back to the timeline', exact: true }).click();
        await expect(dialog(page)).not.toHaveAttribute('open');
        await expect(level(page)).toHaveClass(/cv-overview/);
        await expect.poll(() => focusedHref(page)).toBe(`#change-${second!.id}`);
        await hit(page, `#change-${first!.id}`).click();
        await expect(dialog(page)).toHaveAttribute('open');
        await page.goBack();
        await expect(dialog(page)).not.toHaveAttribute('open');
        await expect(level(page)).toHaveClass(/cv-overview/);
        // Closed, the trail and the levels are back in the page.
        await expect(page.locator('#cv > .cv-levels')).toHaveCount(1);
      });

      test('"Follow this thread" closes the card and lights the thread\'s marks, dimming the rest; "Done" ends it', DESKTOP_ONLY, async ({ page }) => {
        const thread = t.threads.find((th) => th.changes.length >= 3) ?? t.threads[0]!;
        const [first, second] = thread.changes;
        await open(page, state);
        await hit(page, `#change-${first!.id}`).click();
        await expect(page.locator(`#change-${first!.id}`)).toBeFocused();
        await level(page).getByRole('link', { name: 'Follow this thread', exact: true }).click();
        await expect(dialog(page)).not.toHaveAttribute('open');
        await expect(level(page)).toHaveClass(/cv-overview/);
        await expect.poll(() => focusedHref(page)).toBe(`#change-${first!.id}`);
        await expect(picture(page)).toHaveClass(/is-following/);
        const lit = picture(page).locator('.cv-sw-layer.is-shown a.is-lit');
        expect((await lit.evaluateAll((els) => els.map((a) => a.getAttribute('href')))).sort()).toEqual(thread.changes.map((c) => `#change-${c.id}`).sort());
        const other = t.changes.find((c) => c.thread?.id !== thread.thread.id)!;
        await expect(mark(page, `#change-${other.id}`)).toHaveCSS('opacity', '0.2');
        await expect(mark(page, `#change-${first!.id}`)).toHaveCSS('opacity', '1');
        await expect(page.locator('#cv [data-thread-name]')).toHaveText(`Thread: ${thread.thread.name}`);
        // Another lit mark's card opens over the lit picture; closing it keeps the thread.
        await hit(page, `#change-${second!.id}`).click();
        await expect(dialog(page)).toHaveAttribute('open');
        await page.keyboard.press('Escape');
        await expect(dialog(page)).not.toHaveAttribute('open');
        await expect(picture(page)).toHaveClass(/is-following/);
        // "Done" ends it.
        await page.locator('#cv [data-thread-done]').click();
        await expect(picture(page)).not.toHaveClass(/is-following/);
        await expect(page.locator('#cv [data-thread-bar]')).toBeHidden();
        await expect(mark(page, `#change-${other.id}`)).toHaveCSS('opacity', '1');
      });

      test("a thread's address opens the card inside the thread, stepping through it", DESKTOP_ONLY, async ({ page }) => {
        const thread = t.threads.find((th) => th.changes.length >= 3) ?? t.threads[0]!;
        const [first, second] = thread.changes;
        await open(page, state, `#change-${first!.id}-in-${thread.thread.id}`);
        await expect(dialog(page)).toHaveAttribute('open');
        await expect(picture(page)).toHaveClass(/is-following/);
        await expect(level(page).locator('.cv-thread-place')).toHaveText(`Thread · 1 of ${thread.changes.length}: ${thread.thread.name}`);
        await level(page).locator('.cv-steps:visible').getByRole('link', { name: `Next: ${second!.item.label}`, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`#change-${second!.id}-in-${thread.thread.id}$`));
        await expect(level(page).locator('.cv-thread-place')).toHaveText(`Thread · 2 of ${thread.changes.length}: ${thread.thread.name}`);
        await expect(mark(page, `#change-${second!.id}`)).toHaveClass(/is-current/);
      });

      test('a role zooms to its years; "Whole career" and Escape zoom out', DESKTOP_ONLY, async ({ page }) => {
        const role = t.roles[0]!;
        await open(page, state);
        await hit(page, `#role-${role.id}`).click();
        await expect(page.locator(`#role-${role.id}`)).toBeFocused();
        await level(page).getByRole('button', { name: 'Zoom to these years', exact: true }).click();
        await expect(picture(page).locator('.cv-sw-layer.is-shown')).toHaveAttribute('data-zoom', role.id);
        // The card closes, so the zoom happens in view; focus on the role's mark.
        await expect(dialog(page)).not.toHaveAttribute('open');
        await expect.poll(() => focusedHref(page)).toBe(`#role-${role.id}`);
        // The role's mark spans the axis: from its start (8 of 1000) to its end (850 of 1000).
        const box = (await picture(page).boundingBox())!;
        const bar = (await mark(page, `#role-${role.id}`).locator('.cv-sw-bar, .cv-sw-ring').first().boundingBox())!;
        // Within 2 px: the open card's mark has a 2-unit outline, which the box includes.
        expect(Math.abs(bar.x - (box.x + (8 / 1000) * box.width))).toBeLessThan(2);
        expect(Math.abs(bar.x + bar.width - (box.x + (850 / 1000) * box.width))).toBeLessThan(2);
        // Every mark shown lies inside the axis.
        for (const shape of await picture(page).locator('.cv-sw-layer.is-shown :is(.cv-sw-bar, .cv-sw-dot, .cv-sw-ring)').all()) {
          const b = (await shape.boundingBox())!;
          expect(b.x).toBeGreaterThanOrEqual(box.x + (8 / 1000) * box.width - 6);
          expect(b.x + b.width).toBeLessThanOrEqual(box.x + (850 / 1000) * box.width + 6);
        }
        await page.locator('#cv [data-zoom-out]').click();
        await expect(picture(page).locator('.cv-sw-layer.is-shown')).toHaveAttribute('data-zoom', '');
        await expect(page.locator('#cv [data-zoom-bar]')).toBeHidden();
        // Again from the card, then Escape: the zoom ends, focus still on the role's mark.
        await hit(page, `#role-${role.id}`).click();
        await level(page).getByRole('button', { name: 'Zoom to these years', exact: true }).click();
        await expect(level(page)).toHaveClass(/cv-overview/);
        await expect.poll(() => focusedHref(page)).toBe(`#role-${role.id}`);
        await expect(picture(page).locator('.cv-sw-layer.is-shown')).toHaveAttribute('data-zoom', role.id);
        await page.keyboard.press('Escape');
        await expect(picture(page).locator('.cv-sw-layer.is-shown')).toHaveAttribute('data-zoom', '');
        expect(await focusedHref(page)).toBe(`#role-${role.id}`);
      });

      test('Escape steps out one thing at a time: the card, then the thread, then the zoom', DESKTOP_ONLY, async ({ page }) => {
        const { role, thread, change } = roleWithThread(cv);
        await open(page, state, `#role-${role.id}`);
        await level(page).getByRole('button', { name: 'Zoom to these years', exact: true }).click();
        await hit(page, `#change-${change.id}`).click();
        await level(page).getByRole('link', { name: 'Follow this thread', exact: true }).click();
        await expect(picture(page)).toHaveClass(/is-following/);
        // Following closed the card: open it again, so there's a card, a thread and a zoom to step out of.
        await expect(dialog(page)).not.toHaveAttribute('open');
        await hit(page, `#change-${change.id}`).click();
        await expect(dialog(page)).toHaveAttribute('open');
        await page.keyboard.press('Escape');
        await expect(level(page)).toHaveClass(/cv-overview/);
        expect(await focusedHref(page)).toBe(`#change-${change.id}`);
        await expect(picture(page)).toHaveClass(/is-following/);
        await expect(page.locator('#cv [data-thread-name]')).toHaveText(`Thread: ${thread.thread.name}`);
        await page.keyboard.press('Escape');
        await expect(picture(page)).not.toHaveClass(/is-following/);
        await expect(picture(page).locator('.cv-sw-layer.is-shown')).toHaveAttribute('data-zoom', role.id);
        await page.keyboard.press('Escape');
        await expect(picture(page).locator('.cv-sw-layer.is-shown')).toHaveAttribute('data-zoom', '');
        await expect(page).toHaveURL(new RegExp(`/cv-preview/${state}/(#cv)?$`));
      });
    });
  }

  test(`${state}: at 1023 px the phone form shows and the picture is hidden`, DESKTOP_ONLY, async ({ page }) => {
    await page.setViewportSize({ width: 1023, height: 900 });
    await open(page, state);
    await expect(picture(page)).toBeHidden();
    await expect(page.locator('#cv .cv-overview')).toBeVisible();
    await expect(page.locator('#cv .cv-tile').first()).toBeVisible();
    // A role's card on the phone form has no zoom (FR-012 is landscape-only).
    await open(page, state, `#role-${t.roles[0]!.id}`);
    await expect(level(page).getByRole('button', { name: 'Zoom to these years', exact: true })).toBeHidden();
  });
}

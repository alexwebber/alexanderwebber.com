// The CV's timeline at every width (spec 004 T079; SC-003; contracts/timeline-ui.md *Widths*): for
// every preview state at 320, 375, 768, 1024, 1440 and 1920 px, no two visible labels or marks overlap,
// nothing scrolls sideways, and no text, hidden or not, reaches past the page's width. Below 1024 px
// that's the drill's overview; from 1024 px the landscape picture, in every layer (the whole career
// and each role's zoom, shown in turn).
//
// This is the guarantee behind the build's label placement (domain/labels.ts estimates widths from the
// font's metrics, deliberately wide): text is measured by its text nodes' ranges, marks by their filled
// shapes, and the test asserts the geometry, never pixel counts, so CI's fonts can't flip it (testing
// and ui-accessibility tips). It runs in the desktop project only: the widths are set here.
import { expect, test, type Page } from '@playwright/test';
import { loadCv } from '../../src/sections/cv/data/cv.ts';
import { PREVIEW_STATES, previewStore } from '../fixtures/cv-preview/store.ts';

const WIDTHS = [320, 375, 768, 1024, 1440, 1920] as const;

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'the widths are set per test; once is enough');
});

async function open(page: Page, state: string) {
  const response = await page.goto(`/cv-preview/${state}/`);
  expect(response?.status(), state).toBe(200);
  await expect(page.locator('html')).toHaveClass(/cv-ready/);
  await page.evaluate(() => document.fonts.ready);
}

/**
 * In #cv: every visible text node's boxes (by Range, outside visually-hidden text) and every shown
 * mark's filled shapes; the pairs that overlap by more than half a pixel each way, a mark's own
 * shapes and label aside. Also any text node, shown or hidden, whose box reaches past the page.
 */
function measure(page: Page) {
  return page.evaluate(() => {
    const root = document.querySelector('#cv')!;
    type Box = { owner: Element; what: string; r: DOMRect };
    const boxes: Box[] = [];
    const wide: string[] = [];
    const width = document.documentElement.clientWidth;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      if (!text) continue;
      const parent = node.parentElement!;
      // Chrome gives an SVG text node's range boxes even inside a display:none group (a hidden zoom
      // layer, a tooltip): only text whose element is rendered counts.
      if (parent.getClientRects().length === 0) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
      for (const r of rects) if (r.right > width + 0.5) wide.push(`${text.slice(0, 30)} reaches ${Math.round(r.right)} of ${width}`);
      if (parent.closest('.visually-hidden') || getComputedStyle(parent).visibility === 'hidden') continue;
      const owner = parent.closest('a.cv-sw-mark') ?? parent;
      for (const r of rects) boxes.push({ owner, what: text.slice(0, 30), r });
    }
    for (const shape of root.querySelectorAll('[data-swimlanes] :is(.cv-sw-layer.is-shown, .cv-sw-next) :is(.cv-sw-bar, .cv-sw-dot, .cv-sw-ring, .cv-sw-star, .cv-sw-arrow)')) {
      const r = shape.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const owner = shape.closest('a.cv-sw-mark')!;
      boxes.push({ owner, what: `mark ${owner.getAttribute('href')}`, r });
    }
    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!;
        const b = boxes[j]!;
        if (a.owner === b.owner) continue;
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (x > 0.5 && y > 0.5) overlaps.push(`${a.what} / ${b.what}`);
      }
    }
    return { overlaps, wide, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth, count: boxes.length };
  });
}

for (const state of PREVIEW_STATES) {
  const roles = loadCv(previewStore(state))!.timeline.roles.map((r) => r.id);
  for (const width of WIDTHS) {
    test(`${state} at ${width} px: no two labels or marks overlap, nothing scrolls sideways or reaches past the page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, state);
      const landscape = width >= 1024;
      await expect(page.locator('#cv [data-swimlanes]')).toBeVisible({ visible: landscape });
      // The whole career, then (landscape) each role's zoom in turn: a zoom only swaps which layer shows.
      for (const zoom of landscape ? ['', ...roles] : ['']) {
        if (landscape) {
          await page.evaluate((z) => {
            for (const layer of document.querySelectorAll<SVGGElement>('#cv .cv-sw-layer')) layer.classList.toggle('is-shown', layer.dataset.zoom === z);
          }, zoom);
        }
        const { overlaps, wide, sideways, count } = await measure(page);
        const where = `${state} at ${width} px${zoom ? `, zoomed to ${zoom}` : ''}`;
        expect(count, where).toBeGreaterThan(3);
        expect(overlaps, where).toEqual([]);
        expect(wide, where).toEqual([]);
        expect(sideways, where).toBe(0);
      }
    });
  }
}

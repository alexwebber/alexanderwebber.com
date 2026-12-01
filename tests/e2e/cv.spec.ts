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
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { loadCv } from '../../src/sections/cv/data/cv.ts';
import { formatDate } from '../../src/shared/format/dates.ts';
import { PREVIEW_STATES, previewRoot, previewStore } from '../fixtures/cv-preview/store.ts';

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

// The downloads (spec 004 T094; FR-018; contracts/routes.md *Downloads block*): in typical each PDF's
// link answers 200 as application/pdf under its own file name with the approved bytes, and its entry
// shows its approval date; the block fits 320 px; minimal, with no PDFs, has no block. The real
// /cv/<file> in a deploy build is tests/e2e/cv-launch.spec.ts's.
test.describe('the downloads', () => {
  const typical = loadCv(previewStore('typical'))!;

  test('each PDF in typical answers 200 as application/pdf under its file name, and shows its date', async ({ page, request }) => {
    expect(typical.downloads.map((d) => d.kind)).toEqual(['plain', 'visual']);
    await page.setViewportSize({ width: 320, height: 800 });
    await open(page, 'typical');
    const block = page.locator('#main section.cv-downloads');
    await expect(block.getByRole('heading', { name: 'Downloads', exact: true })).toBeVisible();
    for (const d of typical.downloads) {
      const link = block.getByRole('link', { name: d.title, exact: true });
      await expect(link).toHaveAttribute('href', `/cv-preview/typical/${d.file}`);
      const response = await request.get(`/cv-preview/typical/${d.file}`);
      expect(response.status(), d.file).toBe(200);
      expect(response.headers()['content-type'], d.file).toBe('application/pdf');
      expect(Buffer.from(await response.body()).equals(readFileSync(join(previewRoot('typical'), d.path))), d.file).toBe(true);
      await expect(block.locator(`[data-cv-item="download:${d.kind}"]`)).toContainText(`Last updated ${formatDate(d.approved.date)}`);
    }
    await block.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test('minimal, with no PDFs, has no downloads block and no "Last updated"', async ({ page }) => {
    await open(page, 'minimal');
    await expect(page.locator('section.cv-downloads')).toHaveCount(0);
    await expect(page.locator('#main')).not.toContainText('Last updated');
  });
});

// Print (spec 004 T100; contracts/timeline-ui.md *Print*): on paper the page reads as it does without
// scripts, whatever the script had open: the swimlanes in the overview's place at any paper width,
// then every list and card; no trail, back link or control; and a line pointing to the PDFs, only on
// paper and only when there are PDFs.
test.describe('print', () => {
  const typical = loadCv(previewStore('typical'))!;

  for (const width of [375, 1440] as const) {
    test(`typical at ${width} px, drilled into a card, prints every level in order with the swimlanes first`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, 'typical');
      await page.goto(`/cv-preview/typical/#change-${typical.timeline.changes[0]!.id}`);
      await expect(page.locator('.cv-level.is-current')).toHaveCount(1);
      const note = page.locator('.cv-print-note');
      await expect(note).toBeHidden();

      await page.emulateMedia({ media: 'print' });
      await expect(note).toBeVisible();
      await expect(note).toHaveText('The CV is also a PDF made for paper: see Downloads at the end.');
      await expect(page.locator('#cv .cv-landscape svg').first()).toBeVisible();
      for (const hidden of ['.cv-overview', '.cv-crumbs', '.cv-land-bar', '.cv-zoom-control', '.cv-back-link']) {
        for (const el of await page.locator(`#cv ${hidden}`).all()) await expect(el, hidden).toBeHidden();
      }
      const levels = page.locator('#cv .cv-level:not(.cv-overview)');
      const total = await levels.count();
      // At least a list per theme and a card per change, role and next item.
      expect(total).toBeGreaterThanOrEqual(typical.timeline.themes.length + typical.timeline.changes.length + typical.timeline.roles.length + typical.timeline.next.length);
      for (const level of await levels.all()) await expect(level).toBeVisible();
      // The picture comes before the first list, and the note before the picture.
      const top = async (selector: string) => (await page.locator(selector).first().boundingBox())!.y;
      expect(await top('.cv-print-note')).toBeLessThan(await top('#cv .cv-landscape'));
      expect(await top('#cv .cv-landscape')).toBeLessThan(await top('#cv .cv-list'));
    });
  }

  test('minimal, with no PDFs, prints no note', async ({ page }) => {
    await open(page, 'minimal');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.cv-print-note')).toHaveCount(0);
  });
});

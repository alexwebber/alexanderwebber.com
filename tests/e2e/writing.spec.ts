// Writing's pages in a real browser (spec 005 T045; quickstart.md §3; US1 scenarios 1, 2, 4 and 5, US3
// scenario 3; FR-001, FR-004, FR-006, FR-015), over the test-only previews (SHELL_PREVIEW=1,
// tests/fixtures/writing-preview/): made-up files through the real components. Every expectation comes
// from the preview's own files through the real loader, never a pinned list.
// - the list: every piece newest first with kind, date, title and summary, and the intro linked;
// - a brief: its week, its items each with what happened, why it matters and its sources, the take and
//   the note; previous, next and *All briefs* navigate;
// - the intro: the followed sources by kind, then every brief;
// - every page points to the feed, has no script element and makes no request outside its origin;
// - the site's menu marks Writing ("page" on the list, "true" on the intro and a brief), and Writing's two
//   links are a row in `main`, never the banner (spec 007 FR-003, FR-012; the preview's menu is
//   Writing-live, store.ts's previewMenu);
// - at 320, 375, 768, 1024 and 1440 px, no sideways scroll and no overlapping boxes, in every state.
import { expect, test, type Page } from '@playwright/test';
import { loadWriting, type WritingView } from '../../src/sections/writing/data/writing.ts';
import { dayText, weekText } from '../../src/sections/writing/domain/weeks.ts';
import { allBriefsPath, briefPath, feedPath, listPath, strandPath } from '../../src/sections/writing/paths.ts';
import { PREVIEW_STATES, previewPaths, previewStore, type PreviewState } from '../fixtures/writing-preview/store.ts';
import { PHONE_ONLY } from '../helpers/projects.ts';

const WIDTHS = [320, 375, 768, 1024, 1440];
const view = (state: PreviewState): WritingView => loadWriting(previewStore(state))!;

/** The pages of a state the layout checks cover: the list, the intro, and its newest and oldest briefs. */
function pages(state: PreviewState): string[] {
  const v = view(state);
  const paths = previewPaths(state);
  const ids = [...new Set([v.briefs[0]!.brief.id, v.briefs.at(-1)!.brief.id])];
  return [listPath(paths), strandPath(paths), ...ids.map((id) => briefPath(paths, id))];
}

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
}

const writing = (page: Page) => page.locator('main .writing');

for (const state of PREVIEW_STATES) {
  const v = view(state);
  const paths = previewPaths(state);

  test(`${state}: the list shows every piece newest first with kind, date, title and summary, and links the intro (US1.1)`, PHONE_ONLY, async ({ page }) => {
    await open(page, listPath(paths));
    await expect(page.getByRole('heading', { level: 1, name: v.section.title, exact: true })).toBeVisible();
    await expect(writing(page).locator('.writing-strand-link').getByRole('link', { name: v.strand.title, exact: true })).toHaveAttribute('href', strandPath(paths));
    await expect(writing(page).locator('.writing-latest time')).toHaveText(dayText(v.latest!));
    const entries = writing(page).locator('ol.writing-list > li');
    await expect(entries).toHaveCount(v.entries.length);
    for (const [n, entry] of v.entries.entries()) {
      const li = entries.nth(n);
      await expect(li.locator('.writing-kind')).toHaveText(entry.kind);
      await expect(li.locator('time')).toHaveAttribute('datetime', entry.date);
      await expect(li.getByRole('link', { name: entry.title, exact: true })).toHaveAttribute('href', briefPath(paths, entry.id));
      await expect(li.locator('p').last()).toHaveText(entry.summary);
    }
  });

  test(`${state}: the intro says what the strand is and how a brief is made, lists the sources by kind, then every brief (US1.5)`, PHONE_ONLY, async ({ page }) => {
    await open(page, strandPath(paths));
    await expect(page.getByRole('heading', { level: 1, name: v.strand.title, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'How a brief is made', exact: true })).toBeVisible();
    const sources = writing(page).locator('.writing-followed-sources');
    await expect(sources.getByRole('heading', { level: 3 })).toHaveText(v.sourceGroups.map((g) => g.heading));
    for (const group of v.sourceGroups) {
      for (const source of group.sources) await expect(sources.getByRole('link', { name: source.name, exact: true })).toHaveAttribute('href', source.homepage);
    }
    const briefs = writing(page).locator('section:has(> h2#briefs) ol.writing-list > li h3 a');
    await expect(briefs).toHaveText(v.briefs.map((b) => b.brief.title));
  });

  test(`${state}: each brief shows its week, its items with their sources, the take and the note (US1.2)`, PHONE_ONLY, async ({ page }) => {
    for (const { brief } of v.briefs) {
      await open(page, briefPath(paths, brief.id));
      await expect(page.getByRole('heading', { level: 1, name: brief.title, exact: true })).toBeVisible();
      await expect(writing(page).locator('.writing-dateline')).toHaveText(weekText(brief.week));
      await expect(writing(page).locator('.writing-dateline time')).toHaveCount(2);
      const items = writing(page).locator('section.writing-item');
      await expect(items).toHaveCount(brief.items.length);
      for (const [n, item] of brief.items.entries()) {
        const section = items.nth(n);
        await expect(section).toHaveAttribute('data-writing-item', item.id);
        await expect(section.getByRole('heading', { level: 2, name: item.headline, exact: true })).toHaveAttribute('id', `item-${item.id}`);
        await expect(section.getByRole('heading', { level: 3 })).toHaveText(['What happened', 'Why it matters']);
        await expect(section.locator('ul.writing-sources > li')).toHaveCount(item.cites.length);
        await expect(section.locator('blockquote')).toHaveCount(item.quotes?.length ?? 0);
      }
      await expect(writing(page).locator('.writing-take').getByRole('heading', { level: 2, name: 'My take', exact: true })).toBeVisible();
      await expect(writing(page).locator('.writing-note')).toHaveText(v.strand.note);
    }
  });

  test(`${state}: every page points to the feed, has no script and asks nothing of another origin (US3.3, FR-006)`, PHONE_ONLY, async ({ page, baseURL }) => {
    const outside: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== new URL(baseURL!).origin) outside.push(request.url());
    });
    for (const path of pages(state)) {
      await open(page, path);
      await expect(page.locator('head link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute('href', feedPath(paths));
      expect(await page.locator('script').count(), path).toBe(0);
    }
    const feed = await page.request.get(feedPath(paths));
    expect(feed.status()).toBe(200);
    expect(feed.headers()['content-type']).toMatch(/xml/);
    expect(outside).toEqual([]);
  });

  test(`${state}: the site's menu marks Writing, and Writing's two links are a row in the page, not the header (spec 007 FR-003, FR-012)`, PHONE_ONLY, async ({ page }) => {
    const newest = briefPath(paths, v.briefs[0]!.brief.id);
    // data-model.md's page-type table: the menu's Writing mark, then the row's marks (the list, the intro).
    const expected: [string, string, [string | null, string | null]][] = [
      [listPath(paths), 'page', ['page', null]],
      [strandPath(paths), 'true', [null, 'page']],
      [newest, 'true', [null, 'true']],
    ];
    for (const [path, menuMark, rowMarks] of expected) {
      await open(page, path);
      const banner = page.getByRole('banner');
      await expect(banner.getByRole('navigation')).toHaveCount(1);
      const menu = banner.getByRole('navigation', { name: 'Site', exact: true });
      await expect(menu.getByRole('link', { name: 'Writing', exact: true }), path).toHaveAttribute('aria-current', menuMark);
      await expect(menu.getByRole('link', { name: 'Writing', exact: true })).toHaveAttribute('href', listPath(paths));
      await expect(menu.locator('[aria-current]'), path).toHaveCount(1);
      const row = page.getByRole('main').getByRole('navigation', { name: 'Writing', exact: true });
      await expect(row, path).toHaveCount(1);
      await expect(page.getByRole('navigation', { name: 'Writing', exact: true })).toHaveCount(1);
      const links = row.getByRole('link');
      await expect(links).toHaveText([v.section.title, v.strand.title]);
      for (const [n, mark] of rowMarks.entries()) {
        if (mark) await expect(links.nth(n), path).toHaveAttribute('aria-current', mark);
        else await expect(links.nth(n), path).not.toHaveAttribute('aria-current');
      }
      expect(await page.locator('script').count(), path).toBe(0);
    }
  });

  test(`${state}: no sideways scroll and no overlapping boxes at ${WIDTHS.join(', ')} px`, async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'the widths are set here, so one project covers them');
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      for (const path of pages(state)) {
        await open(page, path);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `${path} at ${width}px`).toBe(0);
        // Sibling blocks inside the column never overlap (a long word or address pushing into the next box).
        const overlaps = await page.evaluate(() => {
          const found: string[] = [];
          for (const parent of document.querySelectorAll('main .writing, main .writing section, main .writing ol, main .writing ul, main .writing li, main .writing figure')) {
            // Block-level children only: an inline link and the text after it share lines, so their boxes intersect by design.
            const kids = [...parent.children].filter((el) => el.getClientRects().length > 0 && !getComputedStyle(el).display.startsWith('inline')).map((el) => el.getBoundingClientRect());
            for (let i = 1; i < kids.length; i++) if (kids[i]!.top < kids[i - 1]!.bottom - 1 && kids[i]!.left < kids[i - 1]!.right - 1 && kids[i - 1]!.left < kids[i]!.right - 1) found.push(`${parent.className} child ${i}`);
          }
          const column = document.querySelector('main .writing')!.getBoundingClientRect();
          // Writing's tab row keeps its rule inside the column at every width (spec 007, writing.css), so
          // nothing in it is excused. Its list starts a little left of the column (the first link's text
          // lines up with the heading), never right of it.
          for (const el of document.querySelectorAll('main .writing *')) {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.right > column.right + 1) found.push(`${el.tagName.toLowerCase()} past the column`);
          }
          return found;
        });
        expect(overlaps, `${path} at ${width}px`).toEqual([]);
      }
    }
  });
}

test('typical: previous, next and All briefs navigate (US1.4, FR-015)', PHONE_ONLY, async ({ page }) => {
  const v = view('typical');
  const paths = previewPaths('typical');
  const [newest, second] = v.briefs;
  const oldest = v.briefs.at(-1)!;
  const nav = page.getByRole('navigation', { name: 'Briefs', exact: true });

  await open(page, briefPath(paths, newest!.brief.id));
  await expect(nav.getByRole('link', { name: /^Next:/ })).toHaveCount(0);
  await nav.getByRole('link', { name: `Previous: ${weekText(second!.brief.week)}`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${briefPath(paths, second!.brief.id)}$`));
  await nav.getByRole('link', { name: `Next: ${weekText(newest!.brief.week)}`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${briefPath(paths, newest!.brief.id)}$`));

  await open(page, briefPath(paths, oldest.brief.id));
  await expect(nav.getByRole('link', { name: /^Previous:/ })).toHaveCount(0);
  await nav.getByRole('link', { name: 'All briefs', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${allBriefsPath(paths)}$`));
  await expect(page.locator('#briefs')).toBeInViewport();

  // The section's navigation reaches the list and the intro from a brief.
  await open(page, briefPath(paths, oldest.brief.id));
  const section = page.getByRole('navigation', { name: 'Writing', exact: true });
  await expect(section.getByRole('link', { name: v.strand.title, exact: true })).toHaveAttribute('aria-current', 'true');
  await section.getByRole('link', { name: v.section.title, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${listPath(paths)}$`));
});

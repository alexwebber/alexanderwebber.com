// Writing's pages (spec 005 T042; contracts/routes.md *Every Writing page*; FR-001 to FR-015), rendered
// with Astro's container API over each preview state: one <h1>; an <h2 id="item-<id>"> and
// data-writing-item per item; quotes in <blockquote> with their source; a datetime on every <time>, two
// for the week; the take and the note on every brief; the feed's link in every page's head; no
// <script>; every outside link a manifest URL or a followed source's homepage; text escaped; the latest
// brief's date on the list and the intro; the list and the intro newest first; previous, next and *All
// briefs*. Browser checks are tests/e2e/writing.spec.ts and tests/a11y/writing.spec.ts. All text is made up.
//
// Spec 007 (T025; data-model.md *Current location*): the banner holds only the site's menu, with Writing
// marked ("page" on the list, "true" on the intro and a brief); Writing's two links are a row inside
// `main`, straight after the <h1> (a brief: after its dateline, before the lede), marked per page.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import { siteMenu } from '../../../src/home/site-menu.ts';
import BriefPage from '../../../src/sections/writing/components/BriefPage.astro';
import StrandIntro from '../../../src/sections/writing/components/StrandIntro.astro';
import WritingList from '../../../src/sections/writing/components/WritingList.astro';
import { loadWriting, type WritingView } from '../../../src/sections/writing/data/writing.ts';
import { dayText } from '../../../src/sections/writing/domain/weeks.ts';
import { allBriefsPath, briefImage, briefPath, feedPath, listImage, listPath, strandImage, strandPath, WRITING_PATHS, type WritingPaths } from '../../../src/sections/writing/paths.ts';
import { PREVIEW_STATES, previewMenu, previewPaths, previewStore } from '../../fixtures/writing-preview/store.ts';

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create({ astroConfig: { site: 'https://alexanderwebber.com' } });
});

const SITE = 'https://alexanderwebber.com';
const clean = (html: string) => html.replace(/ data-astro-cid-[a-z0-9]+(="[^"]*")?/g, '');
const count = (html: string, pattern: RegExp) => html.match(new RegExp(pattern.source, `g${pattern.flags}`))?.length ?? 0;
/** Every `<a>`'s href. Attributes may hold `<` or `>` (tests skill), so the tag is matched with quotes in mind. */
const hrefs = (html: string) => [...html.matchAll(/<a\s(?:[^>"]|"[^"]*")*?href="([^"]*)"/g)].map((m) => m[1]!.replace(/&amp;/g, '&'));
const head = (html: string) => html.slice(0, html.indexOf('</head>'));
const body = (html: string) => html.slice(html.indexOf('<body'));
const banner = (html: string) => /<header class="site-header">[\s\S]*?<\/header>/.exec(html)![0];
const main = (html: string) => /<main\b[\s\S]*<\/main>/.exec(html)![0];
/** Each link's href and aria-current (or null) in a nav, in order. */
const marks = (nav: string) => [...nav.matchAll(/<a href="([^"]+)"(?: aria-current="([^"]+)")?>/g)].map((m) => [m[1], m[2] ?? null]);

type Kind = 'list' | 'strand' | 'brief';

/** Where Writing's row sits and what it and the site's menu mark (data-model.md's page-type table). */
function navigation(html: string, paths: WritingPaths, kind: Kind): void {
  const header = banner(html);
  expect(header.match(/<nav\b[^>]*>/g), 'the banner holds only the site menu').toEqual(['<nav aria-label="Site" class="site-menu">']);
  const menu = /<nav aria-label="Site"[\s\S]*?<\/nav>/.exec(header)![0];
  const writingMark = kind === 'list' ? 'page' : 'true';
  for (const [href, mark] of marks(menu)) expect(mark, `the menu's ${href}`).toBe(href === listPath(paths) ? writingMark : null);
  expect(marks(menu).map(([href]) => href)).toContain(listPath(paths));

  const inMain = main(html);
  expect(inMain.match(/<nav aria-label="Writing">/g), 'one Writing row, in main').toHaveLength(1);
  const row = /<nav aria-label="Writing">[\s\S]*?<\/nav>/.exec(inMain)![0];
  const expected = { list: ['page', null], strand: [null, 'page'], brief: [null, 'true'] }[kind];
  expect(marks(row)).toEqual([
    [listPath(paths), expected[0]],
    [strandPath(paths), expected[1]],
  ]);
  // Its place: straight after the <h1>; on a brief, after the dateline and before the lede.
  if (kind === 'brief') expect(inMain).toMatch(/<p class="writing-dateline">[\s\S]*?<\/p>\s*<nav aria-label="Writing">[\s\S]*?<\/nav>\s*<p class="writing-lede">/);
  else expect(inMain).toMatch(/<\/h1>\s*<nav aria-label="Writing">/);
}

async function render(component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown>, path: string): Promise<string> {
  return clean(await container.renderToString(component, { props, request: new Request(`${SITE}${path}`) }));
}

/** What every Writing page carries (contracts/routes.md *Every Writing page*). */
function everyPage(html: string, view: WritingView, paths: WritingPaths, image: string): void {
  expect(count(html, /<h1[\s>]/), 'one h1').toBe(1);
  expect(head(html)).toContain(`<link rel="alternate" type="application/rss+xml" title="Writing" href="${feedPath(paths)}">`);
  expect(html, 'no script').not.toMatch(/<script[\s>]/i);
  expect(html).toContain(`<meta property="og:image" content="${SITE}${image}">`);
  expect(html).toContain('<body class="theme-professional theme-writing">');
  // Every <time> says its date in a datetime.
  expect(count(html, /<time\s/)).toBe(count(html, /<time datetime="\d{4}-\d{2}-\d{2}">/));
  // The section's navigation: the list and the intro, named by their titles, in the page.
  const row = /<nav aria-label="Writing">[\s\S]*?<\/nav>/.exec(main(html))![0];
  expect(row).toMatch(new RegExp(`<a href="${listPath(paths)}"[^>]*>\\s*${escape(view.section.title)}\\s*</a>`));
  expect(row).toMatch(new RegExp(`<a href="${strandPath(paths)}"[^>]*>\\s*${escape(view.strand.title)}\\s*</a>`));
  // Every outside link is a cited source's address or a followed source's homepage (FR-010).
  const allowed = new Set([...view.briefs.flatMap((b) => b.brief.sources.map((s) => s.url)), ...view.sourceGroups.flatMap((g) => g.sources.map((s) => s.homepage))]);
  for (const href of hrefs(body(html))) {
    if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) expect(allowed.has(href), href).toBe(true);
    else expect(href.startsWith('/') || href.startsWith('#'), href).toBe(true);
  }
}

describe.each(PREVIEW_STATES)('the %s preview', (state) => {
  const view = loadWriting(previewStore(state))!;
  const paths = previewPaths(state);
  const menu = previewMenu(state);

  it('the list: every piece newest first with its kind, date, title and summary; the intro linked; the latest date', async () => {
    const html = await render(WritingList, { view, paths, menu }, `${paths.base}/`);
    everyPage(html, view, paths, listImage(paths));
    navigation(html, paths, 'list');
    expect(html).toContain(`<title>${view.section.title} · Alexander Webber</title>`);
    expect(html).toContain(`<a href="${strandPath(paths)}">`);
    expect(html).toContain(`<p class="writing-latest">Latest brief: <time datetime="${view.latest}">${dayText(view.latest!)}</time></p>`);
    const linked = [...html.matchAll(/<h2><a href="([^"]+)">/g)].map((m) => m[1]);
    expect(linked).toEqual(view.briefs.map((b) => briefPath(paths, b.brief.id)));
    expect(view.briefs.map((b) => b.brief.id)).toEqual(view.briefs.map((b) => b.brief.id).toSorted().reverse());
    expect(count(html, /<span class="writing-kind">Brief<\/span>/)).toBe(view.briefs.length);
  });

  it('the intro: how a brief is made, the sources by kind linked to their homepages, every brief newest first, the latest date', async () => {
    const html = await render(StrandIntro, { view, paths, menu }, strandPath(paths));
    everyPage(html, view, paths, strandImage(paths));
    navigation(html, paths, 'strand');
    expect(html).toContain('<h2>How a brief is made</h2>');
    expect(html).toContain('<h2 id="briefs">All briefs</h2>');
    expect(html).toContain(`Latest brief: <time datetime="${view.latest}">`);
    const headings = [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
    expect(headings).toEqual(view.sourceGroups.map((g) => g.heading));
    for (const group of view.sourceGroups) for (const source of group.sources) expect(html).toContain(`<a href="${source.homepage}">`);
    const linked = [...html.matchAll(/<h3><a href="([^"]+)">/g)].map((m) => m[1]);
    expect(linked).toEqual(view.briefs.map((b) => briefPath(paths, b.brief.id)));
  });

  for (const brief of view.briefs) {
    it(`the brief ${brief.brief.id}: its week, items, quotes, sources, take, note, corrections and navigation`, async () => {
      const b = brief.brief;
      const html = await render(BriefPage, { view, brief, paths, menu }, briefPath(paths, b.id));
      everyPage(html, view, paths, briefImage(paths, b.id));
      navigation(html, paths, 'brief');
      expect(html).toContain('<meta property="og:type" content="article">');
      expect(html).toContain(`<meta name="description" content="${b.summary.replace(/&/g, '&amp;')}">`);
      // The week as two <time> elements joined by "to".
      expect(html).toMatch(new RegExp(`<p class="writing-dateline"><time datetime="${b.week.from}">[^<]+</time> to <time datetime="${b.week.to}">${dayText(b.week.to)}</time></p>`));
      for (const item of b.items) {
        expect(html).toContain(`<section class="writing-item" data-writing-item="${item.id}">`);
        expect(html).toContain(`<h2 id="item-${item.id}">`);
      }
      expect(count(html, /data-writing-item=/)).toBe(b.items.length);
      const quotes = b.items.flatMap((i) => i.quotes ?? []);
      expect(count(html, /<blockquote>/)).toBe(quotes.length);
      for (const q of quotes) {
        const source = brief.cited.get(q.source)!;
        expect(html).toMatch(new RegExp(`<blockquote>\\s*<p>[^<]+</p>\\s*</blockquote>\\s*<figcaption>[^<]+, <cite>`));
        expect(html).toContain(`<cite>${escape(source.title)}</cite>`);
      }
      // Every cited source is linked from its item, by its title.
      for (const source of b.sources) expect(html).toContain(`<a href="${source.url.replace(/&/g, '&amp;')}">${escape(source.title)}</a>`);
      expect(html).toContain('<section class="writing-take"> <h2>My take</h2>'.replace('> <', '><'));
      expect(html).toContain(`<p class="writing-note">${escape(view.strand.note)}</p>`);
      expect(html.includes("<h2>What I'm trying</h2>") || html.includes('<h2>What I&#39;m trying</h2>')).toBe(b.trying !== undefined);
      expect(html.includes('<h2>Corrections</h2>')).toBe(b.corrections !== undefined);
      // Previous and next name their weeks; at the ends there is no dead link; All briefs always.
      expect(html.includes('rel="prev"')).toBe(brief.previous !== undefined);
      expect(html.includes('rel="next"')).toBe(brief.next !== undefined);
      if (brief.previous) expect(html).toContain(`<a href="${briefPath(paths, brief.previous.id)}" rel="prev">Previous: `);
      if (brief.next) expect(html).toContain(`<a href="${briefPath(paths, brief.next.id)}" rel="next">Next: `);
      expect(html).toContain(`<a href="${allBriefsPath(paths)}">All briefs</a>`);
    });
  }
});

describe('the real pages (spec 007 T022)', () => {
  // Real addresses (no `paths`) under a Writing-live menu: Base's section is /writing/, the menu's Writing.
  const view = loadWriting(previewStore('typical'))!;
  const menu = siteMenu({ cvListed: true, writingLive: true });
  const brief = view.briefs[0]!;

  it('mark Writing in the menu and carry the row in the page, as on the previews', async () => {
    expect(listPath(WRITING_PATHS)).toBe('/writing/');
    navigation(await render(WritingList, { view, menu }, listPath(WRITING_PATHS)), WRITING_PATHS, 'list');
    navigation(await render(StrandIntro, { view, menu }, strandPath(WRITING_PATHS)), WRITING_PATHS, 'strand');
    navigation(await render(BriefPage, { view, brief, menu }, briefPath(WRITING_PATHS, brief.brief.id)), WRITING_PATHS, 'brief');
  });
});

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

describe('escaping', () => {
  it('shows <b> and & in a source title as text, never as markup', async () => {
    const view = loadWriting(previewStore('stress'))!;
    const brief = view.briefs[0]!;
    const html = await render(BriefPage, { view, brief, paths: previewPaths('stress') }, '/writing-preview/stress/agentic-perspectives/2026-12-11/');
    expect(brief.brief.sources[0]!.title).toMatch(/<b>.*&/);
    expect(body(html)).not.toMatch(/<b[\s>]/i);
    expect(html).toContain('&lt;b&gt;bold&lt;/b&gt; claims &amp; caveats');
  });
});

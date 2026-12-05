// Writing's feed (spec 005 T043; contracts/gate.md *Feed*; FR-004, US3 scenario 1): over each preview
// state and, once it exists, the real data/writing/, the feed endpoint's output is well-formed RSS 2.0
// (fast-xml-parser, a direct dev dependency for this test), with every brief once, newest first, each
// with its title, its page's address, its date and its summary. The channel is *Writing*.
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { describe, expect, it } from 'vitest';
import { WritingStore, writingExists } from '../../../src/sections/writing/data/store/index.ts';
import { loadWriting, type WritingView } from '../../../src/sections/writing/data/writing.ts';
import { feedItems } from '../../../src/sections/writing/domain/feed.ts';
import { FEED_TITLE, writingFeed } from '../../../src/sections/writing/feed.ts';
import { briefPath, listPath, WRITING_PATHS, type WritingPaths } from '../../../src/sections/writing/paths.ts';
import { PREVIEW_STATES, previewPaths, previewStore } from '../../fixtures/writing-preview/store.ts';
import { REPO_ROOT } from '../../helpers/temp-repo.ts';

const SITE = 'https://alexanderwebber.com';

async function feedXml(view: WritingView, paths: WritingPaths): Promise<string> {
  const response = (await writingFeed(() => view, paths, 'test')({ site: new URL(SITE) } as never)) as Response;
  return response.text();
}

async function checkFeed(view: WritingView, paths: WritingPaths): Promise<void> {
  const xml = await feedXml(view, paths);
  expect(XMLValidator.validate(xml)).toBe(true);
  const doc = new XMLParser({ isArray: (name) => name === 'item' }).parse(xml) as { rss: { channel: { title: string; link: string; description: string; item?: { title: string; link: string; pubDate: string; description: string }[] } } };
  const { channel } = doc.rss;
  expect(channel.title).toBe(FEED_TITLE);
  expect(channel.link).toBe(`${SITE}${listPath(paths)}`);
  expect(channel.description).toBe(view.section.description);
  const items = channel.item ?? [];
  // Every brief once, newest first (loadWriting's order is newest first), with its title, link, date and summary.
  expect(items.map((i) => i.link)).toEqual(view.briefs.map((b) => `${SITE}${briefPath(paths, b.brief.id)}`));
  view.briefs.forEach(({ brief }, n) => {
    const item = items[n]!;
    expect(item.title).toBe(brief.title);
    expect(item.description).toBe(brief.summary);
    expect(new Date(item.pubDate).toISOString().slice(0, 10)).toBe(brief.id);
  });
  const dates = items.map((i) => Date.parse(i.pubDate));
  expect(dates).toEqual(dates.toSorted((a, b) => b - a));
}

describe('the feed', () => {
  it.each(PREVIEW_STATES)('%s: well-formed RSS 2.0, every brief once, newest first, each with title, link, date and summary', async (state) => {
    await checkFeed(loadWriting(previewStore(state))!, previewPaths(state));
  });

  it.runIf(writingExists(REPO_ROOT))("the real data/writing/'s feed", async () => {
    await checkFeed(loadWriting(new WritingStore(REPO_ROOT))!, WRITING_PATHS);
  });

  it('feedItems sorts newest first whatever the order given, and dates each item by its id', () => {
    const briefs = ['2026-12-04', '2026-12-11', '2026-11-27'].map((id) => ({ id, title: `A made-up brief ${id}`, summary: 'A made-up summary.' }));
    const items = feedItems(briefs, '/writing/agentic-perspectives/');
    expect(items.map((i) => i.link)).toEqual(['/writing/agentic-perspectives/2026-12-11/', '/writing/agentic-perspectives/2026-12-04/', '/writing/agentic-perspectives/2026-11-27/']);
    expect(items[0]!.pubDate.toISOString()).toBe('2026-12-11T00:00:00.000Z');
  });

  it('escapes & and < in a title and summary', async () => {
    const view = loadWriting(previewStore('first'))!;
    const odd = { ...view, briefs: view.briefs.map((b) => ({ ...b, brief: { ...b.brief, title: 'Tools & <tests>', summary: 'A & B <c>' } })) };
    const xml = await feedXml(odd, previewPaths('first'));
    expect(XMLValidator.validate(xml)).toBe(true);
    expect(xml).not.toContain('<tests>');
  });

  it('refuses to build with no Writing, saying where', () => {
    expect(() => writingFeed(() => undefined, WRITING_PATHS, '/writing/feed.xml')({ site: new URL(SITE) } as never)).toThrow(/^\/writing\/feed\.xml was built with no Writing/);
  });
});

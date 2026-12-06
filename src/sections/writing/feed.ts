// Writing's feed endpoint (spec 005 T037; FR-004): channel *Writing*, the section's description, the
// list's address, and every brief from domain/feed.ts, through @astrojs/rss (RSS 2.0, escaped by it).
// The real feed (pages/feed.xml.ts) and each preview's (tests/fixtures/writing-preview/feed.xml.ts)
// call it with their own paths.
import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import type { WritingView } from './data/writing.ts';
import { feedItems } from './domain/feed.ts';
import { listPath, strandPath, type WritingPaths } from './paths.ts';

/** The channel's title. */
export const FEED_TITLE = 'Writing';

export function writingFeed(load: () => WritingView | undefined, paths: WritingPaths, where: string): APIRoute {
  return (context) => {
    const view = load();
    if (!view) throw new Error(`${where} was built with no Writing: it should exist only once data/writing/section.yaml does`);
    if (!context.site) throw new Error('astro.config.mjs must set `site` for the feed');
    const items = feedItems(
      view.briefs.map(({ brief }) => brief),
      strandPath(paths),
    );
    // The channel's <link> is the list's page; @astrojs/rss makes each item's link absolute from it.
    return rss({ title: FEED_TITLE, description: view.section.description, site: new URL(listPath(paths), context.site).href, items, trailingSlash: true });
  };
}

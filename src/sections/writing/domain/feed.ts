// Writing's feed items (spec 005 T037; contracts/routes.md, the feed row; FR-004, US3): every brief as
// an item with its title, its page's address, its date as `pubDate` and its summary as the description,
// newest first. Slice 4 adds posts; the living page is never an item.
//
// Pure, with no imports: feed.ts hands the items to @astrojs/rss, which escapes and formats RSS 2.0.

export interface FeedBrief {
  id: string;
  title: string;
  summary: string;
}

export interface FeedItem {
  title: string;
  /** The page's path on the site, e.g. /writing/agentic-perspectives/2026-12-11/. */
  link: string;
  /** Midnight UTC at the start of the brief's date (its id). */
  pubDate: Date;
  description: string;
}

/** The feed's items, newest first, each linking under `strandPath` (`/writing/agentic-perspectives/`). */
export function feedItems(briefs: readonly FeedBrief[], strandPath: string): FeedItem[] {
  return [...briefs]
    .sort((a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : 0))
    .map((brief) => ({ title: brief.title, link: `${strandPath}${brief.id}/`, pubDate: new Date(`${brief.id}T00:00:00Z`), description: brief.summary }));
}

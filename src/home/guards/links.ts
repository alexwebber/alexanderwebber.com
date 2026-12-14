// A list item links only to a page this build publishes (FR-013, FR-014; contracts/guards.md): not
// /cv/ while the CV is unlisted, not /writing/ while Writing isn't live. The caller says what's
// published (the home integration at build start; validate-data for a PR), so the rule stays one
// function over a predicate. Refusals name the list, item and field, never the link.
import type { DataIssue } from '../../shared/storage/index.ts';
import { itemEntry, LISTS, PAGE_FILE, type HomeText } from '../text.ts';

export const UNPUBLISHED_LINK = "points at a page this build doesn't publish";

/** One issue per list item whose `link` the build won't publish. */
export function checkLinks(text: HomeText, published: (path: string) => boolean): DataIssue[] {
  const issues: DataIssue[] = [];
  for (const list of LISTS) {
    for (const item of text[list].items) {
      if (item.link !== undefined && !published(item.link)) {
        issues.push({ file: PAGE_FILE, entry: itemEntry(list, item.id), field: 'link', message: UNPUBLISHED_LINK, severity: 'error' });
      }
    }
  }
  return issues;
}

export interface Published {
  /** The CV is listed (Page.listed), so /cv/ is a page visitors may be sent to. */
  listed: boolean;
  /** Writing has a published piece (spec 005; writingHome().live, wired in T039; false until then). */
  writingLive: boolean;
}

/**
 * The pages a build publishes for the home page's links: the home page itself, Running's pages, /cv/
 * while listed and /writing/ while live. Anything else is refused (scripts/check-links.ts then checks
 * every link in dist/ resolves).
 */
export function publishedPaths({ listed, writingLive }: Published): (path: string) => boolean {
  return (path) => {
    if (path === '/') return true;
    if (path.startsWith('/running/')) return true;
    if (path.startsWith('/cv/')) return listed;
    if (path.startsWith('/writing/')) return writingLive;
    return false;
  };
}

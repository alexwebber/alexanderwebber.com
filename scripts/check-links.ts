// Link check over the built site (specs/003-journey-story/contracts/gate.md §1; FR-015, FR-042,
// research.md R9): every link to a page of this site must lead to a page the build made. It runs in
// the gate after the build, before the privacy scan, so a dead link stops the deploy and the live
// site stays as it was.
//
// - Every `href` in every .html file under dist/ that is a site path (one leading `/`) must resolve
//   to a built file, with any #fragment (and ?query) stripped first: `<path>index.html` for a path
//   ending in `/`, else the file itself.
// - Fragments are checked against element ids only for links to the story page (/running/story/)
//   and the CV page (/cv/, spec 004: its #value-…, #change-…, #theme-…, #role-…, #thread-… and
//   #next-… links), including each page's own `#…` links; elsewhere they're ignored. A missing
//   download (/cv/<file>.pdf) fails as any missing file does.
// - Ignored: external links (https:, http:), mailto:, links into /_astro/ and the /running/api/
//   Worker routes, which aren't files.
// - A link inside a chapter carries `data-chapter-link="<id>"`, and a link inside a CV item sits in
//   an element with `data-cv-item="<kind>:<id>"`, so its message names the chapter or the item
//   instead of quoting the link's text. Paths are printed: they're site addresses, not story text.
// - Outbound links on Writing's pages (dist/writing/; specs/005-writing/contracts/gate.md *Outbound
//   links*, FR-010, SC-004): a link to another site must be a cited source's address in a published
//   brief or a followed source's homepage, read through WritingStore from the data beside dist/
//   (slice 4 adds links in a post's body). The site's own address (the canonical link) isn't another
//   site. A link inside an element with `data-writing-item="<id>"` is named by its item, never its
//   text; the address is printed (public metadata, FR-025). Every other page keeps ignoring external
//   links.
//
//   node scripts/check-links.ts [--dist=<dir>]
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { WritingStore } from '../src/sections/writing/data/store/index.ts';
import { isMain, walk } from './lib/walk.ts';

export interface LinkIssue {
  /** The page holding the link, e.g. dist/running/index.html. */
  file: string;
  /** The link's site path, with its fragment. */
  path: string;
  /** The chapter the link sits in (`data-chapter-link`), if any. */
  chapter?: string;
  /** The CV item the link sits in (`data-cv-item`, as `<kind>:<id>`), if any. */
  cvItem?: string;
  /** The brief item the link sits in (`data-writing-item`), if any. */
  writingItem?: string;
  message: string;
}

/** The site's own origin: a link to it isn't a link to another site. */
export const SITE = 'https://alexanderwebber.com';
/** Writing's pages, under dist/: their outbound links are checked. */
export const WRITING_PAGES = 'writing/';

/** True for an address on another site: a scheme (`https:`, `mailto:` and the rest) or `//host`, other than this site's own. */
export function isOutbound(href: string): boolean {
  if (!/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith('//')) return false;
  return href !== SITE && !href.startsWith(`${SITE}/`);
}

/** The outside addresses Writing's pages may link to: every published brief's cited sources and every followed source's homepage. */
export function writingOutbound(dataRoot: string): Set<string> {
  const data = new WritingStore(dataRoot).load();
  const allowed = new Set<string>();
  if (!data) return allowed;
  for (const brief of data.briefs) for (const source of brief.sources) allowed.add(source.url);
  for (const source of data.sources.sources) allowed.add(source.homepage);
  return allowed;
}

export const STORY_PAGE = '/running/story/';
export const CV_PAGE = '/cv/';
/** Pages whose links' fragments are checked against their element ids. */
const FRAGMENT_PAGES = [STORY_PAGE, CV_PAGE];
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const IGNORED = [/^\/_astro\//, /^\/running\/api\//];
// An opening tag (name, attributes, self-closing slash) or a closing one (its name).
const TAG = /<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
const ATTRIBUTE = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const ID = /\sid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

function attributes(source: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const match of source.matchAll(ATTRIBUTE)) out.set(match[1]!.toLowerCase(), match[2] ?? match[3] ?? match[4] ?? '');
  return out;
}

const decodeEntities = (s: string) =>
  s.replace(/&(amp|quot|#39|apos|lt|gt);/g, (_, e: string) => ({ amp: '&', quot: '"', '#39': "'", apos: "'", lt: '<', gt: '>' })[e]!);

function decodePath(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

/** The built file a site path (no fragment or query) resolves to, relative to dist/. */
function targetFile(path: string): string {
  const rel = decodePath(path).slice(1);
  return path.endsWith('/') ? `${rel}index.html` : rel;
}

/** What a run looked at, for the summary line. */
export interface LinkStats {
  pages: number;
  links: number;
}

export interface CheckLinksOptions {
  /** Where data/writing/ is, for Writing's outbound rule: by default the folder holding dist/. */
  dataRoot?: string;
}

export function checkLinks(distDir: string, stats: LinkStats = { pages: 0, links: 0 }, options: CheckLinksOptions = {}): LinkIssue[] {
  const root = dirname(resolve(distDir));
  const dist = basename(resolve(distDir));
  let outbound: Set<string> | undefined;
  const allowedOutbound = () => (outbound ??= writingOutbound(options.dataRoot ?? root));
  const pages = walk(root, dist).filter((f) => f.endsWith('.html'));
  const exists = new Map<string, boolean>();
  const isFile = (rel: string) => {
    if (!exists.has(rel)) {
      const abs = join(root, dist, rel);
      exists.set(rel, existsSync(abs) && statSync(abs).isFile());
    }
    return exists.get(rel)!;
  };
  const pageIds = new Map<string, Set<string>>();
  const idsOf = (sitePath: string) => {
    if (!pageIds.has(sitePath)) {
      const file = join(root, dist, targetFile(sitePath));
      const html = existsSync(file) ? readFileSync(file, 'utf8') : '';
      pageIds.set(sitePath, new Set([...html.matchAll(ID)].map((m) => decodeEntities(m[1] ?? m[2] ?? m[3] ?? ''))));
    }
    return pageIds.get(sitePath)!;
  };
  const fragmentPageOf = new Map(FRAGMENT_PAGES.map((p) => [`${dist}/${targetFile(p)}`, p]));

  const issues: LinkIssue[] = [];
  stats.pages = pages.length;
  for (const page of pages) {
    const html = readFileSync(join(root, page), 'utf8');
    // The open elements that carry a CV or brief item, so a link's message can name the item it sits in.
    const open: { name: string; cvItem?: string; writingItem?: string }[] = [];
    const writingPage = page.startsWith(`${dist}/${WRITING_PAGES}`);
    for (const match of html.matchAll(TAG)) {
      if (match[1]) {
        const at = open.map((o) => o.name).lastIndexOf(match[1].toLowerCase());
        if (at !== -1) open.splice(at);
        continue;
      }
      const name = match[2]!.toLowerCase();
      const attrs = attributes(match[3] ?? '');
      if (!VOID.has(name) && !match[4]) open.push({ name, cvItem: attrs.get('data-cv-item'), writingItem: attrs.get('data-writing-item') });
      const raw = attrs.get('href');
      if (raw === undefined) continue;
      let href = decodeEntities(raw.trim());
      if (writingPage && isOutbound(href)) {
        if (!allowedOutbound().has(href)) {
          const writingItem = [...open].reverse().find((o) => o.writingItem)?.writingItem;
          issues.push({
            file: page,
            path: href,
            ...(writingItem ? { writingItem } : {}),
            message: `${writingItem ? `item "${writingItem}" ` : ''}links outside the site to ${href}, which isn't a cited source of a published brief or a followed source's homepage (FR-010)`,
          });
        }
        continue;
      }
      // A fragment page's own #… links are links to that page.
      const ownPage = fragmentPageOf.get(page);
      if (href.startsWith('#') && ownPage) href = `${ownPage}${href}`;
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      if (IGNORED.some((pattern) => pattern.test(href))) continue;
      stats.links++;

      const hashAt = href.indexOf('#');
      const fragment = hashAt >= 0 ? href.slice(hashAt + 1) : '';
      const path = (hashAt >= 0 ? href.slice(0, hashAt) : href).replace(/\?.*$/, '');
      const chapter = attrs.get('data-chapter-link');
      const cvItem = [...open].reverse().find((o) => o.cvItem)?.cvItem;
      const shown = fragment ? `${path}#${fragment}` : path;
      const where = chapter ? `chapter "${chapter}" ` : cvItem ? `${cvItem.replace(':', ' "')}" ` : '';
      const report = () =>
        issues.push({
          file: page,
          path: shown,
          ...(chapter ? { chapter } : {}),
          ...(cvItem ? { cvItem } : {}),
          message: `${where}links to ${shown}, which the build didn't make`,
        });

      if (!isFile(targetFile(path))) report();
      else if (FRAGMENT_PAGES.includes(path) && fragment && !idsOf(path).has(decodePath(fragment))) report();
    }
  }
  return issues;
}

if (isMain(import.meta.url)) {
  const distArg = process.argv.find((a) => a.startsWith('--dist='))?.slice('--dist='.length);
  const distDir = resolve(distArg ?? join(import.meta.dirname, '..', 'dist'));
  if (!existsSync(distDir)) {
    console.error(`error: ${distDir} doesn't exist: build the site first`);
    process.exit(1);
  }
  const stats = { pages: 0, links: 0 };
  const issues = checkLinks(distDir, stats);
  for (const issue of issues) console.error(`error: ${issue.file}: ${issue.message}`);
  console.log(`check-links: ${basename(distDir)}/: ${stats.pages} page(s), ${stats.links} site link(s), ${issues.length} issue(s)`);
  if (issues.length > 0) process.exit(1);
}

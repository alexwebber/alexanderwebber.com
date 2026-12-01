// The unlisted switch (T098; research.md R14; contracts/routes.md *Unlisted*; FR-004): one setting,
// Page.listed in data/cv/page.yaml. While it's false (and it is until the owner wants the page public,
// T118): the page carries noindex (CvPage.astro), the sitemap leaves out /cv/ and its PDFs (the filter
// below, in astro.config.mjs), the built _headers tells search engines not to index the PDFs, and no
// menu or landing page links to it. `listed: true` reverses the first three; "CV" joins the top-level
// navigation in the PR that sets it.
//
// Cloudflare applies a _headers file at the root of the assets directory to responses served straight
// from assets, which the PDFs are (only /running/api/* runs the Worker first), and doesn't serve the
// file itself (developers.cloudflare.com/workers/static-assets/headers/, read 2026-12-01; DECISIONS.md).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { cvExists } from './data/store/index.ts';

export interface CvSettings {
  /** data/cv/page.yaml exists, so /cv/ is built. */
  exists: boolean;
  /** Page.listed is true. False when there's no CV, or the setting can't be read (unlisted is the safe side). */
  listed: boolean;
}

/**
 * The CV's settings, read from files while the config loads, before the store loads anything. A
 * page.yaml the store will refuse reads as unlisted here; the build's first hook stops it anyway.
 */
export function cvSettings(root: string = process.cwd()): CvSettings {
  if (!cvExists(root)) return { exists: false, listed: false };
  try {
    const page = parse(readFileSync(join(root, 'data/cv/page.yaml'), 'utf8')) as { listed?: unknown } | null;
    return { exists: true, listed: page?.listed === true };
  } catch {
    return { exists: true, listed: false };
  }
}

/** The sitemap's filter: every page, except /cv/ and anything under it while the CV is unlisted. */
export function cvSitemapFilter(listed: boolean): (page: string) => boolean {
  return (page) => listed || !/^\/cv\//.test(new URL(page, 'https://alexanderwebber.com').pathname);
}

/**
 * The block the build appends to dist/_headers while the CV is unlisted; empty when listed. The PDFs
 * (FR-004), and the share image too: its only words are the page's title (the graduation review).
 */
export function unlistedHeaders(listed: boolean): string {
  if (listed) return '';
  return [
    '# The CV is unlisted (spec 004 FR-004; src/sections/cv/unlisted.ts): its PDFs and share image are not to be indexed.',
    '/cv/*.pdf',
    '  X-Robots-Tag: noindex',
    '/og/cv.png',
    '  X-Robots-Tag: noindex',
    '',
  ].join('\n');
}

/** Appends the block to <dist>/_headers, creating it if absent and keeping what the build copied from public/. */
export function writeUnlistedHeaders(dist: string, listed: boolean): void {
  const block = unlistedHeaders(listed);
  if (!block) return;
  const file = join(dist, '_headers');
  const before = existsSync(file) ? readFileSync(file, 'utf8') : '';
  writeFileSync(file, before === '' ? block : `${before.replace(/\n*$/, '\n')}\n${block}`);
}

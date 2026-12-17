// The home page's Astro integration (specs/006-home-page/contracts/guards.md, routes.md).
//
// The switch (T028; decision 8, 14 Dec; research.md R2 as amended): while the config loads, it injects
// `/` and `/og/site.png` from src/home/routes/: the stub's files (stub.astro, stub-card.ts, today's page
// and card, moved unchanged) while the CV is unlisted or absent, the new page's (index.astro, card.ts)
// once data/cv/page.yaml says `listed: true`. An unlisted build never imports the new page, so the
// stub's HTML and CSS stay byte for byte as they were (Astro ships the styles of every component a page
// imports, rendered or not).
//
// The build's first hook, when the CV is listed, loads data/home/page.yaml (none: the build stops, as
// the new page can't render without its words), then refuses: job-seeking phrases (FR-018) and private
// terms (FR-016) in any field, a list item's link to a page this build won't publish (FR-013, FR-014),
// and a private term or job-seeking phrase in the share image's words (the CV's name and headline). A
// refusal stops the build before Astro empties dist/, so the last good build stays (the astro tips).
// With no private-terms list, a build that will be deployed (PRIVATE_TERMS_REQUIRED, set by the gate
// action) fails and any other warns. While the CV is unlisted it does nothing: the stub is served, and
// validate-data checks the file on every PR.
//
// Messages name the file, list, item and field, never the text or the term.
//
// The site's menu (spec 007, research.md R4): the same config step reads the CV's `listed` and Writing's
// `live` and provides the build's menu to every page as the virtual module `virtual:site-menu`
// (site-menu.ts), which Base.astro renders in the header.
import type { AstroIntegration } from 'astro';
import { findPrivateTerms, NO_LIST, NO_LIST_WARNING, privateTermsRequired, readPrivateTerms } from '../shared/privacy/private-terms.ts';
import { DataValidationError, type DataIssue } from '../shared/storage/index.ts';
import { cvHomeSettings } from '../sections/cv/home/settings.ts';
import { writingHome } from '../sections/writing/home/state.ts';
import { checkHomeText, HOLDS_PRIVATE_TERM, LOOKING_FOR_WORK, saysLookingForWork } from './guards/job-seeking.ts';
import { checkLinks, publishedPaths } from './guards/links.ts';
import { siteMenuPlugin } from './site-menu.ts';
import { loadHomeText, PAGE_FILE } from './text.ts';

export const NO_TEXT = "is missing: the CV is listed, and the new home page can't render without its words";

/** The private terms, or undefined (warned) when there's no list and this build won't be deployed. Throws when one is required. */
export function privateTermsForBuild(env: Readonly<Record<string, string | undefined>>, warn: (message: string) => void): readonly string[] | undefined {
  const list = readPrivateTerms(env);
  if (list) return list.terms;
  if (privateTermsRequired(env)) throw new Error(NO_LIST);
  warn(NO_LIST_WARNING);
  return undefined;
}

/**
 * The build's first check over `root`. Does nothing while the CV is unlisted; when listed, throws a
 * DataValidationError naming every refusal, or an Error when the text or a required list is missing.
 */
export function checkHomeBuild(root: string, warn: (message: string) => void, env: Readonly<Record<string, string | undefined>> = process.env): void {
  const cv = cvHomeSettings(root);
  if (!cv.listed) return;
  const terms = privateTermsForBuild(env, warn);
  const text = loadHomeText(root);
  if (!text) throw new DataValidationError([{ file: PAGE_FILE, entry: '', field: '', message: NO_TEXT, severity: 'error' }]);
  // Writing's state (T039): the same writingHome() the page's header and door read, over the same files.
  const writingLive = writingHome(root).live;
  const issues: DataIssue[] = [...checkHomeText(text, terms), ...checkLinks(text, publishedPaths({ listed: cv.listed, writingLive }))];
  for (const { field, value } of cv.shareText) {
    const at = { file: 'data/cv/page.yaml', entry: 'the home share image', field, severity: 'error' as const };
    if (saysLookingForWork(value)) issues.push({ ...at, message: LOOKING_FOR_WORK });
    if (terms && findPrivateTerms(value, terms).length > 0) issues.push({ ...at, message: HOLDS_PRIVATE_TERM });
  }
  if (issues.length > 0) throw new DataValidationError(issues);
}

/** The entrypoints the switch injects at `/` and `/og/site.png`: the new page's once listed, else the stub's. */
export function homeRoutes(listed: boolean): { pattern: '/' | '/og/site.png'; entrypoint: string }[] {
  return [
    { pattern: '/', entrypoint: listed ? './src/home/routes/index.astro' : './src/home/routes/stub.astro' },
    { pattern: '/og/site.png', entrypoint: listed ? './src/home/routes/card.ts' : './src/home/routes/stub-card.ts' },
  ];
}

export default function home(): AstroIntegration {
  return {
    name: 'alexanderwebber:home',
    hooks: {
      'astro:config:setup': ({ injectRoute, updateConfig }) => {
        const cvListed = cvHomeSettings().listed;
        for (const route of homeRoutes(cvListed)) injectRoute(route);
        // The site's menu on every page (spec 007 T005; research.md R4): Base imports virtual:site-menu.
        updateConfig({ vite: { plugins: [siteMenuPlugin({ cvListed, writingLive: writingHome().live })] } });
      },
      'astro:build:start': ({ logger }) => {
        checkHomeBuild(process.cwd(), (message) => logger.warn(message));
      },
    },
  };
}

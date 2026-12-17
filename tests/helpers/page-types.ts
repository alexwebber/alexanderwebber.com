// Every page type the site's header covers (spec 007 T027, T028; quickstart.md §3): home, the CV, each
// Running area, a run, a year, a race, a story chapter, the 404 and a Writing-live preview. Each type
// finds its pages from the built site and the repository's data, never a pinned list: the Running
// areas from the landing page's tab row, a run and a year from Training's links, a race page where one
// is built (else the test-only race preview), the Writing preview's pages from its own files.
//
// Each type says what its header and row should hold (data-model.md *Current location*): the menu
// (`siteMenu()` over the repo's flags, so CV shows only while listed and Writing only while live; the
// Writing preview's own Writing-live menu, store.ts's previewMenu), the menu href of the page's
// section, and the section row with the tab it marks. Shared by tests/e2e/site-menu.spec.ts and the axe
// sweep in tests/a11y/shell.spec.ts.
import { expect, type Page } from '@playwright/test';
import { siteMenu } from '../../src/home/site-menu.ts';
import { cvHomeSettings } from '../../src/sections/cv/home/settings.ts';
import { loadWriting } from '../../src/sections/writing/data/writing.ts';
import { writingHome } from '../../src/sections/writing/home/state.ts';
import { briefPath, listPath, strandPath } from '../../src/sections/writing/paths.ts';
import type { NavItem } from '../../src/shared/layout/nav.ts';
import { previewMenu, previewPaths, previewStore } from '../fixtures/writing-preview/store.ts';

/** The build's menu: siteMenu() over the repository's own flags, as the home integration computes them. */
export const REAL_MENU: readonly NavItem[] = siteMenu({ cvListed: cvHomeSettings().listed, writingLive: writingHome().live });

/** A row's mark on a page: the tab's href, and `page` (its own page) or `true` (a page under it). */
export type RowMark = readonly [href: string, mark: 'page' | 'true'];

export interface PageType {
  name: string;
  /** The type's pages, found from the built site and the data. */
  paths(page: Page): Promise<string[]>;
  /** The status the page answers with: 404 for the "page not found" page. */
  status: 200 | 404;
  /** The menu the page's header holds. */
  menu: readonly NavItem[];
  /** The menu href of the page's section (Base's `section`), marked `true` unless it is the page itself. */
  section?: string;
  /** The page's section row and the tab it marks, or none. */
  row?: { label: 'Running' | 'Writing'; mark(path: string): RowMark | undefined };
}

export async function open(page: Page, path: string, status: number = 200): Promise<void> {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(status);
}

/** The first link in `main` on `path` whose href matches `pattern`, if any. */
async function firstLink(page: Page, path: string, pattern: RegExp): Promise<string | undefined> {
  await open(page, path);
  const hrefs = await page.getByRole('main').getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
  return hrefs.find((href) => pattern.test(href));
}

/** Running's areas, from the landing page's tab row (a new area is covered by itself). */
export async function runningAreas(page: Page): Promise<string[]> {
  await open(page, '/running/');
  const hrefs = await page.getByRole('main').getByRole('navigation', { name: 'Running', exact: true }).getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')!));
  expect(hrefs.length).toBeGreaterThan(4);
  return hrefs;
}

const running = (mark: (path: string) => RowMark | undefined): PageType['row'] => ({ label: 'Running', mark });
const under = (area: string) => running(() => [area, 'true']);
const only = (path: string | undefined) => (path ? [path] : []);

const WRITING_STATE = 'typical';
const writingPaths = previewPaths(WRITING_STATE);
const writingView = loadWriting(previewStore(WRITING_STATE))!;
const writingList = listPath(writingPaths);
const writingIntro = strandPath(writingPaths);
const writingBrief = briefPath(writingPaths, writingView.briefs[0]!.brief.id);

export const PAGE_TYPES: readonly PageType[] = [
  { name: 'home', paths: async () => ['/'], status: 200, menu: REAL_MENU },
  { name: 'the CV', paths: async () => ['/cv/'], status: 200, menu: REAL_MENU, section: '/cv/' },
  { name: 'each Running area', paths: runningAreas, status: 200, menu: REAL_MENU, section: '/running/', row: running((path) => [path, 'page']) },
  {
    name: 'a run',
    paths: async (page) => only(await firstLink(page, '/running/training/', /^\/running\/runs\/[^/]+\/$/)),
    status: 200,
    menu: REAL_MENU,
    section: '/running/',
    row: under('/running/training/'),
  },
  {
    name: 'a year',
    paths: async (page) => only(await firstLink(page, '/running/training/', /^\/running\/training\/\d{4}\/$/)),
    status: 200,
    menu: REAL_MENU,
    section: '/running/',
    row: under('/running/training/'),
  },
  {
    // A race page where one is built from the data; otherwise the test-only race preview.
    name: 'a race',
    paths: async (page) => [(await firstLink(page, '/running/races/', /^\/running\/races\/[^/]+\/$/)) ?? '/race-preview/riverside-half-2026/'],
    status: 200,
    menu: REAL_MENU,
    section: '/running/',
    row: under('/running/races/'),
  },
  { name: 'a story chapter', paths: async () => ['/story-preview/four-chapters/'], status: 200, menu: REAL_MENU, section: '/running/', row: under('/running/story/') },
  { name: 'the 404', paths: async () => ['/no-such-page/'], status: 404, menu: REAL_MENU },
  {
    name: 'the Writing-live preview',
    paths: async () => [writingList, writingIntro, writingBrief],
    status: 200,
    menu: previewMenu(WRITING_STATE),
    section: writingList,
    row: { label: 'Writing', mark: (path) => (path === writingList ? [writingList, 'page'] : path === writingIntro ? [writingIntro, 'page'] : [writingIntro, 'true']) },
  },
];

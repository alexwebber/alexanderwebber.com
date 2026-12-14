// Share images (T075, FR-072): 1200 x 630 PNGs from satori + sharp, at build time.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { OG_HEIGHT, OG_WIDTH, PROFESSIONAL_OG_COLOURS, cardTree, ogEndpoint, ogPath, renderOgPng } from '../../src/shared/og/render.ts';
import { homeCard, homeCardEndpoint } from '../../src/home/card.ts';
import { PREVIEW_STATES as HOME_PREVIEW_STATES, previewHome } from '../fixtures/home-preview/store.ts';
import { RUNNING_OG_COLOURS } from '../../src/sections/running/og/colours.ts';
import { storyCard } from '../../src/sections/running/og/story.png.ts';
import { lorem } from '../helpers/journey.ts';
import { loadCv } from '../../src/sections/cv/data/cv.ts';
import { CV_OG_COLOURS, LAYOUT, cardStrips, cvCardTree, cvOgEndpoint, renderCvOgPng, rowHeight, titleSize } from '../../src/sections/cv/og/card.ts';
import { PREVIEW_STATES, previewStore, type PreviewState } from '../fixtures/cv-preview/store.ts';
import { loadWriting } from '../../src/sections/writing/data/writing.ts';
import { weekText } from '../../src/sections/writing/domain/weeks.ts';
import { MAX_HEADLINES, WRITING_OG_COLOURS, briefCard, pageCard, renderWritingOgPng, writingCardTree, writingOgEndpoint } from '../../src/sections/writing/og/card.ts';
import { WRITING_PATHS, briefImage, listImage, strandImage } from '../../src/sections/writing/paths.ts';
import { PREVIEW_STATES as WRITING_PREVIEW_STATES, previewStore as writingPreviewStore, type PreviewState as WritingPreviewState } from '../fixtures/writing-preview/store.ts';

const texts = (node: unknown): string[] => {
  if (typeof node === 'string') return [node];
  const children = (node as { props: { children?: unknown } }).props.children;
  return (Array.isArray(children) ? children : [children]).filter((c) => c !== undefined).flatMap(texts);
};

describe('renderOgPng', () => {
  it('renders a 1200 x 630 PNG', async () => {
    const png = await renderOgPng({ eyebrow: 'Running', title: 'Goals', subtitle: 'Sub-3:30 at Brighton' });
    expect(png.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const meta = await sharp(png).metadata();
    expect([meta.width, meta.height]).toEqual([OG_WIDTH, OG_HEIGHT]);
  });
});

describe('cardTree', () => {
  it('carries every line of the card, including data attribution', () => {
    const tree = cardTree({ eyebrow: 'Running', title: 'Health', subtitle: 'VO2 max and weight', attribution: 'Source: Garmin' });
    expect(texts(tree)).toEqual(['Running', 'Health', 'VO2 max and weight', 'alexanderwebber.com', 'Source: Garmin']);
  });

  it('leaves out lines that are not given', () => {
    expect(texts(cardTree({ title: 'Alexander Webber' }))).toEqual(['Alexander Webber', 'alexanderwebber.com']);
  });
});

describe('ogEndpoint', () => {
  it('serves image/png', async () => {
    const response = (await ogEndpoint(() => ({ title: 'T' }))({} as never)) as Response;
    expect(response.headers.get('Content-Type')).toBe('image/png');
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(1000);
  });
});

describe('ogPath', () => {
  it.each([
    ['/', '/og/site.png'],
    ['/running/', '/og/running.png'],
    ['/running/goals/', '/og/running-goals.png'],
    ['/running/fundraising/', '/og/running-fundraising.png'],
    ['/running/races/brighton-2027/', '/og/running-races-brighton-2027.png'],
  ])('%s -> %s', (page, image) => {
    expect(ogPath(page)).toBe(image);
  });
});

// The story page's share image (spec 003 T045, FR-075, SC-012): the "Running" label, the approved
// share_text and the site name, nothing else, so no figure can reach it.
describe('story share image', () => {
  it('is /og/running-story.png for /running/story/', () => {
    expect(ogPath('/running/story/')).toBe('/og/running-story.png');
  });

  it('carries the Running label, the share text and the site name only, with no digit and no attribution', () => {
    const shareText = lorem(12, 5);
    const card = storyCard({ share_text: shareText });
    expect(texts(cardTree(card))).toEqual(['Running', shareText, 'alexanderwebber.com']);
    expect(card.attribution).toBeUndefined();
    expect(card.colours).toBe(RUNNING_OG_COLOURS);
    expect(texts(cardTree(card)).join(' ')).not.toMatch(/\d/);
  });

  it('renders a 1200 x 630 PNG of made-up share text', async () => {
    const meta = await sharp(await renderOgPng(storyCard({ share_text: lorem(12, 14) }))).metadata();
    expect([meta.width, meta.height]).toEqual([OG_WIDTH, OG_HEIGHT]);
  });
});

// The CV's share image (spec 004 T097; research.md R12; FR-005): the approved title and the overview's
// strips, in the section's light palette, no other words; drawn by the section, not the shared card.
describe('CV share image', () => {
  const cv = (state: PreviewState) => loadCv(previewStore(state))!;

  it('is /og/cv.png for /cv/', () => {
    expect(ogPath('/cv/')).toBe('/og/cv.png');
  });

  it("uses the page's light colours as the professional theme and styles/cv.css have them", () => {
    const lightOf = (file: string, theme: string) => {
      const css = readFileSync(file, 'utf8');
      return css.slice(css.indexOf(`.${theme} {`), css.indexOf('@media (prefers-color-scheme: dark)'));
    };
    const light = lightOf('src/shared/design/professional.css', 'theme-professional') + lightOf('src/sections/cv/styles/cv.css', 'theme-cv');
    const token = (name: string) => light.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))?.[1];
    expect(CV_OG_COLOURS.page).toBe(token('color-page'));
    expect(CV_OG_COLOURS.text).toBe(token('color-text'));
    expect(CV_OG_COLOURS.accent).toBe(token('color-accent'));
    expect(CV_OG_COLOURS.role).toBe(token('cv-role'));
    for (const [lane, hex] of Object.entries(CV_OG_COLOURS.lanes)) expect(hex, lane).toBe(token(`cv-${lane}`));
  });

  it.each(PREVIEW_STATES)('%s: one strip per theme in its lane colour, then the roles', (state) => {
    const view = cv(state);
    const strips = cardStrips(view);
    const themes = view.timeline.themes.map(({ theme }) => CV_OG_COLOURS.lanes[theme.colour]);
    expect(strips.map((s) => s.colour)).toEqual(view.timeline.roles.length > 0 ? [...themes, CV_OG_COLOURS.role] : themes);
  });

  it.each(PREVIEW_STATES)('%s: carries the title and no other words', (state) => {
    const view = cv(state);
    expect(texts(cvCardTree(view.page.title, cardStrips(view)))).toEqual([view.page.title]);
  });

  it.each(PREVIEW_STATES)('%s: the strips fit under a two-line title, rows no taller than the cap', (state) => {
    const view = cv(state);
    const strips = cardStrips(view);
    const row = rowHeight(strips, view.page.title);
    const rows = strips.reduce((n, { strip }) => n + Math.max(strip.rows, 1), 0) + LAYOUT.stripGap * (strips.length - 1);
    const room = OG_HEIGHT - LAYOUT.bar - LAYOUT.padTop - LAYOUT.padBottom - LAYOUT.titleGap - titleSize(view.page.title) * 1.12 * LAYOUT.titleLines;
    expect(row).toBeLessThanOrEqual(LAYOUT.maxRow);
    expect(row * rows).toBeLessThanOrEqual(room + 0.01);
  });

  it.each(['typical', 'stress'] as const)('%s: renders a 1200 x 630 PNG', async (state) => {
    const png = await renderCvOgPng(cv(state));
    const meta = await sharp(png).metadata();
    expect([meta.width, meta.height]).toEqual([OG_WIDTH, OG_HEIGHT]);
  });

  it('refuses to build with no CV, saying where', async () => {
    await expect(cvOgEndpoint(() => undefined, '/og/cv.png')({} as never)).rejects.toThrow(/^\/og\/cv\.png was built with no CV/);
  });
});

// Writing's share images (spec 005 T038; contracts/routes.md; FR-005, US1 scenario 3): the list's and
// the intro's carry the page's title, a brief's its title, its week in words and up to five headlines,
// and no other words, in the section's light colours (styles/writing.css), at 1200 x 630.
describe('Writing share images', () => {
  const view = (state: WritingPreviewState) => loadWriting(writingPreviewStore(state))!;

  it('are named as contracts/routes.md says', () => {
    expect(ogPath('/writing/')).toBe(listImage(WRITING_PATHS));
    expect(ogPath('/writing/agentic-perspectives/')).toBe(strandImage(WRITING_PATHS));
    expect(briefImage(WRITING_PATHS, '2026-12-11')).toBe('/og/writing-brief-2026-12-11.png');
  });

  it("use the page's light colours as the professional theme has them", () => {
    const css = readFileSync('src/shared/design/professional.css', 'utf8');
    const light = css.slice(css.indexOf('.theme-professional {'), css.indexOf('@media (prefers-color-scheme: dark)'));
    const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`).exec(light)?.[1];
    expect(WRITING_OG_COLOURS.page).toBe(token('color-page'));
    expect(WRITING_OG_COLOURS.text).toBe(token('color-text'));
    expect(WRITING_OG_COLOURS.secondary).toBe(token('color-text-secondary'));
    expect(WRITING_OG_COLOURS.accent).toBe(token('color-accent'));
  });

  it('a page card carries its title and no other words', () => {
    expect(texts(writingCardTree(pageCard('Agentic Perspectives')))).toEqual(['Agentic Perspectives']);
  });

  it.each(WRITING_PREVIEW_STATES)("%s: each brief's card carries its title, week and headlines, nothing else", (state) => {
    for (const { brief } of view(state).briefs) {
      expect(texts(writingCardTree(briefCard(brief)))).toEqual([brief.title, weekText(brief.week), ...brief.items.map((i) => i.headline)]);
    }
  });

  it('shows at most five headlines', () => {
    const brief = view('typical').briefs[0]!.brief;
    const items = Array.from({ length: 7 }, (_, n) => ({ ...brief.items[0]!, headline: `A made-up headline ${n}` }));
    expect(briefCard({ ...brief, items } as never).headlines).toHaveLength(MAX_HEADLINES);
  });

  it.each(['typical', 'stress'] as const)("%s: the latest brief's card renders a 1200 x 630 PNG", async (state) => {
    const meta = await sharp(await renderWritingOgPng(briefCard(view(state).briefs[0]!.brief))).metadata();
    expect([meta.width, meta.height]).toEqual([OG_WIDTH, OG_HEIGHT]);
  });

  it('refuses to build with no Writing, saying where', async () => {
    await expect(writingOgEndpoint(() => undefined, '/og/writing.png')({} as never)).rejects.toThrow(/^\/og\/writing\.png was built with no Writing/);
  });
});

// The new home page's card (spec 006 T026; research.md R9; contracts/routes.md *The new card*): the
// shared card with the display face and the professional colours, the name and the CV's headline only.
describe("the home page's share image", () => {
  const hero = { name: 'Ada Example', headline: 'A made-up headline for a made-up person' };

  /** The style of the node whose only child is `text`. */
  const styleOf = (node: unknown, text: string): Record<string, unknown> | undefined => {
    if (typeof node === 'string') return undefined;
    const { style, children } = (node as { props: { style?: Record<string, unknown>; children?: unknown } }).props;
    if (children === text) return style;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = child === undefined ? undefined : styleOf(child, text);
      if (found) return found;
    }
    return undefined;
  };

  it('draws the title in the display face only when asked, so every other card is unchanged', () => {
    expect(styleOf(cardTree({ title: 'Made-up title' }), 'Made-up title')).not.toHaveProperty('fontFamily');
    expect(styleOf(cardTree({ title: 'Made-up title', font: 'display' }), 'Made-up title')?.fontFamily).toBe('Space Grotesk');
    expect(styleOf(cardTree({ title: 'T', subtitle: 'Made-up subtitle', font: 'display' }), 'Made-up subtitle')).not.toHaveProperty('fontFamily');
  });

  it("uses the professional theme's light colours", () => {
    const css = readFileSync('src/shared/design/professional.css', 'utf8');
    const light = css.slice(css.indexOf('.theme-professional {'), css.indexOf('@media (prefers-color-scheme: dark)'));
    const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`).exec(light)?.[1];
    expect(PROFESSIONAL_OG_COLOURS).toEqual({ background: token('color-page'), text: token('color-text'), muted: token('color-text-secondary'), accent: token('color-accent') });
  });

  it("carries the name and the CV's headline, then the site name, nothing else", () => {
    const card = homeCard(hero);
    expect(texts(cardTree(card))).toEqual([hero.name, hero.headline, 'alexanderwebber.com']);
    expect(card).toMatchObject({ font: 'display', colours: PROFESSIONAL_OG_COLOURS });
  });

  it.each(HOME_PREVIEW_STATES)("%s: the card is the CV preview's name and headline", (state) => {
    const { hero: previewHero } = previewHome(state);
    expect(texts(cardTree(homeCard(previewHero)))).toEqual([previewHero.name, previewHero.headline, 'alexanderwebber.com']);
  });

  it('renders a 1200 x 630 PNG in the display face, and a different one from the Inter card', async () => {
    const display = await renderOgPng(homeCard(hero));
    const meta = await sharp(display).metadata();
    expect([meta.width, meta.height]).toEqual([OG_WIDTH, OG_HEIGHT]);
    const inter = await renderOgPng({ ...homeCard(hero), font: undefined } as never);
    expect(display.equals(inter)).toBe(false);
  });

  it('refuses to build with no CV', async () => {
    await expect(homeCardEndpoint(() => undefined)({} as never)).rejects.toThrow(/^\/og\/site\.png: no CV/);
  });
});

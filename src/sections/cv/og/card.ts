// The CV's share image (T097; research.md R12; FR-005): the approved page title and the overview's
// strips (each theme's changes, then the roles, packed as on the phone overview by domain/pack.ts),
// in the section's light palette, with no other words, not even the site name. A share card for the
// CV shows the timeline; the strips read at thumbnail size, the full swimlanes don't.
//
// The CV draws its own card rather than going through the shared ogEndpoint: that card is words only,
// in Inter, and the plan keeps src/shared unchanged for this feature (plan.md *Structure Decision*).
// It renders the same way (satori lays the card out as SVG, sharp rasterises it to a 1200 x 630 PNG,
// at build time only) at the shared size, with Space Grotesk 700 from its @fontsource package's WOFF
// (satori can't read WOFF2).
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import type { APIRoute } from 'astro';
import satori from 'satori';
import sharp from 'sharp';
import { OG_HEIGHT, OG_WIDTH } from '../../../shared/og/render.ts';
import type { CvView, Strip } from '../data/cv.ts';

/** The page's light colours (src/shared/design/professional.css, then styles/cv.css's lanes and role), checked against them by tests/unit/og.test.ts. */
export const CV_OG_COLOURS = {
  page: '#f6f7f9',
  text: '#171b22',
  accent: '#0f6b6b',
  role: '#2b3340',
  lanes: {
    'lane-1': '#0e7c86',
    'lane-2': '#b06d00',
    'lane-3': '#cf4636',
    'lane-4': '#7a4fb5',
    'lane-5': '#2c4fd1',
    'lane-6': '#b83b78',
    'lane-7': '#4d7a1c',
    'lane-8': '#7a6142',
  } as Record<string, string>,
};

// Resolved as Node resolves a package from the repo root (builds run there), walking up to the nearest
// node_modules: a drill's scratch copy of the site has none of its own (tests/helpers/scratch-site.ts).
const FONT = '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff';

/** The layout's fixed measures, in pixels of the 1200 x 630 card. */
export const LAYOUT = {
  bar: 16,
  padX: 80,
  padTop: 52,
  padBottom: 56,
  titleGap: 36,
  /** Room the title takes: up to two lines. */
  titleLines: 2,
  /** The tallest a strip row gets, and the least before strips stop being drawn row by row. */
  maxRow: 18,
  /** Space between two strips, in rows. */
  stripGap: 1.25,
};

export interface OgStrip {
  colour: string;
  strip: Strip;
}

/** The strips the card draws, in the overview's order: each theme's, then the roles' (when any). */
export function cardStrips(cv: Pick<CvView, 'timeline'>): OgStrip[] {
  const { themes, roles, rolesStrip } = cv.timeline;
  const strips = themes.map(({ theme, strip }) => ({ colour: CV_OG_COLOURS.lanes[theme.colour] ?? CV_OG_COLOURS.role, strip }));
  if (roles.length > 0) strips.push({ colour: CV_OG_COLOURS.role, strip: rolesStrip });
  return strips;
}

export const titleSize = (title: string): number => (title.length > 34 ? 60 : 72);

/** The height of one packed row, so every strip fits the room under the title. */
export function rowHeight(strips: OgStrip[], title: string): number {
  const titleHeight = titleSize(title) * 1.12 * LAYOUT.titleLines;
  const room = OG_HEIGHT - LAYOUT.bar - LAYOUT.padTop - LAYOUT.padBottom - titleHeight - LAYOUT.titleGap;
  const rows = strips.reduce((sum, { strip }) => sum + Math.max(strip.rows, 1), 0) + LAYOUT.stripGap * Math.max(strips.length - 1, 0);
  return Math.min(LAYOUT.maxRow, room / Math.max(rows, 1));
}

// Satori takes React-style element objects; no JSX or React is needed to build them.
export interface Node {
  type: string;
  props: { style?: Record<string, string | number>; children?: (Node | string)[] | Node | string };
}

const h = (style: Node['props']['style'], children: Node['props']['children'] = []): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});

const px = (v: number) => Number(v.toFixed(2));

/** One strip as positioned marks: a period is a rounded bar, a point a dot, a rough point a ring. */
function stripNode({ colour, strip }: OgStrip, width: number, row: number): Node {
  const thick = row * 0.6;
  const dot = row * 0.7;
  const marks = strip.marks.map((mark) => {
    const top = mark.row * row + row / 2;
    if (!mark.point) {
      return h({ position: 'absolute', left: px(mark.from * width), top: px(top - thick / 2), width: px((mark.to - mark.from) * width), height: px(thick), backgroundColor: colour, borderRadius: px(thick / 2) });
    }
    const middle = ((mark.x0 + mark.x1) / 2) * width;
    // Content-box: a ring's border adds to its width. Its outside is a little wider than a dot, which a
    // thin ring needs to read as the same size (looked at in the rendered PNG); a radius past half the
    // width keeps both round.
    const border = mark.rough ? px(dot * 0.22) : 0;
    const size = mark.rough ? px(dot * 0.7) : px(dot);
    const outer = size + 2 * border;
    const fill: Record<string, string> = mark.rough ? { backgroundColor: CV_OG_COLOURS.page, border: `${border}px solid ${colour}` } : { backgroundColor: colour };
    return h({ position: 'absolute', left: px(middle - outer / 2), top: px(top - outer / 2), width: size, height: size, borderRadius: px(outer), ...fill });
  });
  return h({ position: 'relative', width, height: px(Math.max(strip.rows, 1) * row) }, marks);
}

/** The card: the accent bar, the title, then the strips; no other words. */
export function cvCardTree(title: string, strips: OgStrip[]): Node {
  const c = CV_OG_COLOURS;
  const width = OG_WIDTH - 2 * LAYOUT.padX;
  const row = rowHeight(strips, title);
  const gap = px(row * LAYOUT.stripGap);
  // Satori sizes boxes content-box, so the sized root carries no padding: the accent bar and the
  // padded body are children that share its height (share-images tips).
  return h({ width: '100%', height: '100%', flexDirection: 'column', backgroundColor: c.page, fontFamily: 'Space Grotesk' }, [
    h({ height: LAYOUT.bar, backgroundColor: c.accent }),
    h({ flexGrow: 1, flexDirection: 'column', padding: `${LAYOUT.padTop}px ${LAYOUT.padX}px ${LAYOUT.padBottom}px` }, [
      h({ fontSize: titleSize(title), fontWeight: 700, lineHeight: 1.12, color: c.text, marginBottom: LAYOUT.titleGap }, title),
      // Rows are sized for a two-line title; under a one-line title the strips sit in the middle of the room left.
      h({ flexGrow: 1, flexDirection: 'column', justifyContent: 'center', gap }, strips.map((s) => stripNode(s, width, row))),
    ]),
  ]);
}

let font: Promise<Buffer> | undefined;

/** The card as PNG bytes. Satori draws text as paths, so sharp needs no fonts. */
export async function renderCvOgPng(cv: Pick<CvView, 'page' | 'timeline'>): Promise<Buffer> {
  font ??= readFile(createRequire(resolve('package.json')).resolve(FONT));
  const svg = await satori(cvCardTree(cv.page.title, cardStrips(cv)) as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: [{ name: 'Space Grotesk', weight: 700, style: 'normal', data: await font }],
  });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}

/** A static endpoint serving a CV's card as a PNG. */
export function cvOgEndpoint(load: () => Pick<CvView, 'page' | 'timeline'> | undefined, where: string): APIRoute {
  return async () => {
    const cv = load();
    if (!cv) throw new Error(`${where} was built with no CV: it should exist only once data/cv/page.yaml does`);
    return new Response(new Uint8Array(await renderCvOgPng(cv)), { headers: { 'Content-Type': 'image/png' } });
  };
}

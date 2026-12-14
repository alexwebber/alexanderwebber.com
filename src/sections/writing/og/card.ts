// Writing's share images (spec 005 T038; contracts/routes.md, the share images row; FR-005, US1
// scenario 3): 1200 x 630 PNGs in the section's light colours. The list's and the intro's carry the
// page's title; a brief's carries its title, its week in words and up to five item headlines. No other
// words, not even the site name (as the CV's card), so nothing but the page's own text reaches a card.
//
// Writing draws its own card rather than the shared cardTree, which adds the site name and has no room
// for a list of headlines, and src/shared gains nothing in this feature (plan.md *Structure Decision*;
// T050). It renders as the shared one does (satori lays the card out as SVG, sharp rasterises it, at
// build time only), at the shared size, with the shared Inter WOFF files (satori can't read WOFF2:
// research.md R6). Satori sizes boxes content-box, so the sized root has no padding (share-images tips).
// A headline too long for its line ends in an ellipsis, a title is clamped at three lines (an
// 80-character title needs three at most), and a word longer than a line breaks anywhere, so a long
// brief never spills off the card.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { APIRoute } from 'astro';
import satori from 'satori';
import sharp from 'sharp';
import { OG_HEIGHT, OG_WIDTH } from '../../../shared/og/render.ts';
import type { WritingBrief } from '../data/store/index.ts';
import { weekText } from '../domain/weeks.ts';

/** The page's light colours (src/shared/design/professional.css, .theme-professional), checked against it by tests/unit/og.test.ts. */
export const WRITING_OG_COLOURS = {
  page: '#f6f7f9',
  text: '#171b22',
  secondary: '#5b6370',
  accent: '#0f6b6b',
};

/** The layout's fixed measures, in pixels of the 1200 x 630 card. */
export const LAYOUT = {
  bar: 16,
  padX: 80,
  padTop: 56,
  padBottom: 56,
  /** A brief's card: the title's size, the week's, a headline's, and the gaps between them. */
  briefTitle: 52,
  week: 32,
  headline: 28,
  headlineGap: 14,
  /** A page's card: the title alone, larger. */
  pageTitle: 80,
};

/** At most this many headlines on a brief's card (a brief has at most five items). */
export const MAX_HEADLINES = 5;

/** What a card shows: a title, and for a brief its week in words and headlines. */
export interface WritingCard {
  title: string;
  week?: string;
  headlines?: string[];
}

/** The list's or the intro's card. */
export const pageCard = (title: string): WritingCard => ({ title });

/** A brief's card: its title, its week in words and its first five headlines. */
export const briefCard = (brief: Pick<WritingBrief, 'title' | 'week' | 'items'>): WritingCard => ({
  title: brief.title,
  week: weekText(brief.week),
  headlines: brief.items.slice(0, MAX_HEADLINES).map((item) => item.headline),
});

// Satori takes React-style element objects; no JSX or React is needed to build them.
export interface Node {
  type: string;
  props: { style?: Record<string, string | number>; children?: (Node | string)[] | Node | string };
}

const h = (style: Node['props']['style'], children: Node['props']['children'] = []): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});

/** The card: the accent bar, then the title, and for a brief the week and a line per headline. */
export function writingCardTree(card: WritingCard): Node {
  const c = WRITING_OG_COLOURS;
  const brief = card.week !== undefined;
  const body: Node[] = [];
  if (brief) {
    body.push(h({ fontSize: LAYOUT.briefTitle, fontWeight: 700, lineHeight: 1.12, color: c.text, display: 'block', lineClamp: 3, wordBreak: 'break-word' }, card.title));
    body.push(h({ fontSize: LAYOUT.week, color: c.secondary, marginTop: 16 }, card.week));
    const lines = (card.headlines ?? []).map((headline) =>
      h({ alignItems: 'center', gap: 20, marginTop: LAYOUT.headlineGap }, [
        // A small accent square marks each headline: a shape, not a character, so the card has no other text.
        h({ width: 12, height: 12, flexShrink: 0, backgroundColor: c.accent }),
        h({ display: 'block', flexGrow: 1, minWidth: 0, fontSize: LAYOUT.headline, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, headline),
      ]),
    );
    body.push(h({ flexDirection: 'column', marginTop: 24 }, lines));
  } else {
    body.push(h({ fontSize: LAYOUT.pageTitle, fontWeight: 700, lineHeight: 1.1, color: c.text, display: 'block', lineClamp: 3, wordBreak: 'break-word' }, card.title));
  }
  return h({ width: '100%', height: '100%', flexDirection: 'column', backgroundColor: c.page, fontFamily: 'Inter' }, [
    h({ height: LAYOUT.bar, backgroundColor: c.accent }),
    h({ flexGrow: 1, flexDirection: 'column', justifyContent: brief ? 'flex-start' : 'center', padding: `${LAYOUT.padTop}px ${LAYOUT.padX}px ${LAYOUT.padBottom}px` }, body),
  ]);
}

// Read from the repo root (builds and tests run there), as the shared renderer does.
const FONT_DIR = 'src/shared/og/fonts';
let fonts: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;

function loadFonts() {
  fonts ??= Promise.all(
    ([400, 700] as const).map(async (weight) => ({ name: 'Inter', weight, style: 'normal' as const, data: await readFile(resolve(FONT_DIR, `inter-latin-${weight}-normal.woff`)) })),
  );
  return fonts;
}

/** The card as PNG bytes. Satori draws text as paths, so sharp needs no fonts. */
export async function renderWritingOgPng(card: WritingCard): Promise<Buffer> {
  const svg = await satori(writingCardTree(card) as Parameters<typeof satori>[0], { width: OG_WIDTH, height: OG_HEIGHT, fonts: await loadFonts() });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}

/** A static endpoint serving a card as a PNG; `card` returns undefined when there is no Writing, which is refused, saying `where`. */
export function writingOgEndpoint(card: () => WritingCard | undefined, where: string): APIRoute {
  return async () => {
    const value = card();
    if (!value) throw new Error(`${where} was built with no Writing: it should exist only once data/writing/section.yaml does`);
    return new Response(new Uint8Array(await renderWritingOgPng(value)), { headers: { 'Content-Type': 'image/png' } });
  };
}

// Generates src/sections/cv/domain/metrics.json (spec 004 T069; research.md R7): the advance width of
// every character the CV's text font maps, for Inter Tight 400 and 600 at the landscape swimlanes'
// label size, read from the installed font files. domain/labels.ts estimates a label's width from
// them at build, so labels are placed inside the SVG without measuring anything in the browser.
//
//   npm run gen-cv-metrics            (node scripts/gen-cv-metrics.ts)
//
// **When to run it:** after @fontsource/inter-tight is updated, or if LABEL_SIZE (the swimlanes'
// label size, also domain/labels.ts) changes. Commit the result. tests/unit/cv-labels.test.ts fails
// while the committed file differs from what this script writes.
//
// How: the fonts' WOFF2 files (one Brotli stream) are read with Node's zlib, so no font library
// is needed (none is a dependency of this project). From each: `head` (units per em), `hhea` (how many
// full metrics), `hmtx` (advance widths) and `cmap` (character to glyph, formats 4 and 12). Kerning is
// left out: it mostly narrows a pair, so the estimate stays on the wide side, which labels.ts wants.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import { isMain } from './lib/walk.ts';

const ROOT = join(import.meta.dirname, '..');
/** The swimlanes' label size, in the SVG's units (about a pixel each from 1024 px wide). */
export const LABEL_SIZE = 13;
export const METRICS_FILE = join(ROOT, 'src', 'sections', 'cv', 'domain', 'metrics.json');
const FONTS = {
  '400': 'node_modules/@fontsource/inter-tight/files/inter-tight-latin-400-normal.woff2',
  '600': 'node_modules/@fontsource/inter-tight/files/inter-tight-latin-600-normal.woff2',
} as const;

export interface FontMetrics {
  /** Advance widths at `size`, by character, rounded up to a hundredth. */
  advances: Record<string, number>;
  /** The widest advance: the estimate for a character the font doesn't map. */
  max: number;
}

export interface Metrics {
  generated: string;
  font: string;
  size: number;
  weights: Record<keyof typeof FONTS, FontMetrics>;
}

/** The WOFF2 format's numbers for the tables read here; any other table is only stepped over. */
const TAGS: Record<number, string> = { 0: 'cmap', 1: 'head', 2: 'hhea', 3: 'hmtx' };
/** `glyf` and `loca`: the two tables whose version 0 is the transformed form, not the plain one. */
const OUTLINES = [10, 11];

/** The sfnt tables of a WOFF2 file that this script reads, decompressed, by tag. */
export function woff2Tables(woff2: Buffer): Map<string, Buffer> {
  if (woff2.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not a WOFF2 file');
  if (woff2.toString('latin1', 4, 8) === 'ttcf') throw new Error('a font collection, not one font');
  const count = woff2.readUInt16BE(12);
  const compressed = woff2.readUInt32BE(20);
  let at = 48;
  // A length is written in base 128, the high bit set on every byte but the last.
  const length = () => {
    let value = 0;
    for (;;) {
      const byte = woff2.readUInt8(at++);
      value = value * 128 + (byte & 0x7f);
      if (byte < 0x80) return value;
    }
  };
  const entries: { tag?: string; stored: number }[] = [];
  for (let i = 0; i < count; i++) {
    const flags = woff2.readUInt8(at++);
    const known = flags & 0x3f;
    const version = flags >> 6;
    if (known === 0x3f) at += 4; // a tag spelled out: none of ours
    const plain = length();
    const transformed = OUTLINES.includes(known) ? version !== 3 : version !== 0;
    const tag = TAGS[known];
    if (tag && transformed) throw new Error(`the ${tag} table is stored transformed, which this script doesn't read`);
    entries.push({ tag, stored: transformed ? length() : plain });
  }
  // Every table sits in one Brotli stream, in the directory's order.
  const data = brotliDecompressSync(woff2.subarray(at, at + compressed));
  const tables = new Map<string, Buffer>();
  let offset = 0;
  for (const { tag, stored } of entries) {
    if (tag) tables.set(tag, data.subarray(offset, offset + stored));
    offset += stored;
  }
  if (offset !== data.length) throw new Error("the WOFF2 file's tables don't add up to its data");
  return tables;
}

/** Character code to glyph id, from the cmap's Unicode subtable (format 12 if there is one, else 4). */
export function cmap(table: Buffer): Map<number, number> {
  const count = table.readUInt16BE(2);
  const subtables: { platform: number; encoding: number; offset: number; format: number }[] = [];
  for (let i = 0; i < count; i++) {
    const at = 4 + i * 8;
    const offset = table.readUInt32BE(at + 4);
    subtables.push({ platform: table.readUInt16BE(at), encoding: table.readUInt16BE(at + 2), offset, format: table.readUInt16BE(offset) });
  }
  const unicode = (s: (typeof subtables)[number]) => s.platform === 0 || (s.platform === 3 && (s.encoding === 1 || s.encoding === 10));
  const chosen = subtables.find((s) => unicode(s) && s.format === 12) ?? subtables.find((s) => unicode(s) && s.format === 4);
  if (!chosen) throw new Error('no Unicode cmap subtable');
  const map = new Map<number, number>();
  const o = chosen.offset;
  if (chosen.format === 12) {
    const groups = table.readUInt32BE(o + 12);
    for (let g = 0; g < groups; g++) {
      const at = o + 16 + g * 12;
      const start = table.readUInt32BE(at);
      const end = table.readUInt32BE(at + 4);
      const glyph = table.readUInt32BE(at + 8);
      for (let c = start; c <= end; c++) map.set(c, glyph + (c - start));
    }
    return map;
  }
  const segments = table.readUInt16BE(o + 6) / 2;
  const ends = o + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const ranges = deltas + segments * 2;
  for (let s = 0; s < segments; s++) {
    const end = table.readUInt16BE(ends + s * 2);
    const start = table.readUInt16BE(starts + s * 2);
    const delta = table.readInt16BE(deltas + s * 2);
    const range = table.readUInt16BE(ranges + s * 2);
    for (let c = start; c <= end && c !== 0xffff; c++) {
      let glyph: number;
      if (range === 0) glyph = (c + delta) & 0xffff;
      else {
        const at = ranges + s * 2 + range + (c - start) * 2;
        const raw = table.readUInt16BE(at);
        glyph = raw === 0 ? 0 : (raw + delta) & 0xffff;
      }
      if (glyph !== 0) map.set(c, glyph);
    }
  }
  return map;
}

const up = (v: number) => Math.ceil(v * 100) / 100;

/** One font file's advance widths at `size`, for every character it maps that isn't a control character. */
export function fontMetrics(woff2: Buffer, size = LABEL_SIZE): FontMetrics {
  const tables = woff2Tables(woff2);
  const need = (tag: string) => {
    const t = tables.get(tag);
    if (!t) throw new Error(`no ${tag} table`);
    return t;
  };
  const unitsPerEm = need('head').readUInt16BE(18);
  const longMetrics = need('hhea').readUInt16BE(34);
  const hmtx = need('hmtx');
  const advanceOf = (glyph: number) => hmtx.readUInt16BE(Math.min(glyph, longMetrics - 1) * 4);
  const advances: Record<string, number> = {};
  let max = 0;
  for (const [code, glyph] of [...cmap(need('cmap'))].sort((a, b) => a[0] - b[0])) {
    if (code < 0x20 || (code >= 0x7f && code < 0xa0)) continue;
    const width = up((advanceOf(glyph) / unitsPerEm) * size);
    advances[String.fromCodePoint(code)] = width;
    max = Math.max(max, width);
  }
  return { advances, max };
}

/** The whole file's content, as written. */
export function metrics(): Metrics {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'node_modules/@fontsource/inter-tight/package.json'), 'utf8')) as { version: string };
  return {
    generated: 'by scripts/gen-cv-metrics.ts from the installed font files; rerun it after a font update (npm run gen-cv-metrics)',
    font: `@fontsource/inter-tight ${pkg.version}, latin`,
    size: LABEL_SIZE,
    weights: {
      '400': fontMetrics(readFileSync(join(ROOT, FONTS['400']))),
      '600': fontMetrics(readFileSync(join(ROOT, FONTS['600']))),
    },
  };
}

export const metricsText = (): string => `${JSON.stringify(metrics(), null, 2)}\n`;

function main(): void {
  const text = metricsText();
  writeFileSync(METRICS_FILE, text);
  const m = JSON.parse(text) as Metrics;
  console.log(`Wrote ${METRICS_FILE}: ${Object.keys(m.weights['400'].advances).length} characters, 400 and 600 at ${m.size}.`);
}

if (isMain(import.meta.url)) main();

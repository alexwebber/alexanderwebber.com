// Label placement for the landscape swimlanes (specs/004-interactive-cv/data-model.md *Derived
// values* **Label placement**; research.md R7; owner decision 3, provisional until T083): pure.
//
// Widths are estimated from domain/metrics.json (the font's advance widths, from
// scripts/gen-cv-metrics.ts), made deliberately wide: kerning is ignored (it mostly narrows), and the
// sum is widened by WIDEN and EXTRA, because the browser renders the font a little differently on
// each system. The browser's overlap test (tests/e2e/cv.spec.ts) is the guarantee, not this estimate.
//
// In a lane, each mark sits in its packed row (domain/pack.ts). Its label goes in the first place
// where its estimated width fits before the next occupied span, trying in turn:
//   1. its own row, just after the mark (PAD from its end), ending at least AFTER before the next
//      mark or label in the row, so it reads as this mark's and not the next one's;
//   2. the row below (the lane has one spare row at its bottom for this), starting under the mark's
//      start, with nothing in that row from LEAD before it to AFTER after it, so it reads as a
//      caption of the mark above and not as the label of a mark in its own row;
// and never past `right`, the end of the time axis. Otherwise it has "no room": the label shows on
// hover and focus (a tooltip) and always on the item's card and in the lists. Labels are placed in
// time order, so an earlier mark's label takes the room first.
//
// Run per lane, and per scale the picture shows: the whole career and each role's zoom (contracts/
// timeline-ui.md *Zoom*), all at build.
import metrics from './metrics.json' with { type: 'json' };

/** Labels and ticks are set in Inter Tight at these sizes and weights. */
export type Weight = '400' | '600';

/** The estimate's margins: a share of the width, then a fixed amount, in the SVG's units. */
export const WIDEN = 0.06;
export const EXTRA = 2;

/** Space between a mark's end and its label. */
export const PAD = 4;
/** Space a label keeps clear after it, before the next mark or label in its row. */
export const AFTER = 12;
/** Space a caption (a label in the row below) keeps clear before it. */
export const LEAD = 24;

/** The estimated width of `text` at `size` and `weight`: deliberately wide. */
export function textWidth(text: string, size: number = metrics.size, weight: Weight = '400'): number {
  const font = metrics.weights[weight];
  const advances = font.advances as Record<string, number>;
  let sum = 0;
  for (const char of text) sum += advances[char] ?? font.max;
  return (sum * (1 + WIDEN) * size) / metrics.size + EXTRA;
}

/** A mark in a lane, in the SVG's units: the span it takes (domain/pack.ts's extent, minimum width included). */
export interface LabelMark {
  id: string;
  row: number;
  from: number;
  to: number;
  /** Where the label would start in its own row; `to + PAD` unless the mark draws past `to` (an ongoing arrow). */
  after?: number;
  /** The label's estimated width (textWidth). */
  width: number;
}

export type Placement =
  | { room: true; row: number; x: number; width: number; below: boolean }
  | { room: false };

export interface LaneOptions {
  /** Rows in the lane, the spare row included (packed rows + 1). */
  rows: number;
  /** The end of the time axis: no label runs past it. */
  right: number;
}

interface Span {
  from: number;
  to: number;
  id: string;
}

const clear = (spans: Span[], from: number, to: number, except?: string) => spans.every((s) => s.id === except || s.to <= from || s.from >= to);

/** Each mark's label placement in one lane, by id. */
export function placeLabels(marks: readonly LabelMark[], { rows, right }: LaneOptions): Map<string, Placement> {
  const occupied: Span[][] = Array.from({ length: rows }, () => []);
  for (const m of marks) occupied[m.row]?.push({ from: m.from, to: m.to, id: m.id });
  const order = [...marks].sort((a, b) => a.from - b.from || a.to - b.to);
  const out = new Map<string, Placement>();
  for (const m of order) {
    const own = m.after ?? m.to + PAD;
    if (own + m.width <= right && clear(occupied[m.row] ?? [], own, own + m.width + AFTER, m.id)) {
      occupied[m.row]!.push({ from: own, to: own + m.width, id: `${m.id}:label` });
      out.set(m.id, { room: true, row: m.row, x: own, width: m.width, below: false });
      continue;
    }
    const below = occupied[m.row + 1];
    const x = m.from;
    if (below && x + m.width <= right && clear(below, x - LEAD, x + m.width + AFTER)) {
      below.push({ from: x, to: x + m.width, id: `${m.id}:label` });
      out.set(m.id, { room: true, row: m.row + 1, x, width: m.width, below: true });
      continue;
    }
    out.set(m.id, { room: false });
  }
  return out;
}

/** A tick label on the axis: where it's anchored, and which way its text runs from there. */
export interface TickCandidate {
  x: number;
  text: string;
  /** 'start': the text runs right from x; 'end': it ends at x. */
  anchor: 'start' | 'end';
  weight?: Weight;
  /** Always shown (the first year and the data date); the rest only where they fit. */
  fixed?: boolean;
}

/**
 * The tick labels that fit, at `size`: the fixed ones first, then the others in order, each kept
 * only if it stays `gap` clear of every label already kept and inside [left, right].
 */
export function fitTicks<T extends TickCandidate>(candidates: readonly T[], size: number, gap: number, left: number, right: number): (T & { from: number; to: number })[] {
  const kept: (T & { from: number; to: number })[] = [];
  const box = (c: T) => {
    const w = textWidth(c.text, size, c.weight ?? '400');
    return c.anchor === 'start' ? { from: c.x, to: c.x + w } : { from: c.x - w, to: c.x };
  };
  const fits = (b: { from: number; to: number }) => b.from >= left && b.to <= right && kept.every((k) => k.to + gap <= b.from || k.from >= b.to + gap);
  for (const c of [...candidates.filter((c) => c.fixed), ...candidates.filter((c) => !c.fixed)]) {
    const b = box(c);
    if (c.fixed || fits(b)) kept.push({ ...c, ...b });
  }
  return kept.sort((a, b) => a.from - b.from);
}

/** `text` broken into lines no wider than `width` at `size`, at spaces (a word longer than the line is broken where it must be). */
export function wrap(text: string, width: number, size: number = metrics.size, weight: Weight = '400'): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const tried = line ? `${line} ${word}` : word;
    if (textWidth(tried, size, weight) <= width) {
      line = tried;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    let rest = word;
    while (textWidth(rest, size, weight) > width) {
      let cut = 1;
      while (cut < rest.length && textWidth(rest.slice(0, cut + 1), size, weight) <= width) cut++;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  }
  if (line) lines.push(line);
  return lines;
}

// The landscape swimlanes' labels and layout (spec 004 T069, T070, T071, T077; data-model.md *Derived
// values* **Label placement**; research.md R7, R8): the font metrics are current; a label fits in its
// own row, else as a caption in the row below, else has "no room"; in the estimate no label overlaps a
// mark or another label, in every preview state and every zoom; a role's zoom re-places the labels
// for its scale; a label at its 72-character budget; ticks that fit; the next column's wrapping. The
// browser's overlap check is tests/e2e/cv.spec.ts. All text is made up.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { METRICS_FILE, metricsText } from '../../scripts/gen-cv-metrics.ts';
import { loadCv, type ChangeView, type RoleView } from '../../src/sections/cv/data/cv.ts';
import { parseWhen, type YearMonth } from '../../src/sections/cv/domain/dates.ts';
import { AFTER, EXTRA, fitTicks, LEAD, packNamed, PAD, placeLabels, textWidth, WIDEN, wrap, type LabelMark } from '../../src/sections/cv/domain/labels.ts';
import metrics from '../../src/sections/cv/domain/metrics.json' with { type: 'json' };
import { careerScale } from '../../src/sections/cv/domain/scale.ts';
import { layout, LABEL_SIZE, NEXT_X, PLOT_X0, PLOT_X1, ROW_H, type ItemIn, type Layout, type Mark } from '../../src/sections/cv/domain/swimlanes.ts';
import { PREVIEW_STATES, previewStore } from '../fixtures/cv-preview/store.ts';

describe('metrics.json (T069)', () => {
  it('is what scripts/gen-cv-metrics.ts writes from the installed fonts (rerun it after a font update)', () => {
    expect(readFileSync(METRICS_FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(metricsText());
  });

  it('has Inter Tight 400 and 600 at the label size, the bold wider, every printable ASCII character', () => {
    expect(metrics.size).toBe(LABEL_SIZE);
    const regular = metrics.weights['400'].advances as Record<string, number>;
    const bold = metrics.weights['600'].advances as Record<string, number>;
    for (let c = 0x20; c < 0x7f; c++) expect(regular[String.fromCharCode(c)], String.fromCharCode(c)).toBeGreaterThan(0);
    expect(bold['m']).toBeGreaterThan(regular['m']!);
    expect(regular['W']).toBeGreaterThan(regular['i']!);
  });
});

describe('textWidth', () => {
  const raw = (text: string) => [...text].reduce((sum, c) => sum + (metrics.weights['400'].advances as Record<string, number>)[c]!, 0);

  it('is deliberately wide: the advances widened by WIDEN, plus EXTRA', () => {
    expect(textWidth('Change A')).toBeCloseTo(raw('Change A') * (1 + WIDEN) + EXTRA, 6);
    expect(textWidth('Change A')).toBeGreaterThan(raw('Change A'));
  });

  it('scales with the size and takes the widest advance for a character the font lacks', () => {
    expect(textWidth('Change A', 26) - EXTRA).toBeCloseTo((textWidth('Change A') - EXTRA) * 2, 6);
    expect(textWidth('一')).toBeCloseTo(metrics.weights['400'].max * (1 + WIDEN) + EXTRA, 6);
  });
});

/** Every label's box and every mark's span in a lane: none overlapping another in the same row. */
function clashes(marks: readonly LabelMark[], places: ReturnType<typeof placeLabels>): string[] {
  const boxes: { id: string; row: number; from: number; to: number }[] = marks.map((m) => ({ id: m.id, row: m.row, from: m.from, to: m.to }));
  for (const m of marks) {
    const p = places.get(m.id)!;
    if (p.room) boxes.push({ id: `${m.id}:label`, row: p.row, from: p.x, to: p.x + p.width });
  }
  const out: string[] = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      const own = a.id.split(':')[0] === b.id.split(':')[0];
      if (!own && a.row === b.row && Math.min(a.to, b.to) > Math.max(a.from, b.from)) out.push(`${a.id} / ${b.id}`);
    }
  }
  return out;
}

describe('placeLabels (T070)', () => {
  const lane = { rows: 3, right: 850 };

  it('puts a label just after its mark, in its own row, when it fits before the next one', () => {
    const marks = [
      { id: 'a', row: 0, from: 10, to: 60, width: 50 },
      { id: 'b', row: 0, from: 60 + PAD + 50 + AFTER, to: 200, width: 40 },
    ];
    const places = placeLabels(marks, lane);
    expect(places.get('a')).toEqual({ room: true, row: 0, x: 60 + PAD, width: 50, below: false });
    expect(places.get('b')).toMatchObject({ room: true, row: 0, x: 200 + PAD });
  });

  it('puts it under the mark, in the row below, when its own row has no room and the row below is clear', () => {
    const marks = [
      { id: 'a', row: 0, from: 10, to: 60, width: 50 },
      { id: 'b', row: 0, from: 80, to: 300, width: 40 },
    ];
    const places = placeLabels(marks, lane);
    expect(places.get('a')).toEqual({ room: true, row: 1, x: 10, width: 50, below: true });
  });

  it('puts it just before the mark, in its own row, when the axis ends first (owner, 9 Dec 2026)', () => {
    const places = placeLabels([{ id: 'late', row: 0, from: 800, to: 840, width: 30 }], { rows: 1, right: 850 });
    expect(places.get('late')).toEqual({ room: true, row: 0, x: 800 - PAD - 30, width: 30, below: false });
  });

  it('keeps AFTER clear before a label it puts before its mark, so it never reads as the previous mark’s', () => {
    const tight = [
      { id: 'a', row: 0, from: 100, to: 200, width: 500 },
      { id: 'b', row: 0, from: 200 + AFTER + 30 + PAD - 1, to: 850, width: 30 },
    ];
    expect(placeLabels(tight, { rows: 1, right: 850 }).get('b')).toEqual({ room: false });
    const room = [tight[0]!, { ...tight[1]!, from: tight[1]!.from + 1 }];
    expect(placeLabels(room, { rows: 1, right: 850 }).get('b')).toMatchObject({ room: true, x: 200 + AFTER });
  });

  it('has no room when neither its row nor the row below has it, after or before the mark', () => {
    const marks = [
      { id: 'a', row: 0, from: 30, to: 60, width: 50 },
      { id: 'b', row: 0, from: 80, to: 300, width: 40 },
      // In the row below, ending LEAD before a's start would allow it: this one ends just inside.
      { id: 'c', row: 1, from: 0, to: 30 - LEAD + 1, width: 500 },
    ];
    const places = placeLabels(marks, lane);
    // Before a, the label would start left of the axis.
    expect(places.get('a')).toEqual({ room: false });
    expect(placeLabels([{ id: 'early', row: 0, from: 20, to: 850, width: 30 }], { rows: 1, right: 850, left: 8 }).get('early')).toEqual({ room: false });
  });

  it('starts after an arrow that draws past the mark (an ongoing bar)', () => {
    const places = placeLabels([{ id: 'a', row: 0, from: 10, to: 100, after: 110, width: 30 }], lane);
    expect(places.get('a')).toMatchObject({ room: true, row: 0, x: 110 });
  });

  it('never lets a label overlap a mark or another label, over many made-up lanes', () => {
    let seed = 7;
    const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let n = 0; n < 200; n++) {
      const rows = 1 + Math.floor(random() * 4);
      const marks: LabelMark[] = Array.from({ length: 2 + Math.floor(random() * 12) }, (_, i) => {
        const from = random() * 800;
        return { id: `m${i}`, row: Math.floor(random() * rows), from, to: from + 12 + random() * 200, width: 20 + random() * 150 };
      });
      // Packed marks never overlap in a row: drop any that would.
      const kept = marks.filter((m, i) => marks.slice(0, i).every((o) => o.row !== m.row || o.to <= m.from || o.from >= m.to));
      const places = placeLabels(kept, { rows: rows + 1, right: 850 });
      expect(clashes(kept, places)).toEqual([]);
      for (const p of places.values()) if (p.room) {
        expect(p.x + p.width).toBeLessThanOrEqual(850);
        expect(p.x).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('fits a label at its 72-character budget on an empty row of the whole career', () => {
    const label = 'Ullamco ipsum adipiscing magna dolore quis ad ea dolore enim nisi quisxy';
    expect(label).toHaveLength(72);
    const width = textWidth(label);
    expect(width).toBeLessThan(PLOT_X1 - PLOT_X0);
    expect(placeLabels([{ id: 'a', row: 0, from: PLOT_X0, to: PLOT_X0 + 12, width }], lane).get('a')).toMatchObject({ room: true, row: 0 });
  });
});

describe('fitTicks and wrap', () => {
  it('keeps the fixed ticks and only the others that stay clear of them', () => {
    const ticks = fitTicks(
      [
        { x: 0, text: '2007', anchor: 'start', fixed: true },
        { x: 10, text: '2008', anchor: 'start' },
        { x: 60, text: '2009', anchor: 'start' },
        { x: 100, text: 'Nov 2026', anchor: 'end', fixed: true, weight: '600' },
      ],
      12,
      8,
      0,
      1000,
    );
    expect(ticks.map((t) => t.text)).toEqual(['2007', 'Nov 2026']);
    for (let i = 1; i < ticks.length; i++) expect(ticks[i]!.from).toBeGreaterThanOrEqual(ticks[i - 1]!.to);
  });

  it('wraps at spaces within the width, and breaks a word longer than the line', () => {
    const lines = wrap('Laboris dolore magna dolor consequat veniam elit commodo', 110);
    expect(lines.length).toBeGreaterThan(2);
    for (const line of lines) expect(textWidth(line)).toBeLessThanOrEqual(110);
    expect(lines.join(' ')).toBe('Laboris dolore magna dolor consequat veniam elit commodo');
    const long = wrap('Exercitationullamcolaborisincididunt', 80);
    for (const line of long) expect(textWidth(line)).toBeLessThanOrEqual(80);
    expect(long.join('')).toBe('Exercitationullamcolaborisincididunt');
  });
});

// --- The layout over the previews ---------------------------------------------------------------------

const item = (c: ChangeView | RoleView): ItemIn => ({
  id: c.id,
  href: `#${c.kind}-${c.id}`,
  label: c.item.label,
  name: c.item.label,
  start: c.when.parsed.start,
  end: c.when.parsed.end,
  point: c.when.parsed.kind === 'point',
  rough: c.when.parsed.rough,
  ongoing: c.when.parsed.ongoing,
});

function previewLayout(state: (typeof PREVIEW_STATES)[number]): Layout {
  const t = loadCv(previewStore(state))!.timeline;
  return layout({
    scale: t.scale,
    lanes: [
      ...(t.roles.length > 0 ? [{ id: 'roles', kind: 'roles' as const, name: 'Roles', items: t.roles.map(item) }] : []),
      ...t.themes.map((th) => ({ id: th.theme.id, kind: 'theme' as const, name: th.theme.name, colour: th.theme.colour, items: th.changes.map(item) })),
    ],
    next: t.next.map((n) => ({ id: n.id, href: `#next-${n.id}`, title: n.item.title, name: n.item.title })),
    zooms: t.roles.map((r) => ({ id: r.id, from: r.when.parsed.start, to: r.when.parsed.end })),
  });
}

/** Every box a layer draws (marks, labels in the estimate, lane names, ticks), by row band; none may meet. */
function layerClashes(view: Layout, marks: Mark[]): string[] {
  const boxes: { id: string; x0: number; x1: number; y0: number; y1: number }[] = [];
  for (const m of marks) {
    boxes.push({ id: m.item.id, x0: m.from, x1: m.to + (m.item.ongoing ? 6 : 0), y0: m.y - 5.5, y1: m.y + 5.5 });
    if (m.label.room) boxes.push({ id: `${m.item.id}:label`, x0: m.label.x, x1: m.label.x + m.label.width, y0: m.labelY! - 12.6 * (LABEL_SIZE / 13), y1: m.labelY! + 3.2 });
  }
  for (const lane of view.lanes) boxes.push({ id: `lane ${lane.id}`, x0: PLOT_X0, x1: PLOT_X0 + 16 + textWidth(lane.name, LABEL_SIZE, '600'), y0: lane.nameY - 12.6, y1: lane.nameY + 3.2 });
  const out: string[] = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      if (a.id.split(':')[0] === b.id.split(':')[0]) continue;
      if (Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0)) out.push(`${a.id} / ${b.id}`);
    }
  }
  return out;
}

describe('packNamed (owner, 9 Dec 2026, T117)', () => {
  const axis = { right: 850, left: 8, gap: 3 };

  it('names a mark after it, and moves the next mark to a new row rather than drop its name', () => {
    const { rows, places } = packNamed(
      [
        { id: 'a', from: 10, to: 60, width: 100 },
        { id: 'b', from: 80, to: 120, width: 40 },
      ],
      axis,
    );
    expect(places.get('a')).toEqual({ row: 0, label: { room: true, row: 0, x: 60 + PAD, width: 100, below: false } });
    expect(places.get('b')).toEqual({ row: 1, label: { room: true, row: 1, x: 120 + PAD, width: 40, below: false } });
    expect(rows).toBe(2);
  });

  it('names a mark that runs to the axis end before it, keeping AFTER clear of the mark before', () => {
    const { places } = packNamed(
      [
        { id: 'a', from: 10, to: 60, width: 30 },
        { id: 'late', from: 60 + PAD + 30 + AFTER + AFTER + 50 + PAD, to: 850, width: 50 },
      ],
      axis,
    );
    expect(places.get('late')).toEqual({ row: 0, label: { room: true, row: 0, x: 60 + PAD + 30 + AFTER + AFTER, width: 50, below: false } });
  });

  it('puts a long mark’s name under it when it fits neither side, ending at the axis if it must', () => {
    const { rows, places } = packNamed([{ id: 'long', from: 20, to: 850, width: 200 }], axis);
    expect(places.get('long')).toEqual({ row: 0, label: { room: true, row: 1, x: 20, width: 200, below: true } });
    expect(rows).toBe(2);
    expect(packNamed([{ id: 'late', from: 700, to: 850, after: 856 + PAD, width: 800 }], axis).places.get('late')!.label).toEqual({ room: true, row: 1, x: 50, width: 800, below: true });
    expect(packNamed([{ id: 'huge', from: 20, to: 850, width: 900 }], axis).places.get('huge')!.label).toEqual({ room: false });
  });

  it('never lets a name overlap a mark or another name, and names every mark, over many made-up lanes', () => {
    let seed = 11;
    const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let n = 0; n < 200; n++) {
      const marks = Array.from({ length: 2 + Math.floor(random() * 14) }, (_, i) => {
        const from = 8 + random() * 830;
        return { id: `m${i}`, from, to: Math.min(from + 12 + random() * 400, 850), width: 20 + random() * 250 };
      });
      const { rows, places } = packNamed(marks, axis);
      const asLabelMarks = marks.map((m) => ({ ...m, row: places.get(m.id)!.row }));
      const asPlacements = new Map([...places].map(([id, p]) => [id, p.label]));
      expect(clashes(asLabelMarks, asPlacements)).toEqual([]);
      for (const p of asPlacements.values()) {
        expect(p.room).toBe(true);
        if (p.room) {
          expect(p.x).toBeGreaterThanOrEqual(8);
          expect(p.x + p.width).toBeLessThanOrEqual(850);
          expect(p.row).toBeLessThan(rows);
        }
      }
    }
  });
});

describe.each(PREVIEW_STATES)('the layout of the %s preview (T071)', (state) => {
  const view = previewLayout(state);
  const cv = loadCv(previewStore(state))!;

  it('names every mark on the whole career, beside it or under it (owner, 9 Dec 2026)', () => {
    const unnamed = view.layers[0]!.marks.filter((m) => !m.label.room).map((m) => m.item.id);
    expect(unnamed).toEqual([]);
  });

  it('draws every change and role once on the whole career, and every next item in its column', () => {
    const whole = view.layers[0]!;
    expect(whole.zoom).toBe('');
    expect(whole.marks.map((m) => m.item.id).sort()).toEqual([...cv.timeline.changes.map((c) => c.id), ...cv.timeline.roles.map((r) => r.id)].sort());
    expect(view.next.map((n) => n.item.id)).toEqual(cv.timeline.next.map((n) => n.id));
    for (const n of view.next) for (const line of n.lines) expect(NEXT_X + 14 + textWidth(line.text)).toBeLessThanOrEqual(1000);
  });

  it('has a layer per role, and in every layer no label, mark or lane name meets another in the estimate', () => {
    expect(view.layers.map((l) => l.zoom)).toEqual(['', ...cv.timeline.roles.map((r) => r.id)]);
    for (const layer of view.layers) {
      expect(layerClashes(view, layer.marks), layer.zoom || 'whole career').toEqual([]);
      for (const m of layer.marks) if (m.label.room) expect(m.label.x + m.label.width, m.item.id).toBeLessThanOrEqual(PLOT_X1);
      for (let i = 1; i < layer.ticks.length; i++) expect(layer.ticks[i]!.textX, layer.zoom).toBeGreaterThan(layer.ticks[i - 1]!.textX);
    }
  });

  it('gives every mark without room a tooltip inside the picture, one row up', () => {
    for (const layer of view.layers) {
      for (const m of layer.marks.filter((mk) => !mk.label.room)) {
        expect(m.tip, m.item.id).toBeDefined();
        expect(m.tip!.x).toBeGreaterThanOrEqual(0);
        expect(m.tip!.x + m.tip!.width).toBeLessThanOrEqual(1000);
        expect(m.tip!.y).toBeLessThan(m.y - ROW_H / 2);
      }
    }
  });

  it("ends the whole career's axis with as_of's month in words, the data date", () => {
    const last = view.layers[0]!.ticks.at(-1)!;
    expect(last.datetime).toBe(cv.page.as_of);
    expect(last.anchor).toBe('end');
  });
});

describe("a role's zoom (T070, T074)", () => {
  const ym = (year: number, month = 1): YearMonth => ({ year, month });
  const when = (text: string) => parseWhen(text, '2026-11').when!;
  const at = (id: string, text: string, label = `Change ${id}`): ItemIn => {
    const w = when(text);
    return { id, href: `#change-${id}`, label, name: label, start: w.start, end: w.end, point: w.kind === 'point', rough: w.rough, ongoing: w.ongoing };
  };
  const role = at('r', '2012–2014', 'A made-up role');
  const scale = careerScale([ym(2006)], ym(2026, 11));
  // A year apart: on the whole career their names don't fit in one row beside them.
  const items = ['2012', '2013', '2014', '2015'].map((y, i) => at(`c${i}`, y, `Change ${y}`));
  const busy = at('busy', '2011–2016');
  const view = layout({ scale, lanes: [{ id: 'roles', kind: 'roles', name: 'Roles', items: [role] }, { id: 't', kind: 'theme', name: 'Change type A', colour: 'lane-1', items: [...items, busy] }], next: [], zooms: [{ id: 'r', from: role.start, to: role.end }] });
  const [whole, zoomed] = view.layers as [Layout['layers'][number], Layout['layers'][number]];

  it("spans the role's years: its mark fills the axis and marks outside it are left out", () => {
    const r = zoomed.marks.find((m) => m.item.id === 'r')!;
    expect(r.from).toBeCloseTo(PLOT_X0, 1);
    expect(r.to).toBeCloseTo(PLOT_X1, 1);
    expect(zoomed.marks.find((m) => m.item.id === 'busy')).toMatchObject({ cutStart: true, cutEnd: true, from: PLOT_X0, to: PLOT_X1 });
    const outside = layout({ scale, lanes: [{ id: 't', kind: 'theme', name: 'A', items: [at('old', '2007'), role] }], next: [], zooms: [{ id: 'r', from: role.start, to: role.end }] });
    expect(outside.layers[1]!.marks.map((m) => m.item.id)).toEqual(['r']);
  });

  it('names every mark on the whole career, then re-places the names for its scale in the same rows', () => {
    const roomy = (layer: typeof whole, id: string) => layer.marks.find((m) => m.item.id === id)!.label.room;
    expect(whole.marks.map((m) => m.label.room)).not.toContain(false);
    // Packed with their names, a year apart, the changes take more than one row.
    expect(new Set(items.map((c) => whole.marks.find((m) => m.item.id === c.id)!.row)).size).toBeGreaterThan(1);
    // 2015 is outside the role's years.
    expect(items.slice(0, 3).map((c) => roomy(zoomed, c.id))).toEqual([true, true, true]);
    expect(zoomed.marks.find((m) => m.item.id === 'c3')).toBeUndefined();
  });

  it("keeps the whole career's rows, so the picture's height doesn't change", () => {
    for (const m of zoomed.marks) expect(m.row).toBe(whole.marks.find((w) => w.item.id === m.item.id)!.row);
  });

  it("labels the zoomed axis by the role's years and its months", () => {
    expect(zoomed.ticks.filter((t) => /^\d{4}$/.test(t.text)).map((t) => t.text)).toEqual(['2012', '2013', '2014']);
    expect(zoomed.ticks.some((t) => t.text === 'Jul')).toBe(true);
    expect(zoomed.ticks.at(-1)!.datetime).not.toBe('2026-11');
  });
});

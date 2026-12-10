// The landscape swimlanes' layout (spec 004 T071; research.md R7, R8; contracts/timeline-ui.md *The
// landscape form*): pure. Everything the picture needs, in the SVG's units (a viewBox 1000 wide,
// stretched to the timeline's width, about a pixel per unit from 1024 px), computed at build:
//
// - the time axis from PLOT_X0 to PLOT_X1 on the career scale (domain/scale.ts: the years, then the
//   latest year month by month over the last fifth), with tick labels that fit (labels.ts fitTicks);
//   "next" in a column of its own to the right of it;
// - a lane for the roles, then one per theme, each with its name on a line of its own, its marks
//   packed in rows together with their names (labels.ts packNamed, a minimum mark width for this
//   picture), so on the whole career every mark is named beside it or, for a long one, under it
//   (owner, 9 Dec 2026, T117);
// - in a role's zoom, each label where it fits in those rows (labels.ts placeLabels), otherwise a
//   tooltip's place;
// - all of it once for the whole career and once per role's zoom (the role's years filling the
//   axis), as layers: a zoom swaps which layer shows, so the browser never places anything. A zoom
//   keeps the whole career's rows (they stay clear of each other, since zooming only widens the gaps
//   between marks) and so the picture's height; marks outside the role's years are left out, and a
//   mark running past either end is cut there.
import { MONTHS, shortMonthText, type YearMonth } from './dates.ts';
import { fitTicks, packNamed, PAD, placeLabels, textWidth, wrap, type Placement } from './labels.ts';
import type { CareerScale } from './scale.ts';

export const WIDTH = 1000;
export const PLOT_X0 = 8;
export const PLOT_X1 = 850;
export const PLOT_W = PLOT_X1 - PLOT_X0;
export const NEXT_X = 878;
export const NEXT_W = WIDTH - NEXT_X;

/** Text sizes: labels and lane names, the axis's ticks. */
export const LABEL_SIZE = 13;
export const TICK_SIZE = 12;

/** The axis band at the top; the axis line's y. */
export const AXIS_H = 30;
export const AXIS_Y = 24;
/** A lane's name line, each row's height, and the space between lanes. */
export const NAME_H = 22;
export const ROW_H = 22;
export const LANE_GAP = 6;
/** The least width a mark takes, and the space between two marks in a row (pack.ts). */
export const MIN_MARK = 12;
export const MARK_GAP = 3;
/** How far an ongoing bar's arrow draws past its end. */
export const ARROW = 6;
/** The space between ticks' labels. */
export const TICK_GAP = 8;
/** The next column: its line height, the space between items, and where the text starts. */
export const NEXT_LINE = 17;
export const NEXT_ITEM_GAP = 8;
export const NEXT_TEXT_X = NEXT_X + 14;
/** A tooltip's padding and height. */
export const TIP_PAD = 5;
export const TIP_H = 19;

export interface ItemIn {
  id: string;
  /** The card's anchor, with '#'. */
  href: string;
  label: string;
  /** label, dates and lane, for screen readers. */
  name: string;
  start: YearMonth;
  end: YearMonth;
  point: boolean;
  rough: boolean;
  ongoing: boolean;
  value?: boolean;
  /** The thread's list anchor id (thread-<id>), when the change is in one. */
  thread?: string;
}

export interface LaneIn {
  id: string;
  kind: 'roles' | 'theme';
  name: string;
  /** The theme's lane colour token (lane-1 to lane-8); none for the roles. */
  colour?: string;
  items: ItemIn[];
}

export interface NextIn {
  id: string;
  href: string;
  title: string;
  name: string;
}

export interface ZoomIn {
  /** The role's id. */
  id: string;
  from: YearMonth;
  to: YearMonth;
}

export interface Mark {
  item: ItemIn;
  lane: string;
  row: number;
  /** The row's centre line. */
  y: number;
  /** The span drawn (minimum width included; an ongoing arrow draws ARROW past `to`). */
  from: number;
  to: number;
  /** Cut at the axis's start or end by a zoom. */
  cutStart: boolean;
  cutEnd: boolean;
  label: Placement;
  /** The label's baseline (its row's), when it has room. */
  labelY?: number;
  /** Where the tooltip goes when the label has no room: one row up, kept inside the picture. */
  tip?: { x: number; y: number; width: number };
}

export interface Tick {
  /** The tick's place on the axis (the month's or year's start). */
  x: number;
  text: string;
  /** Where the text is anchored, and which way it runs. */
  textX: number;
  anchor: 'start' | 'end';
  weight: '400' | '600';
  datetime: string;
}

export interface Layer {
  /** '' for the whole career, else the role's id. */
  zoom: string;
  ticks: Tick[];
  /** Grid lines: each year shown, and the latest year's start. */
  grid: number[];
  marks: Mark[];
}

export interface Lane {
  id: string;
  kind: 'roles' | 'theme';
  name: string;
  colour?: string;
  top: number;
  /** Rows, the spare one included. */
  rows: number;
  /** The name line's baseline. */
  nameY: number;
  bottom: number;
}

export interface NextItem {
  item: NextIn;
  /** The marker's centre line (the first line's). */
  y: number;
  lines: { text: string; y: number }[];
}

export interface Layout {
  width: number;
  height: number;
  lanes: Lane[];
  layers: Layer[];
  next: NextItem[];
  /** The next column's heading baseline, when there are next items. */
  nextHeadingY?: number;
}

/** A row's centre line in a lane. */
export const rowY = (lane: Pick<Lane, 'top'>, row: number): number => lane.top + NAME_H + row * ROW_H + ROW_H / 2;
/** A text's baseline, for text centred on a line (Inter Tight's capitals sit about 0.35 em above it). */
export const baseline = (centre: number, size = LABEL_SIZE): number => Math.round((centre + size * 0.35) * 10) / 10;

const u = (x: number) => PLOT_X0 + x * PLOT_W;

export function layout({ lanes, next, scale, zooms }: { lanes: LaneIn[]; next: NextIn[]; scale: CareerScale; zooms: ZoomIn[] }): Layout {
  // The span drawn on a scale: a point centred on its middle (left out when the middle is outside the
  // axis), a period from its start (cut at the axis's ends), at least MIN_MARK wide; and its label's
  // estimated width and, for an ongoing bar, where a label after it starts (past the arrow).
  type Drawn = { item: ItemIn; from: number; to: number; cutStart: boolean; cutEnd: boolean; width: number; after?: number };
  const drawn = (sc: CareerScale, item: ItemIn): Drawn | undefined => {
    const [x0, x1] = sc.span(item);
    let from: number;
    let to: number;
    let cutStart = false;
    let cutEnd = false;
    if (item.point) {
      const mid = (x0 + x1) / 2;
      if (mid < 0 || mid > 1) return undefined;
      from = u(mid) - MIN_MARK / 2;
      to = u(mid) + MIN_MARK / 2;
    } else {
      if (x1 <= 0 || x0 >= 1) return undefined;
      cutStart = x0 < 0;
      cutEnd = x1 > 1;
      from = u(Math.max(x0, 0));
      to = Math.max(u(Math.min(x1, 1)), from + MIN_MARK);
    }
    return { item, from: r1(from), to: r1(to), cutStart, cutEnd, width: textWidth(item.label, LABEL_SIZE), after: item.ongoing ? to + ARROW + PAD : undefined };
  };
  // Rows from the whole career, each mark packed with its name (labels.ts packNamed), kept by every zoom.
  const named = lanes.map((lane) =>
    packNamed(
      lane.items.flatMap((item) => {
        const d = drawn(scale, item);
        return d ? [{ id: item.id, from: d.from, to: d.to, after: d.after, width: d.width }] : [];
      }),
      { right: PLOT_X1, left: PLOT_X0, gap: MARK_GAP },
    ),
  );
  let top = AXIS_H;
  const placed: Lane[] = lanes.map((lane, i) => {
    const rows = Math.max(named[i]!.rows, 1);
    const out: Lane = { id: lane.id, kind: lane.kind, name: lane.name, colour: lane.colour, top, rows, nameY: baseline(top + NAME_H / 2 + 1), bottom: top + NAME_H + rows * ROW_H };
    top = out.bottom + LANE_GAP;
    return out;
  });
  const lanesBottom = placed.length > 0 ? placed.at(-1)!.bottom : AXIS_H;

  const layers: Layer[] = [{ zoom: '', ...layer(scale, true) }, ...zooms.map((z) => ({ zoom: z.id, ...layer(scale.domain(z.from, z.to), false, z) }))];

  function layer(sc: CareerScale, whole: boolean, zoom?: ZoomIn): Omit<Layer, 'zoom'> {
    const marks: Mark[] = [];
    lanes.forEach((laneIn, li) => {
      const lane = placed[li]!;
      const whole = named[li]!.places;
      const inLane: { mark: Omit<Mark, 'label'>; width: number; after?: number }[] = [];
      for (const item of laneIn.items) {
        const d = drawn(sc, item);
        if (!d) continue;
        const row = whole.get(item.id)!.row;
        inLane.push({ mark: { item, lane: laneIn.id, row, y: rowY(lane, row), from: d.from, to: d.to, cutStart: d.cutStart, cutEnd: d.cutEnd }, width: d.width, after: d.after });
      }
      // The whole career keeps the packing's names; a zoom re-places them for its scale in the same rows.
      const places: Map<string, Placement> = zoom
        ? placeLabels(
            inLane.map(({ mark, width, after }) => ({ id: mark.item.id, row: mark.row, from: mark.from, to: mark.to, after, width })),
            { rows: lane.rows, right: PLOT_X1, left: PLOT_X0 },
          )
        : new Map(inLane.map(({ mark }) => [mark.item.id, whole.get(mark.item.id)!.label]));
      for (const { mark, width } of inLane) {
        const label = places.get(mark.item.id)!;
        if (label.room) {
          marks.push({ ...mark, label: { ...label, x: r1(label.x) }, labelY: baseline(rowY(lane, label.row)) });
        } else {
          const tipWidth = width + 2 * TIP_PAD;
          // Kept clear of the next column where it can be, which is drawn after the layers.
          const x = Math.max(Math.min(mark.from, NEXT_X - 4 - tipWidth), 2);
          marks.push({ ...mark, label, tip: { x: r1(x), y: r1(mark.y - ROW_H - TIP_H / 2), width: r1(tipWidth) } });
        }
      }
    });
    return { ...axis(sc, whole, zoom), marks };
  }

  function axis(sc: CareerScale, whole: boolean, zoom?: ZoomIn): { ticks: Tick[]; grid: number[] } {
    const first = zoom ? zoom.from : sc.start;
    const last = zoom ? zoom.to : sc.asOf;
    const asOf = sc.asOf;
    const toEnd = last.year === asOf.year && last.month === asOf.month;
    type C = { x: number; text: string; anchor: 'start' | 'end'; weight?: '400' | '600'; fixed?: boolean; datetime: string; tick: number };
    const candidates: C[] = [];
    const at = (m: YearMonth) => u(sc.x(m));
    const firstX = at(first);
    candidates.push({ x: firstX + 3, tick: firstX, text: first.month === 1 ? `${first.year}` : `${MONTHS[first.month - 1]} ${first.year}`, anchor: 'start', fixed: true, datetime: ym(first) });
    if (toEnd) candidates.push({ x: PLOT_X1, tick: PLOT_X1, text: shortMonthText(asOf), anchor: 'end', weight: '600', fixed: true, datetime: ym(asOf) });
    // Years at an even step: the smallest of 1, 2, 5 and 10 at which every one fits, but for any that
    // would meet a fixed label (the first, the data date, and on the whole career the latest year,
    // where the months begin).
    const yearAt = (y: number): C => {
      const x = at({ year: y, month: 1 });
      return { x: x + 3, tick: x, text: `${y}`, anchor: 'start', datetime: `${y}` };
    };
    if (whole && first.year < asOf.year) candidates.push({ ...yearAt(asOf.year), fixed: true });
    const fixedBoxes = candidates.map(box);
    const others = Array.from({ length: Math.max(last.year - first.year - (whole ? 1 : 0), 0) }, (_, i) => first.year + 1 + i);
    for (const step of [1, 2, 5, 10, 20]) {
      const chosen = others.filter((y) => (y - first.year) % step === 0).map(yearAt);
      const free = chosen.filter((c) => !fixedBoxes.some((f) => meets(box(c), f)));
      const kept = fitTicks([...candidates, ...free], TICK_SIZE, TICK_GAP, 0, WIDTH);
      if (kept.length === candidates.length + free.length || step === 20) {
        candidates.push(...free);
        break;
      }
    }
    // Months: the latest year's on the whole career (it's magnified), every month a zoom spans.
    for (let y = first.year; y <= last.year; y++) {
      if (whole && y !== asOf.year) continue;
      for (let m = 2; m <= 12; m++) {
        const month = { year: y, month: m };
        if (cmp(month, first) <= 0 || cmp(month, last) > 0) continue;
        const x = at(month);
        candidates.push({ x: x + 3, tick: x, text: MONTHS[m - 1]!, anchor: 'start', datetime: ym(month) });
      }
    }
    const kept = fitTicks(candidates, TICK_SIZE, TICK_GAP, 0, WIDTH);
    const ticks: Tick[] = kept.map((c) => ({ x: r1(c.tick), text: c.text, textX: r1(c.x), anchor: c.anchor, weight: c.weight ?? '400', datetime: c.datetime }));
    // Grid lines at the years shown (a month's tick has no line of its own), and the latest year's start.
    const grid = new Set(ticks.filter((t, i) => t.anchor === 'start' && (i === 0 || !t.datetime.includes('-'))).map((t) => t.x));
    if (whole && sc.start.year < asOf.year) grid.add(r1(at({ year: asOf.year, month: 1 })));
    return { ticks, grid: [...grid].sort((a, b) => a - b) };
  }

  // The next column: the heading on the first lane's name line, then each item's wrapped title.
  const nextItems: NextItem[] = [];
  let y = (placed[0]?.top ?? AXIS_H) + NAME_H;
  for (const item of next) {
    const lines = wrap(item.title, WIDTH - NEXT_TEXT_X - 2, LABEL_SIZE);
    const centre = y + NEXT_LINE / 2;
    nextItems.push({ item, y: centre, lines: lines.map((text, i) => ({ text, y: baseline(centre + i * NEXT_LINE) })) });
    y += lines.length * NEXT_LINE + NEXT_ITEM_GAP;
  }
  const nextBottom = next.length > 0 ? y : 0;
  return {
    width: WIDTH,
    height: Math.ceil(Math.max(lanesBottom, nextBottom) + 4),
    lanes: placed,
    layers,
    next: nextItems,
    nextHeadingY: next.length > 0 ? placed[0]?.nameY ?? baseline(AXIS_H + NAME_H / 2 + 1) : undefined,
  };
}

/** A tick label's span on the axis. */
function box(c: { x: number; text: string; anchor: 'start' | 'end'; weight?: '400' | '600' }): { from: number; to: number } {
  const w = textWidth(c.text, TICK_SIZE, c.weight ?? '400');
  return c.anchor === 'start' ? { from: c.x, to: c.x + w } : { from: c.x - w, to: c.x };
}
const meets = (a: { from: number; to: number }, b: { from: number; to: number }) => a.from < b.to + TICK_GAP && b.from < a.to + TICK_GAP;

const r1 = (v: number) => Math.round(v * 10) / 10;
const cmp = (a: YearMonth, b: YearMonth) => a.year * 12 + a.month - (b.year * 12 + b.month);
const ym = (m: YearMonth) => `${m.year}-${String(m.month).padStart(2, '0')}`;

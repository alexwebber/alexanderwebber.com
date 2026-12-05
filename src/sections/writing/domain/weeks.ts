// A brief's week and dates (specs/005-writing/data-model.md, Brief.week): the week in words, the
// `datetime` values for its two `<time>` elements, the week's rules, and the previous and next briefs.
// A brief's id is the Friday it was drafted for, the last day of the week it covers; `week.from` is six
// days before it, or thirteen for a brief covering two weeks after a week with no items. The drafting
// window is capped at 14 days, so thirteen is the most (DECISIONS.md 2026-12-05).
//
// Pure, with no imports, so writing-sources' check-draft.ts can run it from a site checkout under
// Node's type stripping (check-brief.ts): erasable syntax only. Dates are YYYY-MM-DD strings, read as
// calendar dates (UTC arithmetic, so no time zone or daylight saving shift moves a day).

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The days `week.from` may be before `week.to`: one week, or two. */
export const WEEK_SPANS: readonly number[] = [6, 13];

export interface Week {
  from: string;
  to: string;
}

interface Day {
  year: number;
  month: number;
  day: number;
}

/** A YYYY-MM-DD calendar date, or undefined if it isn't one (2026-02-30 isn't). */
export function parseDay(date: string): Day | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return undefined;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return undefined;
  return { year, month, day };
}

function mustParse(date: string): Day {
  const day = parseDay(date);
  if (!day) throw new Error('weeks: not a YYYY-MM-DD date');
  return day;
}

/** "11 December 2026". */
export function dayText(date: string): string {
  const { year, month, day } = mustParse(date);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/**
 * The week in words: "5 to 11 December 2026"; "28 November to 4 December 2026" across months;
 * "26 December 2026 to 1 January 2027" across years.
 */
export function weekText(week: Week): string {
  const [from, to] = weekParts(week);
  return `${from} to ${to}`;
}

/**
 * The week's two halves in words, for its two `<time>` elements joined by "to": ["5", "11 December
 * 2026"], ["28 November", "4 December 2026"], ["26 December 2026", "1 January 2027"].
 */
export function weekParts(week: Week): [string, string] {
  const from = mustParse(week.from);
  const to = mustParse(week.to);
  if (from.year !== to.year) return [dayText(week.from), dayText(week.to)];
  if (from.month !== to.month) return [`${from.day} ${MONTHS[from.month - 1]}`, dayText(week.to)];
  return [String(from.day), dayText(week.to)];
}

/** The `datetime` attribute values of the week's two `<time>` elements: its first and last day. */
export function weekDatetimes(week: Week): [string, string] {
  mustParse(week.from);
  mustParse(week.to);
  return [week.from, week.to];
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const a = mustParse(from);
  const b = mustParse(to);
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000);
}

/**
 * What's wrong with a brief's week, by field:
 * - `week.to` `not-id`: it isn't the brief's id;
 * - `week.from` `span`: it isn't six or thirteen days before `week.to` (`days` says how many it is);
 * - either `not-a-date`: it isn't a calendar date (the schema says so too).
 */
export interface WeekIssue {
  field: 'week.from' | 'week.to';
  rule: 'not-id' | 'span' | 'not-a-date';
  days?: number;
}

export function weekIssues(id: string, week: Week): WeekIssue[] {
  const issues: WeekIssue[] = [];
  const fromOk = parseDay(week.from) !== undefined;
  const toOk = parseDay(week.to) !== undefined;
  if (!fromOk) issues.push({ field: 'week.from', rule: 'not-a-date' });
  if (!toOk) issues.push({ field: 'week.to', rule: 'not-a-date' });
  else if (week.to !== id) issues.push({ field: 'week.to', rule: 'not-id' });
  if (fromOk && toOk) {
    const days = daysBetween(week.from, week.to);
    if (!WEEK_SPANS.includes(days)) issues.push({ field: 'week.from', rule: 'span', days });
  }
  return issues;
}

/** The briefs before and after `id`, in date order (ids sort as dates); undefined at either end. */
export function neighbours<T extends { id: string }>(briefs: readonly T[], id: string): { previous: T | undefined; next: T | undefined } {
  const sorted = [...briefs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const at = sorted.findIndex((brief) => brief.id === id);
  if (at === -1) return { previous: undefined, next: undefined };
  return { previous: sorted[at - 1], next: sorted[at + 1] };
}

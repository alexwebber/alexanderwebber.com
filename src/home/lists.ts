// The two lists' end conditions (spec 006 T041; data-model.md *List item*, *Rules across entities*;
// research.md R13): an item with `until` a date shows up to and including the day before it, by the
// build day in Europe/London; `until: writing-live` shows until Writing has a published piece. A list
// left with no item isn't rendered, its heading included (the caller checks the length).
import type { HomeListItem } from './text.ts';

export interface ListContext {
  /** The build day, YYYY-MM-DD in Europe/London. */
  today: string;
  /** Writing has a published piece (writingHome().live). */
  writingLive: boolean;
}

/** Whether one item still shows on `today`. */
export function itemShows(item: Pick<HomeListItem, 'until'>, { today, writingLive }: ListContext): boolean {
  if (item.until === undefined) return true;
  if (item.until === 'writing-live') return !writingLive;
  return today < item.until;
}

/** The list's items that still show, in reading order. Empty: the list isn't rendered. */
export function visibleItems(list: { readonly items: readonly HomeListItem[] }, context: ListContext): HomeListItem[] {
  return list.items.filter((item) => itemShows(item, context));
}

// The lists' end conditions (spec 006 T041; data-model.md *List item*): a date shows up to and
// including the day before it; writing-live shows until Writing is live; an item without `until`
// always shows.
import { describe, expect, it } from 'vitest';
import { itemShows, visibleItems } from '../../../src/home/lists.ts';
import type { HomeListItem } from '../../../src/home/text.ts';

const item = (id: string, until?: string): HomeListItem => ({ id, text: `Made-up item ${id}.`, ...(until ? { until } : {}) });
const notLive = { writingLive: false };

describe('itemShows', () => {
  it('shows a dated item on the day before its date', () => {
    expect(itemShows(item('race', '2027-04-04'), { today: '2027-04-03', ...notLive })).toBe(true);
  });

  it('hides a dated item on its date and after', () => {
    expect(itemShows(item('race', '2027-04-04'), { today: '2027-04-04', ...notLive })).toBe(false);
    expect(itemShows(item('race', '2027-04-04'), { today: '2027-04-05', ...notLive })).toBe(false);
  });

  it('compares whole days across a month and year end', () => {
    expect(itemShows(item('x', '2027-01-01'), { today: '2026-12-31', ...notLive })).toBe(true);
    expect(itemShows(item('x', '2027-01-01'), { today: '2027-01-01', ...notLive })).toBe(false);
  });

  it('shows a writing-live item until Writing is live, then hides it', () => {
    expect(itemShows(item('writing', 'writing-live'), { today: '2026-12-20', writingLive: false })).toBe(true);
    expect(itemShows(item('writing', 'writing-live'), { today: '2026-12-20', writingLive: true })).toBe(false);
  });

  it('always shows an item without until', () => {
    expect(itemShows(item('site'), { today: '2099-01-01', writingLive: true })).toBe(true);
  });
});

describe('visibleItems', () => {
  const list = { items: [item('a'), item('race', '2027-04-04'), item('writing', 'writing-live'), item('b')] as [HomeListItem, ...HomeListItem[]] };

  it('keeps reading order and drops what has ended', () => {
    expect(visibleItems(list, { today: '2027-04-04', writingLive: true }).map((i) => i.id)).toEqual(['a', 'b']);
    expect(visibleItems(list, { today: '2027-04-03', writingLive: false }).map((i) => i.id)).toEqual(['a', 'race', 'writing', 'b']);
  });

  it('can leave a list empty, which the page then leaves out', () => {
    const ending = { items: [item('race', '2027-04-04')] as [HomeListItem] };
    expect(visibleItems(ending, { today: '2027-04-04', ...notLive })).toEqual([]);
  });
});

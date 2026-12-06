// A brief's week (spec 005, T026; data-model.md Brief.week): the week in words within a month,
// across months and across years; six- and thirteen-day weeks accepted, five and seven refused; `to`
// not the id refused; previous and next at both ends.
import { describe, expect, it } from 'vitest';
import { dayText, daysBetween, neighbours, parseDay, weekDatetimes, weekIssues, weekParts, weekText } from '../../../src/sections/writing/domain/weeks.ts';

describe('weekText', () => {
  it('within a month, across months and across years', () => {
    expect(weekText({ from: '2026-12-05', to: '2026-12-11' })).toBe('5 to 11 December 2026');
    expect(weekText({ from: '2026-11-28', to: '2026-12-04' })).toBe('28 November to 4 December 2026');
    expect(weekText({ from: '2026-12-26', to: '2027-01-01' })).toBe('26 December 2026 to 1 January 2027');
    expect(weekText({ from: '2026-12-12', to: '2026-12-25' })).toBe('12 to 25 December 2026');
  });

  it('splits into the two halves the page puts in <time> elements', () => {
    expect(weekParts({ from: '2026-12-05', to: '2026-12-11' })).toEqual(['5', '11 December 2026']);
    expect(weekParts({ from: '2026-11-28', to: '2026-12-04' })).toEqual(['28 November', '4 December 2026']);
    expect(weekParts({ from: '2026-12-26', to: '2027-01-01' })).toEqual(['26 December 2026', '1 January 2027']);
  });

  it('days in words, and the datetime values', () => {
    expect(dayText('2027-01-01')).toBe('1 January 2027');
    expect(weekDatetimes({ from: '2026-12-05', to: '2026-12-11' })).toEqual(['2026-12-05', '2026-12-11']);
    expect(() => dayText('2026-02-30')).toThrow();
  });
});

describe('dates', () => {
  it('parses calendar dates only, and counts days across a month, a year and a clock change', () => {
    expect(parseDay('2026-02-29')).toBeUndefined();
    expect(parseDay('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 });
    expect(parseDay('2026-12-1')).toBeUndefined();
    expect(daysBetween('2026-12-26', '2027-01-01')).toBe(6);
    expect(daysBetween('2027-03-26', '2027-04-01')).toBe(6);
    expect(daysBetween('2026-12-11', '2026-12-05')).toBe(-6);
  });
});

describe('weekIssues', () => {
  it('accepts six and thirteen days ending on the id', () => {
    expect(weekIssues('2026-12-11', { from: '2026-12-05', to: '2026-12-11' })).toEqual([]);
    expect(weekIssues('2026-12-11', { from: '2026-11-28', to: '2026-12-11' })).toEqual([]);
    expect(weekIssues('2027-01-01', { from: '2026-12-26', to: '2027-01-01' })).toEqual([]);
  });

  it('refuses five, seven and fourteen days', () => {
    expect(weekIssues('2026-12-11', { from: '2026-12-06', to: '2026-12-11' })).toEqual([{ field: 'week.from', rule: 'span', days: 5 }]);
    expect(weekIssues('2026-12-11', { from: '2026-12-04', to: '2026-12-11' })).toEqual([{ field: 'week.from', rule: 'span', days: 7 }]);
    expect(weekIssues('2026-12-11', { from: '2026-11-27', to: '2026-12-11' })).toEqual([{ field: 'week.from', rule: 'span', days: 14 }]);
  });

  it('refuses a week that does not end on the id', () => {
    expect(weekIssues('2026-12-11', { from: '2026-12-04', to: '2026-12-10' })).toEqual([{ field: 'week.to', rule: 'not-id' }]);
  });

  it('reports a date that isn’t one', () => {
    expect(weekIssues('2026-12-11', { from: '2026-12-5', to: '2026-12-11' })).toEqual([{ field: 'week.from', rule: 'not-a-date' }]);
  });
});

describe('neighbours', () => {
  const briefs = [{ id: '2026-12-18' }, { id: '2026-12-04' }, { id: '2026-12-11' }];
  it('previous and next in date order, whatever the input order', () => {
    expect(neighbours(briefs, '2026-12-11')).toEqual({ previous: { id: '2026-12-04' }, next: { id: '2026-12-18' } });
  });
  it('nothing before the first and after the last', () => {
    expect(neighbours(briefs, '2026-12-04')).toEqual({ previous: undefined, next: { id: '2026-12-11' } });
    expect(neighbours(briefs, '2026-12-18')).toEqual({ previous: { id: '2026-12-11' }, next: undefined });
    expect(neighbours([{ id: '2026-12-11' }], '2026-12-11')).toEqual({ previous: undefined, next: undefined });
    expect(neighbours(briefs, '2027-01-01')).toEqual({ previous: undefined, next: undefined });
  });
});

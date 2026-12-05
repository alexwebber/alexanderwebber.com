// Quotes in a brief (spec 005, T025; research.md R5; FR-011): 30 words from one source across two
// items pass and 31 fail; two sources at 30 each pass; a quote naming a source not in the manifest is
// reported. One definition of a word: whitespace-separated.
import { describe, expect, it } from 'vitest';
import { countWords, QUOTE_LIMIT, quoteTotals, unknownQuoteSources } from '../../../src/sections/writing/domain/quotes.ts';

const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i + 1}`).join(' ');

describe('countWords', () => {
  it('counts whitespace-separated runs, punctuation included', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
    expect(countWords('one')).toBe(1);
    expect(countWords("  agent's v1.2 — tool,\nbudgets\tnow ")).toBe(6);
  });
});

describe('quoteTotals', () => {
  it(`passes ${QUOTE_LIMIT} words from one source across two items, and marks the item where ${QUOTE_LIMIT + 1} passes it`, () => {
    const at = [{ id: 'a', quotes: [{ source: 's1', text: words(18) }] }, { id: 'b', quotes: [{ source: 's1', text: words(12) }] }];
    expect(quoteTotals(at)).toEqual([{ source: 's1', words: 30, over: undefined }]);
    const over = [{ id: 'a', quotes: [{ source: 's1', text: words(18) }] }, { id: 'b', quotes: [{ source: 's1', text: words(13) }] }];
    expect(quoteTotals(over)).toEqual([{ source: 's1', words: 31, over: 1 }]);
  });

  it('passes two sources at 30 each', () => {
    const items = [{ id: 'a', quotes: [{ source: 's1', text: words(30) }, { source: 's2', text: words(10) }] }, { id: 'b', quotes: [{ source: 's2', text: words(20) }] }];
    expect(quoteTotals(items)).toEqual([
      { source: 's1', words: 30, over: undefined },
      { source: 's2', words: 30, over: undefined },
    ]);
  });

  it('is empty for items without quotes', () => {
    expect(quoteTotals([{ id: 'a' }, { id: 'b', quotes: [] }])).toEqual([]);
  });
});

describe('unknownQuoteSources', () => {
  it('reports a quote naming a source not in the manifest, with its item and position', () => {
    const items = [{ id: 'a', quotes: [{ source: 's1', text: 'made up' }] }, { id: 'b', quotes: [{ source: 's1', text: 'made up' }, { source: 's9', text: 'made up' }] }];
    expect(unknownQuoteSources(items, ['s1', 's2'])).toEqual([{ item: 1, quote: 1, source: 's9' }]);
    expect(unknownQuoteSources(items, ['s1', 's9'])).toEqual([]);
  });
});

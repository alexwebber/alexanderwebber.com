// Quotes in a brief (specs/005-writing/research.md R5; FR-011): the words quoted from each manifest
// source across the whole brief, and the quotes naming a source the manifest doesn't list. Pure, with
// no imports, so writing-sources' check-draft.ts can run it from a site checkout under Node's type
// stripping (check-brief.ts): erasable syntax only.
//
// A word is a whitespace-separated run of characters, punctuation included ("agent's", "—" and
// "v1.2" are one word each). countWords is the one definition, used for quotes and for quoted spans in
// prose alike (prose.ts).

/** At most this many words may be quoted from one source in one brief (FR-011). */
export const QUOTE_LIMIT = 30;

/** The number of whitespace-separated words in `text`. */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

export interface QuoteInput {
  source: string;
  text: string;
}

export interface ItemQuotes {
  id: string;
  quotes?: readonly QuoteInput[];
}

export interface SourceQuotes {
  /** The manifest id quoted. */
  source: string;
  /** Words quoted from it across the brief. */
  words: number;
  /** The index of the item at which the running total first passed `limit`, if it did. */
  over: number | undefined;
}

/** The words quoted from each source across the brief's items, in the order sources are first quoted. */
export function quoteTotals(items: readonly ItemQuotes[], limit: number = QUOTE_LIMIT): SourceQuotes[] {
  const totals = new Map<string, SourceQuotes>();
  items.forEach((item, index) => {
    for (const quote of item.quotes ?? []) {
      const total = totals.get(quote.source) ?? { source: quote.source, words: 0, over: undefined };
      total.words += countWords(quote.text);
      if (total.words > limit && total.over === undefined) total.over = index;
      totals.set(quote.source, total);
    }
  });
  return [...totals.values()];
}

export interface UnknownQuoteSource {
  /** The item's index in the brief. */
  item: number;
  /** The quote's index in the item. */
  quote: number;
  source: string;
}

/** Every quote whose source isn't one of the manifest's ids. */
export function unknownQuoteSources(items: readonly ItemQuotes[], manifest: readonly string[]): UnknownQuoteSource[] {
  const known = new Set(manifest);
  const out: UnknownQuoteSource[] = [];
  items.forEach((item, index) => {
    (item.quotes ?? []).forEach((quote, q) => {
      if (!known.has(quote.source)) out.push({ item: index, quote: q, source: quote.source });
    });
  });
  return out;
}

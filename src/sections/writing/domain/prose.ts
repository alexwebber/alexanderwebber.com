// Writing's prose (specs/005-writing/data-model.md, Common fields: Prose; research.md R2): plain
// text in paragraphs (a blank line between), `*emphasis*`, and links only to the site's own pages
// (`[words](/writing/...)`). Every link to the outside world comes from a brief's structured
// `sources`, never from prose, so FR-010 is a check on data, not a scan of HTML.
//
// - parseProse turns text into paragraphs of text, emphasis and site-link nodes, for a component to
//   render with everything escaped (proseHtml does exactly that, as a string).
// - proseIssues finds each refusal of contracts/gate.md *No outside links in prose*.
// - quotedSpans counts the words of each double-quoted span ("..." or “...”), for *Undeclared
//   quotes* (more than QUOTED_SPAN_LIMIT is refused: declare it as a quote, so it is counted).
//
// Issues carry the rule, a line and a column, and spans a word count: never the text, which is
// unapproved until the owner's merge (contracts/content-files.md *Messages*).
//
// Pure, importing only ./quotes.ts (the one definition of a word), so writing-sources' check-draft.ts
// can run it from a site checkout under Node's type stripping: erasable syntax only.
import { countWords } from './quotes.ts';

/** A double-quoted span of more words than this in prose must be declared as a quote (FR-011). */
export const QUOTED_SPAN_LIMIT = 12;

export interface ProseText {
  type: 'text';
  text: string;
}
export interface ProseEmphasis {
  type: 'em';
  children: ProseInline[];
}
export interface ProseLink {
  type: 'link';
  /** A site path: one leading `/`, no host (isSitePath). */
  href: string;
  children: ProseInline[];
}
export type ProseInline = ProseText | ProseEmphasis | ProseLink;
/** One paragraph's inline nodes. */
export type ProseParagraph = ProseInline[];

/** A blank line (only spaces or tabs on it) between paragraphs. */
const PARAGRAPH_BREAK = /\n[ \t]*\n/;

/**
 * A site path: starts with one `/`, and isn't `//host` or `/\host` (which browsers treat as another
 * site), with no whitespace or backslash anywhere.
 */
export function isSitePath(href: string): boolean {
  return /^\/(?![/\\])[^\s\\]*$/.test(href);
}

const INLINE = /\[([^[\]\n]+)\]\(([^()\s]+)\)|\*(\S(?:[^*]*?\S)?)\*/g;

function inline(text: string, allowEm: boolean, allowLink: boolean): ProseInline[] {
  const out: ProseInline[] = [];
  const pushText = (value: string) => {
    if (value === '') return;
    const last = out.at(-1);
    if (last && last.type === 'text') last.text += value;
    else out.push({ type: 'text', text: value });
  };
  let at = 0;
  for (const match of text.matchAll(INLINE)) {
    pushText(text.slice(at, match.index));
    at = match.index + match[0].length;
    const [whole, label, href, emphasised] = match;
    if (label !== undefined && href !== undefined && allowLink && isSitePath(href)) {
      out.push({ type: 'link', href, children: inline(label, allowEm, false) });
    } else if (emphasised !== undefined && allowEm) {
      out.push({ type: 'em', children: inline(emphasised, false, allowLink) });
    } else {
      // Anything else (a link to another site, which proseIssues refuses) stays as text, escaped.
      pushText(whole);
    }
  }
  pushText(text.slice(at));
  return out;
}

/**
 * Paragraphs of text, emphasis and site links. Line breaks within a paragraph become spaces. A
 * Markdown link whose target isn't a site path is left as text, so nothing here can link out.
 */
export function parseProse(text: string): ProseParagraph[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(PARAGRAPH_BREAK)
    .map((paragraph) => paragraph.trim().replace(/\s*\n\s*/g, ' '))
    .filter((paragraph) => paragraph !== '')
    .map((paragraph) => inline(paragraph, true, true));
}

const ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** `text` with &, <, >, " and ' escaped for HTML text or a quoted attribute. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESCAPES[c]!);
}

function inlineHtml(nodes: readonly ProseInline[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'text') return escapeHtml(node.text);
      if (node.type === 'em') return `<em>${inlineHtml(node.children)}</em>`;
      return `<a href="${escapeHtml(node.href)}">${inlineHtml(node.children)}</a>`;
    })
    .join('');
}

/** The prose as HTML, one `<p>` per paragraph, every piece of text escaped. */
export function proseHtml(text: string): string {
  return parseProse(text)
    .map((paragraph) => `<p>${inlineHtml(paragraph)}</p>`)
    .join('');
}

/**
 * What a refusal found (contracts/gate.md *No outside links in prose*):
 * - `url`: an address with a scheme (`https://`, `http://`, any `<scheme>://`) or `mailto:`;
 * - `address`: a `www.` or `//host` address;
 * - `html`: an HTML tag (`<` followed by a letter, `/`, `!` or `?`);
 * - `link`: a Markdown link (or reference definition) whose target isn't a site path.
 */
export type ProseRule = 'url' | 'address' | 'html' | 'link';

export interface ProseIssue {
  rule: ProseRule;
  /** 1-based, in the field's text. */
  line: number;
  column: number;
}

/** How each rule reads in a message: never the text itself. */
export const PROSE_RULE_TEXT: Readonly<Record<ProseRule, string>> = {
  url: 'a web address',
  address: 'a web address',
  html: 'an HTML tag',
  link: 'a link to another site',
};

function position(text: string, index: number): { line: number; column: number } {
  const before = text.slice(0, index);
  return { line: before.split('\n').length, column: index - before.lastIndexOf('\n') };
}

const FINDERS: readonly [ProseRule, RegExp][] = [
  ['url', /\b[a-z][a-z0-9+.-]*:\/\//gi],
  ['url', /\bmailto:/gi],
  ['address', /\bwww\./gi],
  ['address', /(?<![\w:/])\/\/(?=[\w-])/g],
  ['html', /<[a-z/!?]/gi],
];
const MARKDOWN_LINK = /!?\[[^\]\n]*\]\(\s*([^)\s]*)[^)]*\)/g;
const REFERENCE_DEFINITION = /^[ \t]*\[[^\]\n]+\]:[ \t]*\S/gm;

/**
 * Each outside link, address or tag in `text`, in order of position. An address inside a refused
 * Markdown link or HTML tag is that link's or tag's finding, not another one.
 */
export function proseIssues(text: string): ProseIssue[] {
  const source = text.replace(/\r\n?/g, '\n');
  const found: { rule: ProseRule; index: number }[] = [];
  const spans: [number, number][] = [];
  for (const match of source.matchAll(MARKDOWN_LINK)) {
    if (isSitePath(match[1]!)) continue;
    found.push({ rule: 'link', index: match.index });
    spans.push([match.index, match.index + match[0].length]);
  }
  for (const match of source.matchAll(REFERENCE_DEFINITION)) {
    found.push({ rule: 'link', index: match.index });
    spans.push([match.index, source.indexOf('\n', match.index) === -1 ? source.length : source.indexOf('\n', match.index)]);
  }
  for (const match of source.matchAll(/<[a-z/!?][^>]*>?/gi)) spans.push([match.index, match.index + match[0].length]);
  const inside = (index: number) => spans.some(([from, to]) => index > from && index < to);
  for (const [rule, pattern] of FINDERS) {
    for (const match of source.matchAll(pattern)) if (rule === 'html' || !inside(match.index)) found.push({ rule, index: match.index });
  }
  return found
    .sort((a, b) => a.index - b.index)
    .filter((f, i, all) => i === 0 || all[i - 1]!.index !== f.index || all[i - 1]!.rule !== f.rule)
    .map((f) => ({ rule: f.rule, ...position(source, f.index) }));
}

export interface QuotedSpan {
  /** Words between the quotes (countWords). */
  words: number;
  /** Where the opening quote is, 1-based. */
  line: number;
  column: number;
}

const QUOTE_MARK = /["“”]/g;

/**
 * Each double-quoted span, straight (`"..."`) or curly (`“...”`), within a paragraph. Any double
 * quote mark opens a span and the next one closes it; a span still open at the end of its paragraph
 * runs to that end, so an unclosed quote can't hide a long one.
 */
export function quotedSpans(text: string): QuotedSpan[] {
  const source = text.replace(/\r\n?/g, '\n');
  const spans: QuotedSpan[] = [];
  let start = 0;
  const paragraphs: [number, number][] = [];
  for (const match of source.matchAll(new RegExp(PARAGRAPH_BREAK, 'g'))) {
    paragraphs.push([start, match.index]);
    start = match.index + match[0].length;
  }
  paragraphs.push([start, source.length]);
  for (const [from, to] of paragraphs) {
    const paragraph = source.slice(from, to);
    let open: number | undefined;
    for (const match of paragraph.matchAll(QUOTE_MARK)) {
      if (open === undefined) {
        open = match.index;
        continue;
      }
      spans.push({ words: countWords(paragraph.slice(open + 1, match.index)), ...position(source, from + open) });
      open = undefined;
    }
    if (open !== undefined) spans.push({ words: countWords(paragraph.slice(open + 1)), ...position(source, from + open) });
  }
  return spans;
}

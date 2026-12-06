// Writing's prose (spec 005, T024; data-model.md *Common fields: Prose*; contracts/gate.md *No outside
// links in prose*, *Undeclared quotes*): paragraphs, emphasis and site links parse; each outside-link
// form is refused alone; a 12-word quoted span passes and 13 words don't, straight and curly; and
// text is escaped when rendered. Made-up words only.
import { describe, expect, it } from 'vitest';
import { escapeHtml, isSitePath, parseProse, proseHtml, proseIssues, quotedSpans, QUOTED_SPAN_LIMIT } from '../../../src/sections/writing/domain/prose.ts';

const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i + 1}`).join(' ');

describe('parseProse', () => {
  it('splits paragraphs on blank lines and joins a paragraph’s lines with spaces', () => {
    expect(parseProse('One made-up line\nand its next.\n\n \nTwo.')).toEqual([[{ type: 'text', text: 'One made-up line and its next.' }], [{ type: 'text', text: 'Two.' }]]);
    expect(parseProse('A\r\n\r\nB')).toHaveLength(2);
    expect(parseProse('')).toEqual([]);
  });

  it('parses emphasis and site links, a link inside emphasis and emphasis inside a link', () => {
    expect(parseProse('Made *up* words, see [a brief](/writing/agentic-perspectives/2026-12-04/).')).toEqual([
      [
        { type: 'text', text: 'Made ' },
        { type: 'em', children: [{ type: 'text', text: 'up' }] },
        { type: 'text', text: ' words, see ' },
        { type: 'link', href: '/writing/agentic-perspectives/2026-12-04/', children: [{ type: 'text', text: 'a brief' }] },
        { type: 'text', text: '.' },
      ],
    ]);
    expect(parseProse('*see [it](/writing/)*')[0]).toEqual([{ type: 'em', children: [{ type: 'text', text: 'see ' }, { type: 'link', href: '/writing/', children: [{ type: 'text', text: 'it' }] }] }]);
    expect(parseProse('[*it*](/writing/)')[0]).toEqual([{ type: 'link', href: '/writing/', children: [{ type: 'em', children: [{ type: 'text', text: 'it' }] }] }]);
  });

  it('leaves a lone asterisk, spaced asterisks and a link to another site as text', () => {
    expect(parseProse('2 * 3 * 4')).toEqual([[{ type: 'text', text: '2 * 3 * 4' }]]);
    expect(parseProse('a * b')).toEqual([[{ type: 'text', text: 'a * b' }]]);
    for (const text of ['[x](https://example.com/)', '[x](//example.com/)', '[x](javascript:void)', '[x](/\\example.com)']) {
      expect(parseProse(text)).toEqual([[{ type: 'text', text }]]);
    }
  });
});

describe('isSitePath', () => {
  it('takes a path with one leading slash, and nothing that leaves the site', () => {
    for (const path of ['/', '/writing/', '/writing/agentic-perspectives/2026-12-11/#item-a', '/cv/?x=1']) expect(isSitePath(path)).toBe(true);
    for (const path of ['//example.com', '/\\example.com', 'https://example.com', 'writing/', '/a b', '']) expect(isSitePath(path)).toBe(false);
  });
});

describe('proseHtml: everything escaped', () => {
  it('escapes < and & and quotes in text, link text and addresses', () => {
    expect(proseHtml('1 < 2 & "made" \'up\' > 0')).toBe('<p>1 &lt; 2 &amp; &quot;made&quot; &#39;up&#39; &gt; 0</p>');
    expect(proseHtml('[a & b](/writing/?q="x"&y)')).toBe('<p><a href="/writing/?q=&quot;x&quot;&amp;y">a &amp; b</a></p>');
    expect(proseHtml('*<b>*')).toBe('<p><em>&lt;b&gt;</em></p>');
    expect(proseHtml('<script>made up</script>')).not.toMatch(/<script[\s>]/i);
  });

  it('wraps each paragraph in a p', () => {
    expect(proseHtml('A\n\nB')).toBe('<p>A</p><p>B</p>');
    expect(escapeHtml('<&>')).toBe('&lt;&amp;&gt;');
  });
});

describe('proseIssues: each outside-link form refused alone', () => {
  const cases: [string, string, string][] = [
    ['a bare URL', 'Made up https://example.com/x words.', 'url'],
    ['an http URL', 'Made up http://example.com words.', 'url'],
    ['another scheme', 'Made up ftp://example.com words.', 'url'],
    ['a mailto address', 'Write to mailto:someone@example.com today.', 'url'],
    ['a www. address', 'Made up www.example.com words.', 'address'],
    ['a //host address', 'Made up //example.com/x words.', 'address'],
    ['a Markdown link to another site', 'Made [up](https://example.com) words.', 'link'],
    ['a Markdown link to a relative path', 'Made [up](writing/) words.', 'link'],
    ['a Markdown link to /\\host', 'Made [up](/\\example.com) words.', 'link'],
    ['an image', 'Made ![up](https://example.com/a.png) words.', 'link'],
    ['a reference definition', 'Made up.\n[1]: example.com', 'link'],
    ['an <a> tag', 'Made <a href="/writing/">up</a> words.', 'html'],
    ['a <b> tag', 'Made <b>up</b> words.', 'html'],
    ['an upper-case tag', 'Made <B>up</B> words.', 'html'],
    ['a comment', 'Made <!-- up --> words.', 'html'],
  ];
  for (const [what, text, rule] of cases) {
    it(`refuses ${what} (${rule})`, () => {
      const issues = proseIssues(text);
      expect(issues.length).toBeGreaterThan(0);
      expect(issues.map((issue) => issue.rule)).toContain(rule);
    });
  }

  it('accepts site links, emphasis, a < with a space and plain words with dots', () => {
    expect(proseIssues('See [a brief](/writing/agentic-perspectives/2026-12-04/), *made up*; 1 < 2, and v1.2 of Node.js and/or more.')).toEqual([]);
  });

  it('gives a line and column, never the text', () => {
    expect(proseIssues('Made up.\n\nThen https://example.com here.')).toEqual([{ rule: 'url', line: 3, column: 6 }]);
    for (const issue of proseIssues('<b>secretword</b> https://secretword.example')) expect(Object.keys(issue).sort()).toEqual(['column', 'line', 'rule']);
  });

  it('reports a refused link or tag once, not the address inside it', () => {
    expect(proseIssues('Made [up](https://example.com) words.')).toEqual([{ rule: 'link', line: 1, column: 6 }]);
    expect(proseIssues('Made [up](//example.com) words.')).toEqual([{ rule: 'link', line: 1, column: 6 }]);
    expect(proseIssues('<a href="https://example.com">up</a>').map((i) => i.rule)).toEqual(['html', 'html']);
  });

  it('reports every finding, not only the first', () => {
    expect(proseIssues('https://example.com and https://example.org').map((i) => i.column)).toEqual([1, 25]);
  });
});

describe('quotedSpans', () => {
  it(`passes ${QUOTED_SPAN_LIMIT} words and counts ${QUOTED_SPAN_LIMIT + 1}, straight and curly`, () => {
    expect(quotedSpans(`He said "${words(12)}" today.`)).toEqual([{ words: 12, line: 1, column: 9 }]);
    expect(quotedSpans(`He said "${words(13)}" today.`)[0]!.words).toBe(13);
    expect(quotedSpans(`He said “${words(12)}” today.`)[0]!.words).toBe(12);
    expect(quotedSpans(`He said “${words(13)}” today.`)[0]!.words).toBe(13);
  });

  it('counts each span apart, and doesn’t join two short ones', () => {
    expect(quotedSpans(`"${words(8)}" and "${words(8)}"`).map((s) => s.words)).toEqual([8, 8]);
  });

  it('runs an unclosed quote to the end of its paragraph, and no further', () => {
    expect(quotedSpans(`An "unclosed ${words(13)}\n\nNext paragraph "${words(2)}".`).map((s) => s.words)).toEqual([14, 2]);
  });

  it('gives positions on later lines', () => {
    expect(quotedSpans('Made up.\n\nAnd "two words".')).toEqual([{ words: 2, line: 3, column: 5 }]);
  });
});

// The unlisted switch's pure parts (spec 004 T099; FR-004; quickstart.md §7): the settings read at
// config time, the sitemap's filter and the _headers block, both ways. tests/e2e/cv-launch.spec.ts
// builds a copy of the site each way.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cvSettings, cvSitemapFilter, unlistedHeaders, writeUnlistedHeaders } from '../../src/sections/cv/unlisted.ts';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'cv-unlisted-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const page = (body: string) => {
  mkdirSync(join(dir, 'data/cv'), { recursive: true });
  writeFileSync(join(dir, 'data/cv/page.yaml'), body);
};

describe('cvSettings', () => {
  it('has no CV and is unlisted without data/cv/page.yaml', () => {
    expect(cvSettings(dir)).toEqual({ exists: false, listed: false });
  });

  it.each([
    ['listed: false\n', false],
    ['listed: true\n', true],
    ['name: Ada\n', false],
    ['listed: "true"\n', false],
    ['listed: [unclosed\n', false],
    ['', false],
  ])('reads %j as listed %s', (body, listed) => {
    page(body);
    expect(cvSettings(dir)).toEqual({ exists: true, listed });
  });
});

describe('cvSitemapFilter', () => {
  const pages = ['https://alexanderwebber.com/', 'https://alexanderwebber.com/running/', 'https://alexanderwebber.com/cv/', 'https://alexanderwebber.com/cv/alexander-webber-cv.pdf', 'https://alexanderwebber.com/cv-preview/typical/'];

  it('leaves out /cv/ and its PDFs while unlisted, and nothing else', () => {
    expect(pages.filter(cvSitemapFilter(false))).toEqual(['https://alexanderwebber.com/', 'https://alexanderwebber.com/running/', 'https://alexanderwebber.com/cv-preview/typical/']);
  });

  it('keeps every page once listed', () => {
    expect(pages.filter(cvSitemapFilter(true))).toEqual(pages);
  });
});

describe('the _headers block', () => {
  it('tells search engines not to index the PDFs or the share image while unlisted', () => {
    expect(unlistedHeaders(false)).toMatch(/^\/cv\/\*\.pdf\n {2}X-Robots-Tag: noindex\n/m);
    expect(unlistedHeaders(false)).toMatch(/^\/og\/cv\.png\n {2}X-Robots-Tag: noindex\n/m);
    // Cloudflare's limits: one splat a rule, 2,000 characters a line (read 2026-12-01).
    for (const line of unlistedHeaders(false).split('\n')) {
      expect(line.length).toBeLessThan(2000);
      expect(line.split('*').length - 1).toBeLessThanOrEqual(1);
    }
  });

  it('is empty once listed, and writes nothing', () => {
    expect(unlistedHeaders(true)).toBe('');
    writeUnlistedHeaders(dir, true);
    expect(() => readFileSync(join(dir, '_headers'))).toThrow();
  });

  it('creates dist/_headers when the build copied none', () => {
    writeUnlistedHeaders(dir, false);
    expect(readFileSync(join(dir, '_headers'), 'utf8')).toBe(unlistedHeaders(false));
  });

  it("appends to what the build copied from public/, never overwriting it", () => {
    const existing = '/static/*\n  Cache-Control: max-age=60';
    writeFileSync(join(dir, '_headers'), existing);
    writeUnlistedHeaders(dir, false);
    expect(readFileSync(join(dir, '_headers'), 'utf8')).toBe(`${existing}\n\n${unlistedHeaders(false)}`);
  });
});

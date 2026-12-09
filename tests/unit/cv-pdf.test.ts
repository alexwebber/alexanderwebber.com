// The CV's PDF check (spec 004, T094; FR-019; contracts/gate.md *PDFs*; quickstart.md §6): a phone
// number planted alone in a PDF's text, its title and its author each fails, naming the file and where,
// never the number; an unreadable file fails; a clean PDF passes; import-cv refuses the same; and unpdf
// reads the made-up plain CV's headings as written, a word hyphenated across a line end left as it is.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { importCv } from '../../scripts/import-cv.ts';
import { validatePdfs } from '../../scripts/validate-data.ts';
import { readPdf } from '../../src/sections/cv/pdf.ts';
import { validateCv, validateCvPdfs } from '../../src/sections/cv/validate.ts';
import { formatIssue, type DataIssue } from '../../src/shared/storage/index.ts';
import { minimalPdf, smallExport, smallPdfs, writeCv, writeExport } from '../helpers/cv.ts';
import { REPO_ROOT, tempRepo, type TempRepo } from '../helpers/temp-repo.ts';

let repo: TempRepo;
beforeEach(() => {
  repo = tempRepo();
});
afterEach(() => repo.cleanup());

const PHONE = '07700 900123';
const PLAIN = 'data/cv/downloads/alexander-webber-cv.pdf';
const error = (field: string, message: string): DataIssue => ({ file: PLAIN, entry: 'download plain', field, message, severity: 'error' });

/** validateCvPdfs over smallExport() with the plain PDF's bytes replaced. */
async function pdfIssuesFor(plain: Uint8Array): Promise<DataIssue[]> {
  writeCv(repo.root, smallExport(), { ...smallPdfs(), 'pdfs/alexander-webber-cv.pdf': plain });
  return validateCvPdfs(repo.root);
}

describe('the PDF check', () => {
  it('passes clean PDFs', async () => {
    expect(await pdfIssuesFor(minimalPdf({ text: 'A made-up plain CV' }))).toEqual([]);
    expect(validateCv(repo.root)).toEqual([]);
  });

  it("passes the dates every PDF writer adds, and still fails a number planted beside one", async () => {
    // Word and most writers put D:YYYYMMDDHHmmSS dates in CreationDate and ModDate: a 14-digit run.
    const dates = { CreationDate: "D:20261124105008+00'00'", ModDate: 'D:20261124105011Z', Producer: 'A made-up writer 16.0' };
    expect(await pdfIssuesFor(minimalPdf({ text: 'A made-up plain CV', info: dates }))).toEqual([]);
    const planted = minimalPdf({ text: 'A made-up plain CV', info: { ...dates, ModDate: `D:20261124105011Z ${PHONE}` } });
    expect(await pdfIssuesFor(planted)).toEqual([error('metadata ModDate', 'has a phone number')]);
  });

  const cases: [string, Uint8Array, string][] = [
    ['in its text', minimalPdf({ text: `Call ${PHONE} for more` }), 'text'],
    ['in its title', minimalPdf({ text: 'A made-up plain CV', title: `A made-up CV ${PHONE}` }), 'metadata Title'],
    ['in its author', minimalPdf({ text: 'A made-up plain CV', author: `A made-up author, ${PHONE}` }), 'metadata Author'],
    ['on a later line of its text', minimalPdf({ text: [{ text: 'A made-up plain CV', size: 20 }, { text: 'Lorem ipsum dolor sit amet.' }, { text: `Phone: ${PHONE}` }] }), 'text'],
  ];
  for (const [where, bytes, field] of cases) {
    it(`fails a phone number ${where}, naming the file and the field, never the number`, async () => {
      const issues = await pdfIssuesFor(bytes);
      expect(issues).toEqual([error(field, 'has a phone number')]);
      expect(issues.map(formatIssue).join('\n')).not.toContain(PHONE);
      expect(issues.map(formatIssue).join('\n')).not.toContain('900123');
    });
  }

  it('fails a file that is not a readable PDF', async () => {
    expect(await pdfIssuesFor(new Uint8Array(Buffer.from('not a PDF, made up')))).toEqual([error('', "can't be read as a PDF")]);
    const truncated = minimalPdf({ text: 'A made-up plain CV' }).slice(0, 200);
    expect(await pdfIssuesFor(truncated)).toEqual([error('', "can't be read as a PDF")]);
  });

  it('runs in validate-data beside the synchronous rules, and not for a listed PDF that is missing', async () => {
    writeCv(repo.root, smallExport(), { ...smallPdfs(), 'pdfs/alexander-webber-cv.pdf': minimalPdf({ text: `Call ${PHONE}` }) });
    expect((await validatePdfs(repo.root)).map(formatIssue)).toEqual([formatIssue(error('text', 'has a phone number'))]);
    rmSync(join(repo.root, PLAIN));
    expect(await validateCvPdfs(repo.root)).toEqual([]);
    expect(validateCv(repo.root).map((i) => i.severity)).toEqual(['warning']);
  });

  it('is in import-cv: a phone number in an export PDF is refused, naming the file it would be written to', async () => {
    const from = writeExport(join(repo.root, 'export'), smallExport(), { ...smallPdfs(), 'pdfs/alexander-webber-cv.pdf': minimalPdf({ text: 'A made-up CV', author: PHONE }) });
    const result = await importCv({ from, rulesChecked: '2026-12-01', root: repo.root });
    expect(result).toEqual({ ok: false, lines: [`${PLAIN}: download plain: metadata Author: has a phone number`] });
  });
});

describe('unpdf on the made-up plain CV (quickstart.md §6)', () => {
  it('reads its headings as written, and keeps a word hyphenated across a line end as two lines', async () => {
    const plain = new Uint8Array(readFileSync(join(REPO_ROOT, 'tests/fixtures/cv-export/typical/pdfs/alexander-webber-cv.pdf')));
    const read = await readPdf(plain);
    const lines = read!.text.split('\n');
    for (const heading of ['A made-up plain CV', 'Made-up experience', 'Made-up education']) expect(lines).toContain(heading);
    expect(lines).toContain('Lorem ipsum dolor sit amet, the made-up consec-');
    expect(lines).toContain('tetur of a made-up role, sed do eiusmod tempor.');
    expect(read!.meta).toContainEqual(['Title', 'A made-up CV']);
    // The caller's bytes stay usable after PDF.js has read them.
    expect(plain.byteLength).toBeGreaterThan(0);
    writeFileSync(join(repo.root, 'copy.pdf'), plain);
    expect(await readPdf(new Uint8Array(readFileSync(join(repo.root, 'copy.pdf'))))).toEqual(read);
  });

  it('leaves a Node Buffer whole, as readFileSync gives it, so import-cv writes the PDF it read', async () => {
    // A file over 4 KB gets a Buffer of its own memory, which PDF.js takes over (a smaller one shares
    // Node's pool, which it can't, so the 1.5 KB fixtures never showed it). Buffer.slice() is a view,
    // not a copy: the real 137 KB CV was emptied, and import-cv wrote it as 0 bytes (9 Dec).
    const large = minimalPdf({ text: `A made-up CV${' lorem ipsum'.repeat(800)}` });
    expect(large.byteLength).toBeGreaterThan(8192);
    writeFileSync(join(repo.root, 'large.pdf'), large);
    const buffer = readFileSync(join(repo.root, 'large.pdf'));
    expect(await readPdf(buffer)).toBeDefined();
    expect(buffer.equals(large)).toBe(true);

    const from = writeExport(join(repo.root, 'export'), smallExport(), { ...smallPdfs(), 'pdfs/alexander-webber-cv.pdf': large });
    expect((await importCv({ from, rulesChecked: '2026-12-01', root: repo.root })).ok).toBe(true);
    expect(readFileSync(join(repo.root, PLAIN)).equals(large)).toBe(true);
    expect(await validateCvPdfs(repo.root)).toEqual([]);
  });
});

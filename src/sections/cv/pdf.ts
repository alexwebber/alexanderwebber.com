// The CV's PDF check (FR-019; research.md R9; contracts/gate.md *PDFs*): reads a PDF's text and its
// document metadata (the Info dictionary and any XMP) with unpdf, PDF.js's serverless build, and applies
// the phone patterns of domain/phone.ts to both. A file PDF.js can't open is an error. Used by
// validate.ts (validate-data and the build's first hook, through integration.ts) and by
// scripts/import-cv.ts for the export's PDFs.
//
// Messages name the file and where the number is (its text or a metadata field), never the match
// (contracts/content-files.md *Messages*).
import { extractText, getDocumentProxy, getMeta } from 'unpdf';
import { findPhone } from './domain/phone.ts';

export const PDF_PHONE = 'has a phone number';
export const PDF_UNREADABLE = "can't be read as a PDF";

/** PDF.js's verbosity: errors only, so a bad file doesn't print its warnings into a build log. */
const ERRORS_ONLY = 0;

export interface PdfText {
  /** Every page's text, pages joined by a line break. */
  text: string;
  /** Each metadata value that is text, by its field name: Info's `Title`, `Author`...; XMP's `dc:title`... */
  meta: [string, string][];
}

/** The PDF's text and metadata, or undefined when PDF.js can't open it. Never throws. */
export async function readPdf(bytes: Uint8Array): Promise<PdfText | undefined> {
  // PDF.js takes the buffer over, so it gets a copy and the caller's bytes stay usable. Not
  // bytes.slice(): on a Node Buffer (what readFileSync returns) that is a view of the same memory,
  // and PDF.js emptied the import's buffer before it was written (an empty PDF, 9 Dec).
  const pdf = await getDocumentProxy(new Uint8Array(bytes), { verbosity: ERRORS_ONLY }).catch(() => undefined);
  if (!pdf) return undefined;
  try {
    const { text } = await extractText(pdf, { mergePages: false });
    const { info, metadata } = await getMeta(pdf);
    const meta: [string, string][] = [];
    for (const [key, value] of Object.entries(info ?? {})) collect(meta, key, value);
    const xmp = metadata as { getAll?: () => Record<string, unknown> } | null;
    if (typeof xmp?.getAll === 'function') for (const [key, value] of Object.entries(xmp.getAll())) collect(meta, key, value);
    return { text: text.join('\n'), meta };
  } catch {
    return undefined;
  } finally {
    await pdf.loadingTask.destroy().catch(() => undefined);
  }
}

/** What's wrong with a PDF, as messages for the file's entry: unreadable, or a phone number in its text or a metadata field. */
export async function pdfProblems(bytes: Uint8Array): Promise<{ field: string; message: string }[]> {
  const read = await readPdf(bytes);
  if (!read) return [{ field: '', message: PDF_UNREADABLE }];
  const problems: { field: string; message: string }[] = [];
  if (findPhone(read.text).length > 0) problems.push({ field: 'text', message: PDF_PHONE });
  for (const [key, value] of read.meta) if (!PDF_DATE.test(value) && findPhone(value).length > 0) problems.push({ field: `metadata ${key}`, message: PDF_PHONE });
  return problems;
}

/**
 * A metadata value that is wholly a PDF date (`D:20261124105008+00'00'`, as every writer puts in
 * CreationDate and ModDate): its 14-digit run isn't a phone number. Anything else in the value, a
 * number planted after the date included, is still checked.
 */
export const PDF_DATE = /^D:\d{4}(\d{2}(\d{2}(\d{2}(\d{2}(\d{2})?)?)?)?)?(Z|[+-]\d{2}('\d{2}'?)?)?$/;

function collect(out: [string, string][], key: string, value: unknown): void {
  if (typeof value === 'string') out.push([key, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => collect(out, `${key}[${i}]`, v));
  else if (value !== null && typeof value === 'object') for (const [k, v] of Object.entries(value)) collect(out, `${key}.${k}`, v);
}

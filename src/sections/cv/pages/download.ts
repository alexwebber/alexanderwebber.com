// /cv/<file> (contracts/routes.md; FR-018, FR-020): each approved PDF present in data/cv/downloads/,
// served under its own file name, so a newer approved version replaces the old one at the same link.
// Injected by integration.ts beside /cv/ only when data/cv/page.yaml exists; a listed PDF that's
// missing gets no route (the store hides it with a warning).
import type { APIRoute, GetStaticPaths } from 'astro';
import { CvStore, type CvDownloadFile } from '../data/store/index.ts';

const store = new CvStore();

export const getStaticPaths = (() => (store.load()?.downloads ?? []).map((download) => ({ params: { file: download.file }, props: { download } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ download: CvDownloadFile }> = ({ props }) => pdfResponse(store, props.download);

/** A PDF's bytes as a response (shared with the previews' /cv-preview/<state>/<file>). */
export function pdfResponse(from: CvStore, download: CvDownloadFile): Response {
  return new Response(from.pdf(download), { headers: { 'Content-Type': 'application/pdf' } });
}

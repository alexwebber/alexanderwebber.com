// /cv-preview/<state>/<file> (SHELL_PREVIEW=1 only): each made-up state's PDFs, as /cv/<file> serves
// the real ones (src/sections/cv/pages/download.ts), so the previews' download links answer.
import type { APIRoute, GetStaticPaths } from 'astro';
import { pdfResponse } from '../../../src/sections/cv/pages/download.ts';
import type { CvDownloadFile } from '../../../src/sections/cv/data/store/index.ts';
import { PREVIEW_STATES, previewStore, type PreviewState } from './store.ts';

export const getStaticPaths = (() =>
  PREVIEW_STATES.flatMap((state) => (previewStore(state).load()?.downloads ?? []).map((download) => ({ params: { state, file: download.file }, props: { state, download } })))) satisfies GetStaticPaths;

export const GET: APIRoute<{ state: PreviewState; download: CvDownloadFile }> = ({ props }) => pdfResponse(previewStore(props.state), props.download);

// The CV section's Astro integration (specs/004-interactive-cv/research.md R1; contracts/routes.md).
// The CV exists only once data/cv/page.yaml does, checked from files while the config loads
// (cvExists), so no visitor can reach an empty page and nothing about the CV shows before the content
// PR: /cv/, /cv/<file> and the share image /og/cv.png are injected only then. The build's first hook
// loads CvStore and reads the PDFs (FR-019: a phone number in a PDF's text or metadata, or an
// unreadable PDF), so a bad or unapproved file stops the build before Astro empties dist/. While the
// CV is unlisted, the last hook adds the PDFs' noindex to dist/_headers (unlisted.ts; FR-004).
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { DataValidationError } from '../../shared/storage/index.ts';
import { CvStore, cvExists } from './data/store/index.ts';
import { cvSettings, cvSitemapFilter, writeUnlistedHeaders } from './unlisted.ts';
import { validateCvPdfs } from './validate.ts';

export { cvExists, cvSettings };

/** The sitemap's filter for the CV's settings as they are now (astro.config.mjs). */
export const sitemapFilter = (): ((page: string) => boolean) => cvSitemapFilter(cvSettings().listed);

export default function cv(): AstroIntegration {
  return {
    name: 'alexanderwebber:cv',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        if (!cvExists()) return;
        injectRoute({ pattern: '/cv', entrypoint: './src/sections/cv/pages/cv.astro' });
        injectRoute({ pattern: '/cv/[file]', entrypoint: './src/sections/cv/pages/download.ts' });
        injectRoute({ pattern: '/og/cv.png', entrypoint: './src/sections/cv/og/cv.png.ts' });
      },
      'astro:build:start': async () => {
        if (!cvExists()) return;
        new CvStore().load();
        const errors = (await validateCvPdfs(process.cwd())).filter((issue) => issue.severity === 'error');
        if (errors.length > 0) throw new DataValidationError(errors);
      },
      'astro:build:done': ({ dir }) => {
        const { exists, listed } = cvSettings();
        if (exists) writeUnlistedHeaders(fileURLToPath(dir), listed);
      },
    },
  };
}

// The CV section's Astro integration (specs/004-interactive-cv/research.md R1; contracts/routes.md).
// The CV exists only once data/cv/page.yaml does, checked from files while the config loads
// (cvExists), so no visitor can reach an empty page and nothing about the CV shows before the content
// PR: /cv/ and /cv/<file> are injected only then. The build's first hook loads CvStore and reads the
// PDFs (FR-019: a phone number in a PDF's text or metadata, or an unreadable PDF), so a bad or
// unapproved file stops the build before Astro empties dist/.
import type { AstroIntegration } from 'astro';
import { DataValidationError } from '../../shared/storage/index.ts';
import { CvStore, cvExists } from './data/store/index.ts';
import { validateCvPdfs } from './validate.ts';

export { cvExists };

export default function cv(): AstroIntegration {
  return {
    name: 'alexanderwebber:cv',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        if (!cvExists()) return;
        injectRoute({ pattern: '/cv', entrypoint: './src/sections/cv/pages/cv.astro' });
        injectRoute({ pattern: '/cv/[file]', entrypoint: './src/sections/cv/pages/download.ts' });
      },
      'astro:build:start': async () => {
        if (!cvExists()) return;
        new CvStore().load();
        const errors = (await validateCvPdfs(process.cwd())).filter((issue) => issue.severity === 'error');
        if (errors.length > 0) throw new DataValidationError(errors);
      },
    },
  };
}

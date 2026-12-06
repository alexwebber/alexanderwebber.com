// Writing's Astro integration (specs/005-writing/research.md R1, R3; contracts/routes.md). Writing
// exists only once data/writing/section.yaml does, checked from files while the config loads
// (writingExists), so nothing about it shows before the content PR: /writing/, the strand's intro
// /writing/agentic-perspectives/, each brief at /writing/agentic-perspectives/<YYYY-MM-DD>/, the feed
// /writing/feed.xml and the share images /og/writing.png, /og/writing-agentic-perspectives.png and
// /og/writing-brief-<YYYY-MM-DD>.png are injected only then. The sitemap lists the pages as soon as
// they exist (FR-002). The previews' routes are astro.config.mjs's (SHELL_PREVIEW=1 only).
//
// The build's first hook runs validateWriting over every Writing file (schemas, layout and every rule
// of contracts/gate.md for slice 1) and stops the build on any error, before Astro empties dist/. So a
// merged brief whose take is still `by: agent` can't publish, even through a PR merged while its Gate
// was red (`main` has no required checks: research.md R3), and the last good dist/ is left as it was.
// Warnings (fewer than three items) are printed and don't stop it. Messages name file, entry, field
// and rule, never Writing's text.
import type { AstroIntegration } from 'astro';
import { DataValidationError, formatIssue } from '../../shared/storage/index.ts';
import { writingExists } from './data/store/index.ts';
import { validateWriting } from './validate.ts';

export { writingExists };

/** The build's first check over `root`: warnings to `warn`, and a DataValidationError on any error. */
export function checkWritingBuild(root: string, warn: (message: string) => void): void {
  if (!writingExists(root)) return;
  const issues = validateWriting(root);
  for (const issue of issues) if (issue.severity === 'warning') warn(formatIssue(issue));
  const errors = issues.filter((issue) => issue.severity === 'error');
  if (errors.length > 0) throw new DataValidationError(errors);
}

export default function writing(): AstroIntegration {
  return {
    name: 'alexanderwebber:writing',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        if (!writingExists()) return;
        const pages = './src/sections/writing/pages';
        const og = './src/sections/writing/og';
        injectRoute({ pattern: '/writing', entrypoint: `${pages}/writing.astro` });
        injectRoute({ pattern: '/writing/agentic-perspectives', entrypoint: `${pages}/agentic-perspectives.astro` });
        injectRoute({ pattern: '/writing/agentic-perspectives/[date]', entrypoint: `${pages}/brief.astro` });
        injectRoute({ pattern: '/writing/feed.xml', entrypoint: `${pages}/feed.xml.ts` });
        injectRoute({ pattern: '/og/writing.png', entrypoint: `${og}/writing.png.ts` });
        injectRoute({ pattern: '/og/writing-agentic-perspectives.png', entrypoint: `${og}/writing.png.ts` });
        injectRoute({ pattern: '/og/writing-brief-[date].png', entrypoint: `${og}/brief.png.ts` });
      },
      'astro:build:start': ({ logger }) => {
        checkWritingBuild(process.cwd(), (message) => logger.warn(message));
      },
    },
  };
}

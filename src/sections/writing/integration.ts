// Writing's Astro integration (specs/005-writing/research.md R1, R3; contracts/routes.md). Writing
// exists only once data/writing/section.yaml does, checked from files while the config loads
// (writingExists), so nothing about it shows before the content PR. Its routes are added with the
// pages (T036); this slice has none.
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
      'astro:build:start': ({ logger }) => {
        checkWritingBuild(process.cwd(), (message) => logger.warn(message));
      },
    },
  };
}

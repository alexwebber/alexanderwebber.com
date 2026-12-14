// Module boundaries (T039, Principle VII; spec 006 T001): shared plumbing never imports a section
// or the home page, a section never imports another section or the home page, and the home page
// (src/home/**, the site's composition root) imports itself, shared plumbing and each section's
// home/ entry only. Nothing outside src/home/ imports it.
//
//   node scripts/check-boundaries.ts
import { readFileSync } from 'node:fs';
import { dirname, posix, resolve } from 'node:path';
import { isMain, walk } from './lib/walk.ts';

export interface BoundaryViolation {
  file: string;
  specifier: string;
  message: string;
}

const SOURCE = /\.(ts|tsx|js|mjs|cjs|astro|svelte|vue)$/;
const SPECIFIERS = [
  /\bimport\s+(?:type\s+)?(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]/g, // import x from '…', import '…'
  /\bexport\s+(?:type\s+)?[^'"`;]*?\s+from\s+['"]([^'"]+)['"]/g, // export … from '…'
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g, // import('…')
];

/** The section a repo path belongs to, or "shared", or "home", or undefined for anything else. */
function area(path: string): string | undefined {
  if (path.startsWith('src/shared/')) return 'shared';
  if (path.startsWith('src/home/')) return 'home';
  return /^src\/sections\/([^/]+)\//.exec(path)?.[1];
}

/** True when a repo path is inside a section's home/ entry folder (src/sections/<x>/home/**). */
function isSectionHomeEntry(path: string): boolean {
  return /^src\/sections\/[^/]+\/home(\/|$)/.test(path);
}

export function importsOf(source: string): string[] {
  return SPECIFIERS.flatMap((pattern) => [...source.matchAll(pattern)].map((m) => m[1]!));
}

function violation(from: string | undefined, to: string, target: string): string | undefined {
  if (to === from || to === 'shared') return undefined;
  if (to === 'home') return 'only src/home/ may import the home page';
  if (from === 'home') return isSectionHomeEntry(target) ? undefined : `the home page may import only section "${to}"'s home/ entry`;
  if (from === 'shared') return `shared plumbing must not import section "${to}"`;
  if (from) return `section "${from}" must not import section "${to}"`;
  return undefined;
}

export function checkBoundaries(root: string): BoundaryViolation[] {
  const violations: BoundaryViolation[] = [];
  for (const file of walk(root, 'src').filter((f) => SOURCE.test(f))) {
    const from = area(file);
    for (const specifier of importsOf(readFileSync(resolve(root, file), 'utf8'))) {
      // Relative specifiers resolve against the file; bare ones (packages) can't cross a boundary.
      const target = specifier.startsWith('.')
        ? posix.normalize(posix.join(dirname(file), specifier))
        : specifier.startsWith('/src/')
          ? specifier.slice(1)
          : undefined;
      if (!target) continue;
      const to = area(target.endsWith('/') ? target : `${target}/`) ?? area(target);
      if (!to) continue;
      const message = violation(from, to, target);
      if (message) violations.push({ file, specifier, message });
    }
  }
  return violations;
}

if (isMain(import.meta.url)) {
  const root = resolve(import.meta.dirname, '..');
  const violations = checkBoundaries(root);
  for (const v of violations) console.error(`error: ${v.file}: imports "${v.specifier}": ${v.message}`);
  console.log(`check-boundaries: ${violations.length} violation(s)`);
  if (violations.length > 0) process.exit(1);
}

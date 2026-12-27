/**
 * Runs the Astro CLI installed for the folder it is run in, with the arguments given. `/pr-ready`
 * builds the branch and, in a worktree inside the repo, its base on main; when the lockfile changed the
 * worktree has its own install. Naming the branch's Astro by its path built both with it, so an
 * Astro bump's changes to `dist/` read as "identical" (7.5.3's empty chunk, 2026-12-23). Resolving
 * from the folder finds the worktree's own install when it has one, and otherwise walks up to the repo's.
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { isMain } from '../lib/walk.ts';

/** The Astro CLI's file, as Node would find the package from `folder`. */
export function astroBin(folder: string): string {
  return join(dirname(createRequire(join(resolve(folder), 'package.json')).resolve('astro/package.json')), 'bin', 'astro.mjs');
}

if (isMain(import.meta.url)) {
  const result = spawnSync(process.execPath, [astroBin(process.cwd()), ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(result.status ?? 1);
}

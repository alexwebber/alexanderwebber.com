/**
 * Runs Vitest with the arguments given (`npm test`, `pr-ready`). On Windows a lower-case drive
 * letter in Vitest's own path (Git Bash after `cd /c/...`, or a VS Code terminal opened in `c:\`)
 * makes it load two copies of its runtime, and every file fails before its first test with
 * "Vitest failed to find the current suite" or "Cannot read properties of undefined (reading
 * 'config')" (vitest-dev/vitest#11872, open; an upper-case `root` doesn't help). This starts it
 * from an upper-case path. Elsewhere it changes nothing. Remove it once Vitest fixes the bug.
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const upperDrive = (path: string) => path.replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const cwd = upperDrive(process.cwd());
const result = spawnSync(process.execPath, [join(cwd, 'node_modules', 'vitest', 'vitest.mjs'), ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
});
process.exit(result.status ?? 1);

// Shared by the house scripts that a task calls by hand (commit-step, tick-tasks, resolve-lives,
// prove-fails, stop-dev-server). Node 22 or later, nothing else.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

/** A mistake in how the script was called, or a refusal: printed as one line, with its exit code. */
export class Refusal extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

/** Whether this module is the script Node was started with (through a symlink too), not an import. */
export function isMain(url) {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(url));
  } catch {
    return false;
  }
}

/** A list option given as `a,b`, given several times, or both. */
export function list(values) {
  return [values ?? []].flat().flatMap((v) => v.split(',')).map((v) => v.trim()).filter(Boolean);
}

/**
 * Runs a script's main with its options parsed (node:util's parseArgs, strict). A wrong option prints
 * the usage and exits 2; a Refusal prints its message and exits with its code. `main` returns the exit
 * code, or nothing for 0.
 */
export async function runMain({ usage, options }, main) {
  let values;
  try {
    ({ values } = parseArgs({ options: { ...options, help: { type: 'boolean', short: 'h' } }, strict: true }));
  } catch (error) {
    console.error(`${error.message}\n\n${usage}`);
    process.exitCode = 2;
    return;
  }
  if (values.help) {
    console.log(usage);
    return;
  }
  try {
    process.exitCode = (await main(values)) ?? 0;
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    console.error(error.message);
    process.exitCode = error.code;
  }
}

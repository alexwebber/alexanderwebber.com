// The private-terms list a drill runs with (spec 006 FR-016; DECISIONS.md, 16 Dec 2026). validate-data
// reads the list from the environment (src/shared/privacy/private-terms.ts), and warns when there is
// none, so a drill over a copy of the real data/ that asserts its exact warnings passed on the laptop
// (where C:\temp\private-terms.txt exists) and failed in CI's Playwright job (no list, by design: the
// secret goes only to the gate action's build and scan-privacy steps). A drill pins the list instead:
// one made-up term, found nowhere in the data, from the variable, with the file pointed at one that
// doesn't exist, so the real list is never read and the drill passes the same everywhere. The real
// page's check against the real list is the gate's and pr-ready's, not a drill's.
//
// pinDrillTerms(test) (Playwright) or pinDrillTerms({ beforeAll, afterAll }) (vitest) sets it in the
// process for the file's tests, before its other beforeAll hooks when called above them, so direct
// validateData calls, runGate and child builds (buildSite copies process.env) all see it; afterAll puts
// the environment back. The drills that test the no-list cases on purpose (home-guards.spec.ts) set
// their own.
import { join } from 'node:path';
import { REPO } from './scratch-site.ts';

/** A made-up private term: in no data file, no made-up text and no built page. */
export const DRILL_TERM = 'Brackenwold';

/** A terms file that doesn't exist, so the real one (C:\temp\private-terms.txt) is never read. */
export const NO_TERMS_FILE = join(REPO, 'test-results', 'no-such-private-terms.txt');

/** The made-up list, as the gate action passes one, on a build that won't be deployed. */
export const DRILL_TERMS_ENV: Readonly<Record<string, string | undefined>> = {
  PRIVATE_TERMS: `${DRILL_TERM}\n`,
  PRIVATE_TERMS_FILE: NO_TERMS_FILE,
  PRIVATE_TERMS_REQUIRED: undefined,
};

/** Sets `env` in process.env (undefined removes a name) and returns what puts the previous values back. */
export function setEnv(env: Readonly<Record<string, string | undefined>>): () => void {
  const saved = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]));
  const apply = (values: Record<string, string | undefined>) => {
    for (const [name, value] of Object.entries(values)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
  apply(env);
  return () => apply(saved);
}

interface Hooks {
  beforeAll(fn: () => void): void;
  afterAll(fn: () => void): void;
}

/** Pins the made-up list for the file's tests: call it above the file's own beforeAll. */
export function pinDrillTerms(hooks: Hooks, env: Readonly<Record<string, string | undefined>> = DRILL_TERMS_ENV): void {
  let restore: (() => void) | undefined;
  hooks.beforeAll(() => {
    restore = setEnv(env);
  });
  hooks.afterAll(() => {
    restore?.();
    restore = undefined;
  });
}

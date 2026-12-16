// The drills' made-up private-terms list (tests/helpers/drill-terms.ts; DECISIONS.md, 16 Dec 2026):
// pinned, it is what validate-data reads over a copy of the real data, wherever the drill runs, and
// the real list is never read; unpinned, the environment is as it was.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { validateData } from '../../scripts/validate-data.ts';
import { NO_LIST_WARNING, readPrivateTerms } from '../../src/shared/privacy/private-terms.ts';
import { formatIssue } from '../../src/shared/storage/errors.ts';
import { DRILL_TERM, DRILL_TERMS_ENV, NO_TERMS_FILE, pinDrillTerms, setEnv } from '../helpers/drill-terms.ts';
import { copySite, REPO } from '../helpers/scratch-site.ts';

describe('setEnv', () => {
  it('sets and removes names, then puts back what was there', () => {
    const names = ['AW_DRILL_SET', 'AW_DRILL_UNSET'];
    const before = names.map((name) => process.env[name]);
    process.env.AW_DRILL_UNSET = 'there before';
    try {
      const restore = setEnv({ AW_DRILL_SET: 'set', AW_DRILL_UNSET: undefined });
      expect(process.env.AW_DRILL_SET).toBe('set');
      expect('AW_DRILL_UNSET' in process.env).toBe(false);
      restore();
      expect('AW_DRILL_SET' in process.env).toBe(false);
      expect(process.env.AW_DRILL_UNSET).toBe('there before');
    } finally {
      names.forEach((name, i) => {
        if (before[i] === undefined) delete process.env[name];
        else process.env[name] = before[i];
      });
    }
  });
});

describe('the made-up term', () => {
  it('is in no tracked file but its helper and this test, so no data, made-up text or built page holds it', () => {
    const grep = () => execFileSync('git', ['grep', '-il', DRILL_TERM, '--', '.', ':!tests/helpers/drill-terms.ts', ':!tests/unit/drill-terms.test.ts'], { cwd: REPO, encoding: 'utf8' });
    expect(grep).toThrow(); // git grep exits 1 when nothing matches
  });
});

describe('pinDrillTerms', () => {
  let root: string;
  pinDrillTerms({ beforeAll, afterAll });

  beforeAll(() => {
    root = join(mkdtempSync(join(tmpdir(), 'aw-drill-terms-')), 'site');
    copySite(root);
  });
  afterAll(() => {
    if (root) rmSync(join(root, '..'), { recursive: true, force: true });
  });

  it('gives the made-up list from the variable, with the file pointed at one that does not exist', () => {
    expect(readPrivateTerms()).toEqual({ terms: [DRILL_TERM], source: { kind: 'variable' } });
    expect(process.env.PRIVATE_TERMS_FILE).toBe(NO_TERMS_FILE);
    expect('PRIVATE_TERMS_REQUIRED' in process.env).toBe(false);
    expect(DRILL_TERMS_ENV.PRIVATE_TERMS_REQUIRED).toBeUndefined();
  });

  it("so validate-data over a copy of the real data has a list, and doesn't warn for want of one", () => {
    const warnings = validateData(root).filter((i) => i.severity === 'warning').map(formatIssue);
    expect(warnings.filter((w) => w.includes(NO_LIST_WARNING))).toEqual([]);
  });
});

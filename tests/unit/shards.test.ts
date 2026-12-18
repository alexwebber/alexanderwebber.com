import { describe, expect, it } from 'vitest';
import { lineOf, plan, readTests, SLOW_MS, timingsFrom, type ListedTest, type Timings } from '../../scripts/process/shards.ts';

const t = (project: string, file: string, ...titles: string[]): ListedTest => ({ project, file, titles });
const none: Timings = { files: {}, slow: {} };

describe('readTests', () => {
  it('reads the title path below the file, with each project and the last result', () => {
    const report = {
      suites: [
        {
          title: 'e2e\\a.spec.ts',
          file: 'e2e/a.spec.ts',
          specs: [{ title: 'top', tests: [{ projectName: 'desktop', results: [{ duration: 5, status: 'passed' }] }] }],
          suites: [
            {
              title: 'group',
              file: 'e2e/a.spec.ts',
              specs: [{ title: 'inner', tests: [{ projectName: 'mobile-360', results: [{ duration: 1, status: 'failed' }, { duration: 2, status: 'skipped' }] }] }],
            },
          ],
        },
      ],
    };
    expect(readTests(report)).toEqual([
      { project: 'desktop', file: 'e2e/a.spec.ts', titles: ['top'], ms: 5, skipped: false },
      { project: 'mobile-360', file: 'e2e/a.spec.ts', titles: ['group', 'inner'], ms: 2, skipped: true },
    ]);
    expect(lineOf(readTests(report)[1])).toBe('[mobile-360] › e2e/a.spec.ts › group › inner');
  });
});

describe('timingsFrom', () => {
  it('averages a file per project, skipped tests included, and keeps slow tests by their own time', () => {
    const tests = [
      { ...t('desktop', 'a', 'x'), ms: 100 },
      { ...t('desktop', 'a', 'y'), ms: 0, skipped: true },
      { ...t('desktop', 'a', 'slow'), ms: SLOW_MS + 4 },
      { ...t('mobile-360', 'a', 'x'), ms: 40 },
    ];
    expect(timingsFrom(tests)).toEqual({
      files: { 'desktop a': 50, 'mobile-360 a': 40 },
      slow: { '[desktop] › a › slow': SLOW_MS },
    });
  });
});

describe('plan', () => {
  const tests = Array.from({ length: 40 }, (_, i) => t(i % 2 ? 'desktop' : 'mobile-360', `f${i % 5}`, `test ${i}`));
  const timings: Timings = { files: { 'mobile-360 f0': 900, 'desktop f1': 100 }, slow: { '[mobile-360] › f2 › test 2': 20000 } };

  it('puts every test in exactly one shard', () => {
    const shards = plan(tests, timings, 4);
    const lines = shards.flat().map(lineOf);
    expect(lines).toHaveLength(tests.length);
    expect(new Set(lines)).toEqual(new Set(tests.map(lineOf)));
  });

  it('gives every job the same split, whatever order the listing comes in', () => {
    const a = plan(tests, timings, 4).map((s) => s.map(lineOf).sort());
    const b = plan([...tests].reverse(), timings, 4).map((s) => s.map(lineOf).sort());
    expect(b).toEqual(a);
  });

  it('balances by expected time, not count: a slow test gets a shard to itself', () => {
    const shards = plan(tests, timings, 4);
    const alone = shards.find((s) => s.some((x) => lineOf(x) === '[mobile-360] › f2 › test 2'))!;
    expect(alone).toHaveLength(1);
  });

  it('keeps tests whose lines would select each other in one shard', () => {
    const clash = [t('desktop', 'f', 'same'), t('desktop', 'f', 'same'), t('desktop', 'f', 'group'), t('desktop', 'f', 'group', 'inner')];
    for (const s of plan(clash, none, 4)) {
      const lines = s.map(lineOf);
      if (lines.includes('[desktop] › f › same')) expect(lines.filter((l) => l === '[desktop] › f › same')).toHaveLength(2);
      if (lines.includes('[desktop] › f › group')) expect(lines).toContain('[desktop] › f › group › inner');
    }
  });

  it('refuses a title holding the separator', () => {
    expect(() => plan([t('desktop', 'f', 'a › b')], none, 2)).toThrow(/separator/);
  });
});

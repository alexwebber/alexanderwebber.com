// The site's own process helpers (scripts/process/lib.ts) and its settings for the house process scripts
// (process/hooks.ts): the pytest mapping, the suites pr-ready picks, and the main check's two rules.
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import hooks from '../../process/hooks.ts';
import { directCommits, suitesFor } from '../../.specify/extensions/house-process/scripts/node/process/lib.mjs';
import { astroBin } from '../../scripts/process/astro.ts';
import { parseMainLog, REFRESH_EMAIL, touchedTests, writingRefreshCommits, type MainCommit } from '../../scripts/process/lib.ts';

describe('the suites pr-ready picks (hooks.suites)', () => {
  const picks = (files: string[]) => suitesFor(hooks.suites, files).map((s: { name: string }) => s.name);

  it('runs nothing for docs and process notes', () => {
    expect(picks(['DECISIONS.md', 'PROJECT_MEMORY.md', 'specs/003-journey-story/tasks.md', '.claude/skills/x/SKILL.md'])).toEqual([]);
  });

  it('runs everything but pytest for a page change', () => {
    expect(picks(['src/sections/running/pages/index.astro'])).toEqual(['unit', 'astro-check', 'e2e', 'gate']);
  });

  it('adds pytest when a schema changes', () => {
    expect(picks(['schemas/owner/goals.schema.json'])).toEqual(['unit', 'astro-check', 'pytest', 'e2e', 'gate']);
  });

  it('runs unit tests and astro check, not e2e, for a process script', () => {
    expect(picks(['scripts/process/lib.ts'])).toEqual(['unit', 'astro-check', 'gate']);
    expect(picks(['tests/unit/format.test.ts'])).toEqual(['unit', 'astro-check']);
  });

  it('runs unit tests for a workflow and the gate for its action', () => {
    expect(picks(['.github/workflows/refresh.yml'])).toEqual(['unit']);
    expect(picks(['.github/actions/gate/action.yml'])).toEqual(['unit', 'gate']);
  });

  it('runs every suite for a dependency bump', () => {
    expect(picks(['package.json', 'package-lock.json'])).toEqual(['unit', 'astro-check', 'e2e', 'gate']);
  });
});

describe('touchedTests', () => {
  const pytestFiles = new Map([
    ['tests/unit/test_health.py', 'from awingest.process.health import build_series\n'],
    ['tests/unit/test_pipeline.py', 'from awingest.process import elevation, health\nfrom awingest.process.pipeline import run\n'],
    ['tests/unit/test_fundraising.py', 'from awingest.fundraising.read import read_page\n'],
    ['tests/unit/test_provider_base.py', 'from awingest.providers.base import Provider\n'],
    ['tests/contract/test_alerts.py', 'import awingest.alerts\n'],
  ]);

  it('gives vitest everything outside ingest/', () => {
    const { vitest, pytest } = touchedTests(['src/lib/format.ts', 'DECISIONS.md', 'ingest/src/awingest/cli.py'], pytestFiles);
    expect(vitest).toEqual(['src/lib/format.ts', 'DECISIONS.md']);
    expect(pytest).toEqual([]);
  });

  it('runs a changed test file, and a module by its name or its imports', () => {
    expect(touchedTests(['ingest/tests/unit/test_pipeline.py'], pytestFiles).pytest).toEqual(['tests/unit/test_pipeline.py']);
    expect(touchedTests(['ingest/src/awingest/process/health.py'], pytestFiles).pytest).toEqual(['tests/unit/test_health.py', 'tests/unit/test_pipeline.py']);
    expect(touchedTests(['ingest/src/awingest/providers/base.py'], pytestFiles).pytest).toEqual(['tests/unit/test_provider_base.py']);
  });

  it('maps a module in a package to the package test, and an __init__ to its package', () => {
    expect(touchedTests(['ingest/src/awingest/fundraising/publish.py'], pytestFiles).pytest).toEqual(['tests/unit/test_fundraising.py']);
    expect(touchedTests(['ingest/src/awingest/fundraising/__init__.py'], pytestFiles).pytest).toEqual(['tests/unit/test_fundraising.py']);
  });

  it("doesn't take a longer module name for the changed one", () => {
    // awingest.alerts must not match awingest.alerts_extra, nor awingest.process.health match awingest.process.healthy.
    const files = new Map([['tests/unit/test_x.py', 'import awingest.process.healthy\n']]);
    expect(touchedTests(['ingest/src/awingest/process/health.py'], files).pytest).toEqual([]);
  });

  it('lists ingest changes no test maps to', () => {
    const { pytest, unmapped } = touchedTests(['ingest/tests/conftest.py', 'ingest/uv.lock', 'ingest/src/awingest/yaml12.py', 'ingest/tests/unit/test_gone.py'], pytestFiles);
    expect(pytest).toEqual([]);
    expect(unmapped).toEqual(['ingest/tests/conftest.py', 'ingest/uv.lock', 'ingest/src/awingest/yaml12.py']);
  });
});

type Row = { sha: string; parents: string; author: string; committer?: string; subject: string; files?: string[] };
const log = (rows: Row[], date: string) =>
  rows.map((r) => `\x1e${r.sha}\x1f${r.parents}\x1f${r.author}\x1f${r.committer ?? r.author}\x1f${date}\x1f${r.subject}\n\n${(r.files ?? []).join('\n')}\n`).join('');
/**
 * The house main check with the site's rule (hooks.mainCommits), plus the given bootstrap shas. The rule is
 * applied as a second filter, which is what directCommits does with it: lib.mjs has no JSDoc, so TypeScript
 * reads its `allow` parameter as taking no argument.
 */
const direct = (text: string, allowed: string[] = []) =>
  directCommits(parseMainLog(text), [...hooks.mainCommits.allowed, ...allowed])
    .filter((c: MainCommit) => !hooks.mainCommits.allow(c))
    .map((c: MainCommit) => c.sha);

describe("main's commits (owner, 2026-11-19; hooks.mainCommits)", () => {
  it('passes merged PRs, Refresh data commits, the root and the allowed bootstrap', () => {
    const text = log(
      [
        { sha: 'm1', parents: 'a1 b1', author: 'owner@example.com', committer: 'noreply@github.com', subject: 'Merge pull request #152 from alexwebber/fix/x' },
        { sha: 'r1', parents: 'm1', author: REFRESH_EMAIL, subject: 'data: publish running data', files: ['data/running/published/runs/2026/a.json', 'data/running/published/manifest.json'] },
        { sha: 'boot', parents: 'root', author: 'owner@example.com', subject: 'Bootstrap' },
        { sha: 'root', parents: '', author: 'owner@example.com', subject: 'First' },
      ],
      '2026-11-19',
    );
    expect(parseMainLog(text)[1]!.files).toHaveLength(2);
    expect(direct(text, ['boot'])).toEqual([]);
  });

  it('allows the two commits from before PRs began', () => {
    expect(hooks.mainCommits.allowed).toEqual(['cefdf9547b22d08c01530116f671e02701c5a171', 'ae630dcdb8f2d794c626343daba90364c48d8721']);
  });

  it('flags a direct push, a merge not made by GitHub, and a "Refresh" commit outside the published data', () => {
    const text = log(
      [
        { sha: 'd1', parents: 'm1', author: 'owner@example.com', subject: 'fix: straight to main', files: ['src/a.ts'] },
        { sha: 'm1', parents: 'a1 b1', author: 'owner@example.com', subject: "Merge branch 'x'" },
        { sha: 'r2', parents: 'r1', author: REFRESH_EMAIL, subject: 'data: publish running data', files: ['data/running/published/a.json', 'src/b.ts'] },
        { sha: 'r1', parents: 'x', author: 'someone@example.com', subject: 'data: publish running data', files: ['data/running/published/a.json'] },
      ],
      '2026-11-19',
    );
    expect(direct(text)).toEqual(['d1', 'm1', 'r2', 'r1']);
  });
});

describe("main's commits: Writing's files (spec 005, FR-016)", () => {
  it('flags a Refresh commit touching data/writing/, whatever its subject, and nothing else', () => {
    const text = log(
      [
        { sha: 'w2', parents: 'w1', author: REFRESH_EMAIL, subject: 'data: publish running data', files: ['data/running/published/a.json', 'data/writing/agentic-perspectives/briefs/2026-12-11.yaml'] },
        { sha: 'w1', parents: 'm1', author: REFRESH_EMAIL, subject: 'writing: a brief', files: ['data/writing/section.yaml'] },
        { sha: 'm1', parents: 'a1 b1', author: 'owner@example.com', committer: 'noreply@github.com', subject: 'Merge pull request #190 from alexwebber/x', files: ['data/writing/agentic-perspectives/briefs/2026-12-11.yaml'] },
        { sha: 'r1', parents: 'x', author: REFRESH_EMAIL, subject: 'data: publish running data', files: ['data/running/published/a.json'] },
      ],
      '2026-12-11',
    );
    expect(writingRefreshCommits(parseMainLog(text)).map((c) => c.sha)).toEqual(['w2', 'w1']);
    // The house main check flags them too: session-start prints both.
    expect(direct(text)).toEqual(['w2', 'w1']);
  });
});

describe('the Astro each side of the build comparison uses (astroBin, hooks.build)', () => {
  let repo: string;
  const install = (folder: string) => {
    const astro = join(folder, 'node_modules', 'astro');
    mkdirSync(astro, { recursive: true });
    writeFileSync(join(astro, 'package.json'), '{"name":"astro","version":"0.0.0"}');
    return join(astro, 'bin', 'astro.mjs');
  };
  // Two worktrees, as Node remembers where it found a package for each folder.
  const worktree = (name: string) => {
    const folder = join(repo, '.process', name);
    mkdirSync(folder, { recursive: true });
    return folder;
  };
  beforeAll(() => {
    repo = realpathSync(mkdtempSync(join(tmpdir(), 'astro-bin-')));
  });
  afterAll(() => rmSync(repo, { recursive: true, force: true }));

  it("uses a worktree's own install when it has one, and the repo's when it doesn't", () => {
    const repos = install(repo);
    const withInstall = worktree('own');
    const own = install(withInstall);
    expect(astroBin(repo)).toBe(repos);
    expect(astroBin(withInstall)).toBe(own);
    expect(astroBin(worktree('bare'))).toBe(repos);
  });

  it("never names one install's Astro in the build command", () => {
    expect(hooks.build.command).not.toContain('node_modules');
  });
});

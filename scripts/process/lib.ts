// The site's own helpers beside the house process scripts (session-start, pr-ready and after-merge come
// from software-factory's house-process extension; this site's settings are in process/hooks.ts). What is
// left here is the site's: its pytest mapping, Writing's main check, and `run` for screenshots.ts.
// Pure functions are exported for tests/unit/process-lib.test.ts.
import { execFileSync } from 'node:child_process';

export const SITE = 'https://alexanderwebber.com';
export const REPO = 'alexwebber/alexanderwebber.com';

/** Runs a command and returns its stdout. Throws with the command's stderr on failure. */
export function run(cmd: string, args: string[], cwd?: string): string {
  try {
    return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 });
  } catch (error) {
    const stderr = String((error as { stderr?: unknown }).stderr ?? '').trim();
    throw new Error(`${cmd} ${args[0] ?? ''} failed: ${stderr.split(/\r?\n/, 1)[0] || (error as Error).message}`);
  }
}

// --- The touched files' tests (pr-ready's default, through process/hooks.ts) ---------------------

export interface TouchedTests {
  /** Repo-relative files for `vitest related`: everything the branch changed outside ingest/. */
  vitest: string[];
  /** Test files to run, relative to ingest/. */
  pytest: string[];
  /** Changed ingest/ files that no test is mapped to (conftest, fixtures, the lock file): CI runs them all. */
  unmapped: string[];
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The tests pr-ready runs by default for a branch that changed `files` (repo-relative). vitest finds
 * its own (`vitest related`); pytest runs a changed test file, and for a changed module under
 * ingest/src/ every test file named after it or its package (`test_<name>.py`) or importing it.
 * `pytestFiles` maps each test file under ingest/tests/ (relative to ingest/) to its text.
 */
export function touchedTests(files: string[], pytestFiles: Map<string, string>): TouchedTests {
  const pytest = new Set<string>();
  const unmapped: string[] = [];
  for (const file of files.filter((f) => f.startsWith('ingest/'))) {
    const local = file.slice('ingest/'.length);
    if (/^tests\/(.+\/)?test_[^/]+\.py$/.test(local)) {
      if (pytestFiles.has(local)) pytest.add(local);
      continue;
    }
    const module = /^src\/(awingest(?:\/[^/]+)*)\.py$/.exec(local);
    if (!module) {
      unmapped.push(file);
      continue;
    }
    // awingest/process/health -> awingest.process.health; a package's __init__ is the package.
    const parts = module[1]!.split('/');
    if (parts.at(-1) === '__init__') parts.pop();
    const name = parts.at(-1)!;
    const parent = parts.length > 2 ? parts.at(-2)! : undefined;
    const names = new Set([`test_${name}.py`, ...(parent ? [`test_${parent}.py`] : [])]);
    const dotted = escapeRegExp(parts.join('.'));
    const imports = [new RegExp(`\\b${dotted}\\b`)];
    if (parts.length > 1) {
      imports.push(new RegExp(`from\\s+${escapeRegExp(parts.slice(0, -1).join('.'))}\\s+import\\s+[^\\n]*\\b${escapeRegExp(name)}\\b`));
    }
    let found = false;
    for (const [test, text] of pytestFiles) {
      if (names.has(test.split('/').at(-1)!) || imports.some((re) => re.test(text))) {
        pytest.add(test);
        found = true;
      }
    }
    if (!found) unmapped.push(file);
  }
  return { vitest: files.filter((f) => !f.startsWith('ingest/')), pytest: [...pytest].sort(), unmapped };
}

// --- main's commits -------------------------------------------------------------------------------
// The site's main can't require pull requests: GitHub won't let GitHub Actions bypass a ruleset on a
// personal-account repo, and Refresh commits data with its GITHUB_TOKEN (owner, 2026-11-19). So the house
// session-start checks every commit on main's first-parent line, and process/hooks.ts's `mainCommits`
// allows a Refresh data commit touching only the published data, and the bootstrap commits before PRs.

export interface MainCommit {
  sha: string;
  parents: string[];
  authorEmail: string;
  committerEmail: string;
  date: string;
  subject: string;
  files: string[];
}

/** The commits from `git log --first-parent --name-only --format=%x1e%H%x1f%P%x1f%ae%x1f%ce%x1f%cs%x1f%s`. */
export function parseMainLog(text: string): MainCommit[] {
  return text
    .split('\x1e')
    .filter((block) => block.trim())
    .map((block) => {
      const [head = '', ...rest] = block.split('\n');
      const [sha = '', parents = '', authorEmail = '', committerEmail = '', date = '', subject = ''] = head.split('\x1f');
      return { sha, parents: parents ? parents.split(' ') : [], authorEmail, committerEmail, date, subject, files: rest.map((f) => f.trim()).filter(Boolean) };
    });
}

export const REFRESH_EMAIL = '41898282+github-actions[bot]@users.noreply.github.com';
export const PUBLISHED_DATA = 'data/running/published/';
export const WRITING_DATA = 'data/writing/';

/**
 * Refresh's commits on main that touch Writing's files (specs/005-writing/research.md R3, contracts/gate.md
 * *Main check*, FR-016): a brief reaches main only through the owner's merge of its PR, so any bot commit
 * there is an incident, whatever its subject, even one the house main check would also flag.
 */
export function writingRefreshCommits(commits: MainCommit[]): MainCommit[] {
  return commits.filter((c) => c.authorEmail === REFRESH_EMAIL && c.files.some((f) => f.startsWith(WRITING_DATA)));
}

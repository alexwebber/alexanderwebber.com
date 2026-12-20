#!/usr/bin/env node
// Session-start checks, in one report (speckit.house-process.session-start). Read-only, except that
// it fetches and fast-forwards a clean local `main`, so the auto-loaded PROJECT_MEMORY.md is current.
//
//   node .specify/extensions/house-process/scripts/node/process/session-start.mjs
//
// Sections: git; main's commits (each a merged PR); main's workflows; worktrees (merged ones, new ones,
// folders gone); open issues; security alerts; pull requests (open, those the agent merged itself in the
// last week, and recently merged with unticked boxes); versions (the project's core packages, and software-factory's check-versions); dated
// triggers (process/triggers.yaml); skill candidates (process/skill-candidates.yaml); and the
// project's own sections from its hooks. A section that can't run says UNAVAILABLE and the rest carry
// on; lines needing action start with "!". Exits 0: the report is for reading, not a gate.
//
// Settings (process/hooks.ts): coreNpm, holds, settled, mainCommits, timeZone,
// sections['session-start']. SOFTWARE_FACTORY_DIR names software-factory's checkout (default: a
// software-factory folder beside the project).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  branchState,
  checkboxes,
  directCommits,
  dueTriggers,
  has,
  loadContext,
  MAIN_LOG_FORMAT,
  makeReport,
  parseCandidates,
  parseMainLog,
  parseTriggers,
  parseWorktrees,
  readYaml,
  run,
  SELF_MERGED_LABEL,
  todayIn,
  withExtras,
} from './lib.mjs';

const ctx = await loadContext();
const { root, repo, hooks, git, ghApi, ghApiAll, cloud } = ctx;
const report = makeReport();
const TRIGGER_LOOKAHEAD_DAYS = 14;
const RECENT_MERGE_DAYS = 7;
const settled = hooks.settled ?? {};
const holds = hooks.holds ?? {};

console.log(`# ${repo}${cloud ? ' (cloud session)' : ''}${ctx.hooksFile ? '' : ': no process/hooks file, defaults only'}`);

/** The tips of every merged PR (for telling merged branches from unmerged ones). */
let mergedTipsCache;
const mergedTips = () =>
  (mergedTipsCache ??= new Set(
    ghApiAll(`repos/${repo}/pulls?state=closed&sort=updated&direction=desc`, { maxPages: 5 })
      .filter((p) => p.merged_at)
      .map((p) => p.head.sha),
  ));

async function npmLatest(name) {
  const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}/latest`, { headers: { 'user-agent': 'house-process session-start' } });
  if (!response.ok) throw new Error(`npm registry answered ${response.status} for ${name}`);
  return response.json();
}

const builtIns = [
  {
    title: 'Git',
    run: () => {
      git('fetch', '--prune', '--quiet');
      const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
      const dirty = git('status', '--porcelain') !== '';
      const behind = Number(git('rev-list', '--count', `${branch}..origin/main`));
      if (branch === 'main' && !dirty && behind > 0) {
        git('merge', '--ff-only', '--quiet', 'origin/main');
        console.log(`  main fast-forwarded by ${behind} commit(s). If PROJECT_MEMORY.md changed, re-read its Next session block.`);
      } else if (branch === 'main') {
        report.note(behind === 0, behind === 0 ? 'main is up to date.' : `main is ${behind} behind origin/main and has local changes: not fast-forwarded.`);
      } else {
        const ahead = Number(git('rev-list', '--count', `origin/main..${branch}`));
        console.log(`  On ${branch}${dirty ? ' (uncommitted changes)' : ''}: ${ahead} ahead of origin/main, ${behind} behind.`);
      }
      // A stale install failed a build on a missing module: npm writes node_modules/.package-lock.json
      // at each install, so a lockfile newer than it (a fast-forward that changed it) needs `npm ci`.
      const lock = join(root, 'package-lock.json');
      const installed = join(root, 'node_modules', '.package-lock.json');
      if (existsSync(lock)) {
        if (!existsSync(installed)) report.note(false, 'No node_modules here: run `npm ci`.');
        else if (statSync(lock).mtimeMs > statSync(installed).mtimeMs) report.note(false, 'package-lock.json is newer than node_modules: run `npm ci`.');
      }
    },
  },
  {
    title: "main's commits",
    run: () => {
      const commits = parseMainLog(git('log', '--first-parent', '--name-only', MAIN_LOG_FORMAT, 'origin/main'));
      const direct = directCommits(commits, hooks.mainCommits?.allowed, hooks.mainCommits?.allow);
      const also = hooks.mainCommits?.label ? ` or ${hooks.mainCommits.label}` : '';
      if (direct.length === 0) {
        console.log(`  origin/main: ${commits.length} commits, each a merged PR${also}.`);
        return;
      }
      report.note(false, `MAIN CHECK: ${direct.length} commit(s) on main came neither through a PR${also}:`);
      for (const c of direct) report.note(false, `  ${c.sha.slice(0, 7)} ${c.date} ${c.subject}`);
      report.note(false, '  Tell the owner first, and put any wanted change through a PR (nothing is rewritten on main).');
    },
  },
  {
    title: "main's workflows",
    run: () => {
      const runs = ghApi(`repos/${repo}/actions/runs?branch=main&per_page=80`).workflow_runs;
      const latest = new Map();
      for (const r of runs) if (r.status === 'completed' && !latest.has(r.name)) latest.set(r.name, r);
      if (latest.size === 0) console.log('  No completed runs on main.');
      for (const [name, r] of [...latest].sort(([a], [b]) => a.localeCompare(b))) {
        const ok = r.conclusion === 'success' || r.conclusion === 'skipped';
        report.note(ok, `${name}: ${r.conclusion} (${r.created_at})${ok ? '' : ` ${r.html_url}`}`);
      }
      const running = runs.filter((r) => r.status !== 'completed');
      if (running.length > 0) console.log(`  In progress: ${[...new Set(running.map((r) => r.name))].join(', ')}`);
    },
  },
  {
    title: 'Worktrees',
    run: () => {
      const worktrees = parseWorktrees(run('git', ['worktree', 'list', '--porcelain'], root)).filter((w) => resolve(w.path) !== resolve(root));
      if (worktrees.length === 0) {
        console.log('  None besides this checkout.');
        return;
      }
      const mainLine = new Set(git('rev-list', '--first-parent', 'origin/main').split('\n'));
      const isAncestor = (tip) => {
        try {
          git('merge-base', '--is-ancestor', tip, 'origin/main');
          return true;
        } catch {
          return false;
        }
      };
      for (const w of worktrees) {
        if (!existsSync(w.path)) {
          report.note(false, `${w.path}: registered but its folder is gone: \`git worktree prune\`.`);
          continue;
        }
        const changes = run('git', ['status', '--porcelain'], w.path).split('\n').filter((l) => l.trim() !== '').length;
        const label = `${w.path} (${w.branch ?? 'detached'})${changes > 0 ? `, ${changes} uncommitted change(s)` : ''}`;
        if (w.branch === 'main') {
          console.log(`  ${label}: the main checkout`);
          continue;
        }
        const state = branchState(w.head, { mergedTips: mergedTips(), mainLine, isAncestor });
        if (state === 'new') console.log(`  ${label}: no commits of its own yet, so new rather than merged; a side-by-side session may be using it`);
        else if (state === 'merged') report.note(false, `${label}: merged${changes > 0 ? ', but has uncommitted changes: look before removing it' : ', remove it'}`);
        else console.log(`  ${label}: in use`);
      }
    },
  },
  {
    title: 'Open issues',
    run: () => {
      const issues = ghApiAll(`repos/${repo}/issues?state=open`, { maxPages: 2 }).filter((i) => !i.pull_request);
      if (issues.length === 0) console.log('  None.');
      for (const i of issues) report.note(false, `#${i.number} ${i.title}`);
    },
  },
  {
    title: 'Security alerts (open)',
    run: () => {
      for (const kind of ['dependabot', 'code-scanning', 'secret-scanning']) {
        let alerts;
        try {
          alerts = ghApi(`repos/${repo}/${kind}/alerts?state=open&per_page=100`);
        } catch (error) {
          // The cloud's GitHub proxy refuses the alert routes (CLOUD.md, gap 2): a laptop or CI check.
          // A private repo on a free plan has them switched off: GitHub answers 403 "disabled" or 404.
          const off = /disabled|not enabled|HTTP 404/i.test(error.message);
          console.log(`  ${kind}: ${cloud ? 'not available in a cloud session' : off ? 'not enabled for this repository' : `UNAVAILABLE (${error.message})`}`);
          continue;
        }
        report.note(alerts.length === 0, `${kind}: ${alerts.length}${kind === 'secret-scanning' && alerts.length > 0 ? ' (raise with the owner at once)' : ''}`);
      }
    },
  },
  {
    title: 'Pull requests',
    run: () => {
      const open = ghApiAll(`repos/${repo}/pulls?state=open`, { maxPages: 1 });
      for (const pr of open) console.log(`  Open: #${pr.number} ${pr.title} (${pr.head.ref}${pr.draft ? ', draft' : ''})`);
      if (open.length === 0) console.log('  No open PRs.');
      const since = Date.now() - RECENT_MERGE_DAYS * 86_400_000;
      const merged = ghApi(`repos/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=50`).filter((p) => p.merged_at && Date.parse(p.merged_at) >= since);
      // Rung 1 of the autonomy ladder: the owner sees what the agent merged itself in the reviews they already do.
      for (const pr of merged.filter((p) => p.labels.some((l) => l.name === SELF_MERGED_LABEL))) {
        console.log(`  Self-merged: #${pr.number} ${pr.title} (${pr.merged_at.slice(0, 10)})`);
      }
      for (const pr of merged) {
        const { unticked } = checkboxes(pr.body);
        if (unticked.length === 0) continue;
        if (settled[pr.number]) {
          console.log(`  #${pr.number}: ${unticked.length} unticked box(es), settled (${settled[pr.number]})`);
          continue;
        }
        report.note(false, `#${pr.number} merged with ${unticked.length} unticked box(es): ask the owner before building on them.`);
        for (const box of unticked) console.log(`    - ${box.slice(0, 160)}`);
      }
    },
  },
  {
    title: 'Versions',
    run: async () => {
      const pkgPath = join(root, 'package.json');
      if ((hooks.coreNpm ?? []).length > 0 && existsSync(pkgPath)) {
        const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
        const pins = { ...pkg.dependencies, ...pkg.devDependencies };
        for (const name of hooks.coreNpm) {
          const latest = await npmLatest(name);
          const ours = pins[name] ?? '(not a dependency)';
          // A caret or tilde range counts as its floor: "^7.4.14" is behind 7.5.2 until the floor moves.
          const current = ours.replace(/^[\^~]/, '') === latest.version;
          const hold = current ? undefined : holds[name];
          report.note(current || Boolean(hold), `${name}: ours ${ours}, latest ${latest.version}${hold ? ` (${hold})` : ''}`);
        }
      } else {
        console.log('  No core packages listed (hooks coreNpm).');
      }
      // software-factory's version check (Spec Kit, the bundle): PowerShell until CLOUD.md's item 4.
      const factory = process.env.SOFTWARE_FACTORY_DIR ?? resolve(root, '..', 'software-factory');
      const script = join(factory, 'scripts', 'check-versions.ps1');
      const shell = ['pwsh', 'powershell'].find((s) => has(s, ['-NoProfile', '-Command', 'exit 0']));
      if (!existsSync(script)) console.log(`  check-versions: no software-factory checkout at ${factory} (set SOFTWARE_FACTORY_DIR).`);
      else if (!shell) console.log('  check-versions: not available here (no PowerShell; CLOUD.md, gap 3).');
      else {
        const out = run(shell, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script], root);
        for (const line of out.split(/\r?\n/).filter((l) => /\S/.test(l))) console.log(`    ${line.trimEnd()}`);
      }
    },
  },
  {
    title: 'Dated triggers (process/triggers.yaml)',
    run: () => {
      if (!existsSync(join(root, 'process', 'triggers.yaml'))) {
        console.log('  No process/triggers.yaml.');
        return;
      }
      const today = todayIn(hooks.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
      const { due, soon } = dueTriggers(parseTriggers(readYaml(root, 'process/triggers.yaml')), today, TRIGGER_LOOKAHEAD_DAYS);
      if (due.length === 0) console.log('  Nothing due.');
      for (const t of due) report.note(false, `Due since ${t.due}: ${t.task}`);
      for (const t of soon) console.log(`  Coming ${t.due}: ${t.task}`);
    },
  },
  {
    title: 'Skill candidates (process/skill-candidates.yaml)',
    run: () => {
      if (!existsSync(join(root, 'process', 'skill-candidates.yaml'))) {
        console.log('  No process/skill-candidates.yaml.');
        return;
      }
      const candidates = parseCandidates(readYaml(root, 'process/skill-candidates.yaml'));
      const waiting = candidates.filter((c) => !c.built);
      console.log(`  ${waiting.length} task(s) done by hand without a skill (${candidates.length - waiting.length} built); build each before the work it names.`);
      for (const c of waiting.filter((c) => c.next)) console.log(`  ${c.task} (${c.times}x, ${c.home}): before ${c.next}`);
    },
  },
];

for (const s of withExtras(builtIns, hooks.sections?.['session-start'])) {
  await report.section(s.title, () => s.run({ ...ctx, report }));
}

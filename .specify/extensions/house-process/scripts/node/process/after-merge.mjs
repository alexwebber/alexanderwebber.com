#!/usr/bin/env node
// Post-merge checks for one PR (speckit.house-process.after-merge): its confirmation boxes, its own
// checks, the workflows that run for the merge commit on main followed to the end (Gate, and a deploy
// that follows it), the live pages, the project's own sections, then the local tidy-up.
//
//   node .specify/extensions/house-process/scripts/node/process/after-merge.mjs <pr> [--live=/path[=text] ...] [--timeout=<minutes>]
//
// Settings (process/hooks.ts): `afterMerge.workflows` (the workflow files to follow in order, default
// gate.yml; a later one runs on the one before's `workflow_run`), `afterMerge.graceMinutes` (how long
// a later one may take to appear, default 3), `afterMerge.deployJob` (a job name that must be among
// them, when the deploy is a job rather than a workflow), and `live`: `url` (an address, or a function
// returning one or undefined), `paths` (checked when no --live is given), `hideUrl` (print paths and
// statuses only), and `check` (the project's own live checks instead of the default fetch).
//
// --live may repeat: each path must answer 200, and with `=text` contain it. The tidy-up fast-forwards
// a clean main and deletes the merged branch and any other merged local branch; a branch made from
// main with no commits yet is new, not merged, and is kept. Exits 1 when anything needs action.
import { setTimeout as sleep } from 'node:timers/promises';
import { branchState, checkboxes, commitChecks, followVerdict, loadContext, makeReport, parseWorktrees, withExtras } from './lib.mjs';

const ctx = await loadContext();
const { root, repo, hooks, git, ghApi } = ctx;
const report = makeReport();
const POLL_MS = 20_000;

const args = process.argv.slice(2);
const number = args.find((a) => /^\d+$/.test(a));
if (number === undefined) {
  console.error('Usage: after-merge.mjs <pr> [--live=/path[=text] ...] [--timeout=<minutes>]');
  process.exit(2);
}
const timeoutMinutes = Number(args.find((a) => a.startsWith('--timeout='))?.slice(10) ?? 30);
const live = args.filter((a) => a.startsWith('--live=')).map((a) => a.slice(7));
// Git Bash rewrites `--live=/x` into `--live=C:/Program Files/Git/x`, which then reads as a DNS fault.
const mangled = live.filter((spec) => !spec.startsWith('/'));
if (mangled.length > 0) {
  console.error(`--live paths must start with "/": got ${mangled.join(', ')}.`);
  console.error('Git Bash rewrites them: run from PowerShell, or with MSYS_NO_PATHCONV=1.');
  process.exit(2);
}
if (live.length === 0) live.push(...(hooks.live?.paths ?? ['/']));

const pr = ghApi(`repos/${repo}/pulls/${number}`);
console.log(`# #${number} ${pr.title}`);
if (!pr.merged_at || !pr.merge_commit_sha) {
  console.log(`! Not merged (state ${pr.state}).`);
  process.exit(1);
}
const sha = pr.merge_commit_sha;
const deadline = Date.now() + timeoutMinutes * 60_000;
/** Whether the workflows all passed, for the live check's wording. */
let followed = false;

/** Fetches a live page, retrying: Node's fetch has failed straight after a long wait, then answered. */
async function fetchLive(url) {
  let last;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await fetch(url, { redirect: 'manual' });
    } catch (error) {
      last = error;
      if (attempt < 3) await sleep(10_000);
    }
  }
  throw new Error(`${last.message} after 3 tries (${last.cause?.code ?? last.cause?.message ?? 'no cause'})`);
}

const builtIns = [
  {
    title: 'Confirmation boxes',
    run: () => {
      const { ticked, unticked } = checkboxes(pr.body);
      report.flag(unticked.length === 0, `${ticked.length} ticked, ${unticked.length} unticked${unticked.length ? ': ask the owner before building on them' : ''}`);
      for (const box of unticked) console.log(`    - ${box.slice(0, 200)}`);
    },
  },
  {
    title: "The PR's own checks",
    run: () => {
      const { checks, pending, bad } = commitChecks(repo, pr.head.sha);
      report.flag(bad.length === 0 && pending.length === 0, `${checks.length} checks, ${pending.length} pending, ${bad.length} not green`);
      for (const c of [...pending, ...bad]) console.log(`    - ${c.name}: ${c.detail}`);
    },
  },
  {
    title: `main's workflows for ${sha.slice(0, 7)}`,
    run: async () => {
      const workflows = hooks.afterMerge?.workflows ?? ['gate.yml'];
      const graceMs = (hooks.afterMerge?.graceMinutes ?? 3) * 60_000;
      const jobs = [];
      let previous;
      let previousDoneAt = Date.now();
      for (const workflow of workflows) {
        for (;;) {
          const current = ghApi(`repos/${repo}/actions/workflows/${workflow}/runs?head_sha=${sha}&per_page=5`).workflow_runs[0];
          const verdict = followVerdict({ previous, run: current, sinceMs: Date.now() - previousDoneAt, graceMs });
          if (verdict === 'not_expected') {
            console.log(`  ${workflow}: not expected, as the one before didn't pass.`);
            return;
          }
          if (verdict === 'missing') {
            report.flag(false, `${workflow}: no run ${graceMs / 60_000} min after the one before passed`);
            return;
          }
          if (verdict !== 'wait') {
            report.flag(verdict === 'passed', `${current.name}: ${current.conclusion} ${current.html_url}`);
            for (const job of ghApi(`repos/${repo}/actions/runs/${current.id}/jobs?per_page=100`).jobs) {
              jobs.push(job.name);
              report.flag(job.conclusion === 'success' || job.conclusion === 'skipped', `  job ${job.name}: ${job.conclusion}`);
            }
            previous = current.conclusion;
            previousDoneAt = Date.now();
            break;
          }
          if (Date.now() > deadline) throw new Error(`${workflow} still ${current?.status ?? 'not started'} after ${timeoutMinutes} min`);
          await sleep(POLL_MS);
        }
      }
      const deployJob = hooks.afterMerge?.deployJob;
      if (deployJob && !jobs.some((name) => deployJob.test(name))) report.flag(false, `no job matching ${deployJob} in these runs`);
      followed = previous === 'success';
    },
  },
  {
    title: 'Live',
    run: async () => {
      const url = typeof hooks.live?.url === 'function' ? await hooks.live.url({ ...ctx, report }) : hooks.live?.url;
      if (!url) {
        console.log('  No live address (hooks live.url): skipped.');
        return;
      }
      if (!followed) console.log("  The workflows didn't all pass: checking what it answers now.");
      if (!hooks.live.hideUrl) console.log(`  ${url}`);
      const specs = live.map((spec) => {
        const [path, text] = spec.split(/=(.*)/s, 2);
        return { path, text };
      });
      if (hooks.live.check) {
        for (const r of await hooks.live.check(url, specs, { ...ctx, report })) report.flag(r.ok, `${r.path}: ${r.got}`);
        return;
      }
      for (const { path, text } of specs) {
        const response = await fetchLive(`${url.replace(/\/$/, '')}${path}`);
        const found = text === undefined || (await response.text()).includes(text);
        report.flag(response.status === 200 && found, `${path}: ${response.status}${text === undefined ? '' : found ? ', text found' : ', text NOT found'}`);
      }
    },
  },
  {
    title: 'Local clean-up',
    run: () => {
      git('fetch', '--prune', '--quiet');
      const clean = () => git('status', '--porcelain') === '';
      if (git('rev-parse', '--abbrev-ref', 'HEAD') === pr.head.ref && clean()) git('checkout', '--quiet', 'main');
      if (git('rev-parse', '--abbrev-ref', 'HEAD') === 'main' && clean()) {
        git('merge', '--ff-only', '--quiet', 'origin/main');
        console.log('  main fast-forwarded.');
      }
      // A branch checked out in a worktree can't be deleted: session-start flags the worktree once merged.
      const inWorktrees = new Set(parseWorktrees(git('worktree', 'list', '--porcelain')).map((w) => w.branch).filter(Boolean));
      const mergedTips = new Set(
        ctx
          .ghApiAll(`repos/${repo}/pulls?state=closed&sort=updated&direction=desc`, { maxPages: 5 })
          .filter((p) => p.merged_at)
          .map((p) => p.head.sha),
      );
      mergedTips.add(pr.head.sha);
      const mainLine = new Set(git('rev-list', '--first-parent', 'origin/main').split('\n'));
      const isAncestor = (tip) => {
        try {
          git('merge-base', '--is-ancestor', tip, 'origin/main');
          return true;
        } catch {
          return false;
        }
      };
      const deleted = [];
      const kept = [];
      for (const line of git('for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads/').split('\n')) {
        const [name, tip] = line.split(' ');
        if (!name || !tip || name === 'main') continue;
        if (inWorktrees.has(name)) {
          if (name === pr.head.ref) console.log(`  ${name} is checked out in a worktree: remove the worktree, then the branch.`);
          continue;
        }
        // -D, not -d: a merge commit or squash leaves the branch "unmerged" to git, though the PR merged.
        if (branchState(tip, { mergedTips, mainLine, isAncestor }) === 'merged') {
          git('branch', '-D', name);
          deleted.push(name);
        } else kept.push(name);
      }
      if (deleted.length > 0) console.log(`  Deleted ${deleted.length} merged local branch(es): ${deleted.join(', ')}`);
      if (kept.length > 0) console.log(`  Kept ${kept.length} local branch(es), new or with commits not on main: ${kept.join(', ')}`);
    },
  },
];

for (const s of withExtras(builtIns, hooks.sections?.['after-merge'])) {
  await report.section(s.title, () => s.run({ ...ctx, report, pr, sha }));
}

console.log(report.attention ? '\n! Something needs action (lines starting with "!").' : '\nAll post-merge checks passed.');
process.exit(report.attention ? 1 : 0);

#!/usr/bin/env node
// Merges a record PR without the owner's click, once its checks are green, and refuses anything else
// (speckit.house-process.self-merge). A record PR changes only the project's records: by default a new
// file in `decisions/` and lessons added to or removed from `upstream-candidates/` (lib.mjs,
// RECORD_PATHS). Code, rules, skills, the project memory and anything a visitor sees wait for the owner.
//
//   node .specify/extensions/house-process/scripts/node/process/self-merge.mjs <pr> [--check] [--wait=<minutes>]
//
// --check says whether it would merge now and changes nothing. Otherwise it waits up to --wait minutes
// (default 20) for the PR's checks to finish, then merges. It refuses a draft, a PR labelled
// `background` or `draft-slice`, one with unticked boxes, one whose checks aren't all green (or never
// ran), and one GitHub can't merge cleanly.
//
// It reads the PR's files from GitHub, not the working tree, and merges the head it checked (`sha`),
// so a push between the check and the merge makes the merge fail rather than slip in. It labels the PR
// `self-merged`, which session-start lists, so the owner sees it in the reviews they already do. The
// merge is GitHub's merge commit, which session-start's check of main's commits passes. `gh api` only:
// it works in a cloud session.
//
// Settings (process/hooks.ts): `selfMerge.paths` (the record rules, replacing the default: { match:
// RegExp or function of the path, statuses?: added | modified | removed | renamed }[]),
// `selfMerge.refuseLabels`, `selfMerge.method` (merge, squash or rebase; default merge). A project
// whose norms don't yet allow self-merge sets `selfMerge: { off: true }`.
import { setTimeout as sleep } from 'node:timers/promises';
import { checkProblems, commitChecks, loadContext, RECORD_PATHS, recordProblems, REFUSED_LABELS, run, SELF_MERGED_LABEL } from './lib.mjs';

const POLL_MS = 20_000;
const args = process.argv.slice(2);
const number = args.find((a) => /^\d+$/.test(a));
const unknown = args.filter((a) => a !== number && a !== '--check' && !/^--wait=\d+$/.test(a));
if (number === undefined || unknown.length > 0) {
  console.error('Usage: self-merge.mjs <pr> [--check] [--wait=<minutes>]');
  process.exit(2);
}
const checkOnly = args.includes('--check');
const waitMinutes = Number(args.find((a) => a.startsWith('--wait='))?.slice(7) ?? 20);

const { repo, hooks, ghApi, ghApiAll } = await loadContext();
const settings = hooks.selfMerge ?? {};
const link = `https://github.com/${repo}/pull/${number}`;

/** Prints why it waits for the owner, and stops. */
function refuse(problems) {
  console.log(`NOT A RECORD PR: ${link} waits for the owner's review and merge:`);
  for (const p of problems.slice(0, 12)) console.log(`  - ${p}`);
  if (problems.length > 12) console.log(`  - and ${problems.length - 12} more`);
  process.exit(1);
}

if (settings.off) refuse(['this project has self-merge turned off (hooks selfMerge.off)']);

const rules = { repo, paths: settings.paths ?? RECORD_PATHS, refuseLabels: settings.refuseLabels ?? REFUSED_LABELS };
let pr = ghApi(`repos/${repo}/pulls/${number}`);
const files = ghApiAll(`repos/${repo}/pulls/${number}/files`, { maxPages: 30 });
const headSha = pr.head.sha;
const problems = recordProblems(pr, files, rules);
if (problems.length > 0) refuse(problems);

// The checks: wait while any is pending (or none has started yet, straight after a push).
const deadline = Date.now() + (checkOnly ? 0 : waitMinutes) * 60_000;
for (;;) {
  const rollup = commitChecks(repo, headSha);
  const found = checkProblems(rollup);
  if (found.length === 0) {
    console.log(`  ${rollup.checks.length} check(s) green on ${headSha.slice(0, 7)}.`);
    break;
  }
  const waiting = rollup.bad.length === 0 && (rollup.pending.length > 0 || rollup.checks.length === 0);
  if (!waiting || Date.now() > deadline) refuse(found);
  await sleep(POLL_MS);
}

// GitHub works out `mergeable` in the background: ask again for a while when it is null. Re-reading
// the PR also catches a push or an edit (a box, a label) made while the checks ran.
for (let i = 0; i < 6; i++) {
  pr = ghApi(`repos/${repo}/pulls/${number}`);
  if (pr.mergeable !== null) break;
  await sleep(3_000);
}
if (pr.head.sha !== headSha) refuse([`its head moved from ${headSha.slice(0, 7)} to ${pr.head.sha.slice(0, 7)} while its checks ran: run again`]);
const late = recordProblems(pr, files, rules);
if (pr.mergeable !== true) late.push(`GitHub can't merge it cleanly (mergeable: ${pr.mergeable}, ${pr.mergeable_state})`);
if (late.length > 0) refuse(late);

if (checkOnly) {
  console.log(`RECORD PR: ${link} (${files.length} file(s), ${pr.head.ref}) would be merged.`);
  process.exit(0);
}

const gh = (...a) => run('gh', ['api', ...a]);
try {
  // Adding a label the repository lacks would fail: make it once.
  try {
    gh(`repos/${repo}/labels/${SELF_MERGED_LABEL}`);
  } catch {
    gh('-X', 'POST', `repos/${repo}/labels`, '-f', `name=${SELF_MERGED_LABEL}`, '-f', 'color=c5def5', '-f', 'description=A record PR the agent merged itself (self-merge.mjs)');
  }
  gh('-X', 'POST', `repos/${repo}/issues/${number}/labels`, '-f', `labels[]=${SELF_MERGED_LABEL}`);
  gh('-X', 'PUT', `repos/${repo}/pulls/${number}/merge`, '-f', `sha=${headSha}`, '-f', `merge_method=${settings.method ?? 'merge'}`);
} catch (error) {
  console.log(`SELF-MERGE FAILED for ${link}: ${error.message}`);
  console.log('Leave it for the owner, and say so in the hand-off.');
  process.exit(1);
}
console.log(`SELF-MERGED: ${link} (${pr.head.ref}, ${files.length} file(s)).`);

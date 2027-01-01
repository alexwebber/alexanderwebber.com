// refresh.yml's "Decide whether to publish" step, run as written (bash -e, as Actions runs it) against a
// made-up run history. `gh` and `date` are stand-ins on PATH: `gh run list/view` answer from the history
// with the step's own --jq filters, and the hour is 14 UTC (not the daily catch-all).
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { REPO_ROOT } from '../helpers/temp-repo.ts';

interface Run {
  databaseId: number;
  event: string;
  conclusion: string;
  jobs: { name: string; conclusion: string }[];
}

const workflow = parse(readFileSync(join(REPO_ROOT, '.github/workflows/refresh.yml'), 'utf8')) as {
  jobs: Record<string, { steps: { id?: string; run?: string }[] }>;
};
const decide = workflow.jobs.fetch!.steps.find((s) => s.id === 'decide')!.run!;

const FAKE_GH = `#!/usr/bin/env bash
# gh run list ... --limit N --json F --jq FILTER | gh run view ID --json jobs --jq FILTER
cmd="$1 $2"; shift 2
limit=30; filter=.; id=
if [ "$cmd" = "run view" ]; then id=$1; shift; fi
while [ $# -gt 0 ]; do
  case "$1" in
    --limit) limit=$2; shift 2 ;;
    --jq) filter=$2; shift 2 ;;
    --workflow | --branch | --status | --json | --event) shift 2 ;;
    *) shift ;;
  esac
done
if [ "$cmd" = "run list" ]; then jq -r ".[:$limit] | $filter" "$HISTORY"
else jq -r ".[] | select(.databaseId == $id) | $filter" "$HISTORY"; fi
`;

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** The step's `publish` output for an idle, clean fetch after `history` (completed runs on main, newest first). */
function publishAfter(history: Run[]): string {
  const dir = mkdtempSync(join(tmpdir(), 'aw-decide-'));
  dirs.push(dir);
  for (const [name, body] of [['gh', FAKE_GH], ['date', '#!/bin/sh\necho 14\n']] as const) {
    writeFileSync(join(dir, name), body);
    chmodSync(join(dir, name), 0o755);
  }
  writeFileSync(join(dir, 'history.json'), JSON.stringify(history));
  writeFileSync(join(dir, 'decide.sh'), decide);
  writeFileSync(join(dir, 'output'), '');
  // A clean fetch that archived nothing new, and a fundraising read that found nothing changed.
  writeFileSync(join(dir, 'fetch-summary.json'), JSON.stringify({ outcome: 'ok', activities: { fetched: 0, topped_up: 0 }, wellness: { written: 0 } }));
  writeFileSync(join(dir, 'fundraising-summary.json'), JSON.stringify({ outcome: 'ok', changed: 0 }));
  execFileSync('bash', ['-e', join(dir, 'decide.sh')], {
    env: { PATH: `${dir}:/usr/bin:/bin`, RUNNER_TEMP: dir, GITHUB_OUTPUT: join(dir, 'output'), HISTORY: join(dir, 'history.json'), EVENT: 'workflow_dispatch', FETCH: 'success', REIMPORT_FROM: '' },
    stdio: 'pipe',
  });
  return /^publish=(\w+)$/m.exec(readFileSync(join(dir, 'output'), 'utf8'))![1]!;
}

const skipped = (names: string[]) => names.map((name) => ({ name, conclusion: 'skipped' }));
/** A dispatched refresh that archived a new run, then failed in `failed` (the gate, or the push because main had moved). */
const failedRefresh = (failed: 'publish' | 'commit'): Run => ({
  databaseId: 1,
  event: 'workflow_dispatch',
  conclusion: 'failure',
  jobs: [
    { name: 'fetch', conclusion: 'success' },
    { name: 'publish', conclusion: failed === 'publish' ? 'failure' : 'success' },
    ...(failed === 'commit' ? [{ name: 'commit', conclusion: 'failure' }] : skipped(['commit'])),
    ...skipped(['deploy', 'drills']),
  ],
});
/** The 6-hourly backup run while the Worker's dispatches arrive: guard skips everything, and the run ends green. */
const skippedBackup: Run = { databaseId: 2, event: 'schedule', conclusion: 'success', jobs: [{ name: 'guard', conclusion: 'success' }, ...skipped(['fetch', 'publish', 'commit', 'deploy', 'drills'])] };
const goodRefresh: Run = { databaseId: 0, event: 'workflow_dispatch', conclusion: 'success', jobs: [{ name: 'fetch', conclusion: 'success' }, ...skipped(['publish', 'commit', 'deploy', 'drills'])] };
/** A queued run that a newer one replaced before any job started. */
const replaced: Run = { databaseId: 3, event: 'workflow_dispatch', conclusion: 'cancelled', jobs: [] };

describe("refresh.yml's decide step, run against a made-up history", () => {
  it('skips an idle run after a successful refresh', () => {
    expect(publishAfter([goodRefresh])).toBe('false');
  });

  it('publishes after a refresh whose publish failed', () => {
    expect(publishAfter([failedRefresh('publish'), goodRefresh])).toBe('true');
  });

  it('skips an idle run when only a skipped backup run came after a successful refresh', () => {
    expect(publishAfter([skippedBackup, goodRefresh])).toBe('false');
  });

  it('publishes on any doubt: a replaced run, no history, or nothing but skipped backup runs', () => {
    expect(publishAfter([replaced, goodRefresh])).toBe('true');
    expect(publishAfter([])).toBe('true');
    expect(publishAfter([skippedBackup])).toBe('true');
  });

  // contracts/pipeline.md: idle runs skip publish "only when ... the last refresh succeeded ... Any
  // doubt publishes"; refresh.yml's commit job: "the next run re-publishes from R2 on the new main".
  for (const failed of ['publish', 'commit'] as const) {
    it(`publishes after a refresh whose ${failed} job failed, even when a skipped backup run came in between`, () => {
      expect(publishAfter([skippedBackup, failedRefresh(failed), goodRefresh])).toBe('true');
    });
  }
});

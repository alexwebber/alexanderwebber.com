import { spawn } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { PREVIEW_ARGS, waitForPreview } from '../../scripts/lighthouse-budget.mjs';

describe('lighthouse-budget preview start', () => {
  it('passes --ignore-lock so another preview server on another port does not block it', () => {
    expect(PREVIEW_ARGS(4322)).toEqual(['preview', '--port', '4322', '--ignore-lock']);
  });

  it('fails promptly with the child output when astro preview exits before listening', async () => {
    const child = spawn(
      process.execPath,
      ['-e', 'console.error("Another astro preview server is already running"); process.exit(1)'],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const start = Date.now();
    await expect(
      waitForPreview(child, 'http://localhost:4322/', { timeoutMs: 10_000, pollMs: 50, probe: async () => false }),
    ).rejects.toThrow(/exited before listening.*exit code 1[\s\S]*Another astro preview server is already running/);
    expect(Date.now() - start).toBeLessThan(3000);
  });

  it('includes captured output when the preview server times out', async () => {
    const child = spawn(
      process.execPath,
      ['-e', 'console.log("starting preview..."); setTimeout(() => {}, 10000)'],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    await expect(
      waitForPreview(child, 'http://localhost:4322/', { timeoutMs: 300, pollMs: 50, probe: async () => false }),
    ).rejects.toThrow(/did not start on http:\/\/localhost:4322\/[\s\S]*starting preview\.\.\./);
  });
});

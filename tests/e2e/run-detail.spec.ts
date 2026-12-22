// Run pages in a real browser (T123; US3.2–US3.4, US3.6, FR-011, FR-013, FR-048, FR-077). It checks
// every built run page against its published file with invariants that hold whatever the bot has
// published: a panel shows exactly when its data exists, figures are never shown as 0 when not
// recorded, no time of day, map or provider text appears, the chart switch works without JS, and
// the page fits 320px. Exact wording over pinned fixtures is in tests/unit/run-detail.test.ts.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { stripTags } from '../helpers/html.ts';
import { PHONE_ONLY } from '../helpers/projects.ts';

const REPO = resolve(import.meta.dirname, '../..');
const runsDir = join(REPO, 'data/running/published/runs');
const distRunsDir = join(REPO, 'dist/running/runs');
interface PublishedRun {
  id: string;
  date: string;
  treadmill: boolean;
  device?: string;
  hr?: { avg: number; max: number };
  power_w_avg?: number;
  dynamics?: Record<string, number>;
  cadence_avg?: number;
  stride_m_avg?: number;
  splits: unknown[];
  hr_zones?: { zone: number; low_bpm?: number; high_bpm?: number }[];
  best_efforts: { plausible: boolean }[];
  series: Record<string, (number | null)[]>;
}
const runs: PublishedRun[] = readdirSync(runsDir).flatMap((year) =>
  readdirSync(join(runsDir, year)).map((file) => JSON.parse(readFileSync(join(runsDir, year, file), 'utf8')) as PublishedRun),
);
const has = (values?: (number | null)[]) => (values ?? []).filter((v) => v !== null).length >= 2;
// Garmin's five zones carry their bpm range (zone names aren't published, #53).
const garminZones = (r: PublishedRun) => (r.hr_zones ?? []).length === 5 && r.hr_zones!.every((z) => typeof z.low_bpm === 'number' && typeof z.high_bpm === 'number');
const hasDynamics = (r: PublishedRun) =>
  r.dynamics !== undefined || r.power_w_avg !== undefined || r.cadence_avg !== undefined || r.stride_m_avg !== undefined;

/**
 * Bounded representative sample for real-browser DOM checks: latest outdoor, latest treadmill,
 * a run with HR zones + dynamics + power, one without HR or power/dynamics, and the oldest run.
 * Keeps browser navigations constant as the run archive grows, while the test below checks every
 * single built HTML file in dist/.
 */
function sampleRuns(all: PublishedRun[]): PublishedRun[] {
  const byNewest = [...all].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const picks = [
    byNewest.find((r) => !r.treadmill),
    byNewest.find((r) => r.treadmill),
    byNewest.find((r) => garminZones(r) && hasDynamics(r) && r.power_w_avg !== undefined),
    byNewest.find((r) => !r.hr),
    byNewest.find((r) => !hasDynamics(r)),
    byNewest.at(-1),
  ].filter((r): r is PublishedRun => r !== undefined);
  return [...new Map(picks.map((r) => [r.id, r])).values()];
}

const matches = (html: string, re: RegExp) => html.match(re)?.length ?? 0;

test('US3.2–US3.4: every built run page shows exactly its recorded panels, with no time of day, map or 0 standing in', PHONE_ONLY, () => {
  test.skip(runs.length === 0, 'no runs published');
  for (const run of runs) {
    const file = join(distRunsDir, run.id, 'index.html');
    expect(existsSync(file), run.id).toBe(true);
    const html = readFileSync(file, 'utf8');
    expect(html, run.id).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}|start_time|latlng/);
    expect(html, run.id).not.toMatch(/<canvas\b|\bdata-race-map\b|\bmaplibregl-map\b/);
    expect(matches(html, /\bdata-figure="avg-hr"/g), run.id).toBe(run.hr ? 1 : 0);
    expect(matches(html, /\bdata-splits(?=\s|>|=)/g), run.id).toBe(run.splits.length ? 1 : 0);
    expect(matches(html, /\bdata-hr-zones(?=\s|>|=)/g), run.id).toBe(garminZones(run) ? 1 : 0);
    expect(matches(html, /\bdata-run-efforts(?=\s|>|=)/g), run.id).toBe(run.best_efforts.some((e) => e.plausible) ? 1 : 0);
    expect(matches(html, /\bdata-run-dynamics(?=\s|>|=)/g), run.id).toBe(hasDynamics(run) ? 1 : 0);
    expect(matches(html, /\bdata-figure="power"/g), run.id).toBe(run.power_w_avg !== undefined ? 1 : 0);
    for (const key of ['pace', 'hr', 'elev', 'cadence', 'power']) {
      // Once per axis panel (distance and time).
      expect(matches(html, new RegExp(`\\bdata-series="${key}"`, 'g')), `${run.id} ${key}`).toBe(has(run.series[key]) ? 2 : 0);
    }
    // Figures never stand in a 0 for something not recorded (chart axes may start at 0; a flat
    // track run really does gain 0 m, so elevation is left out of this check).
    for (const block of [
      html.match(/<dl[^>]*\bdata-run-summary\b[\s\S]*?<\/dl>/)?.[0],
      html.match(/<section[^>]*\bdata-run-dynamics\b[\s\S]*?<\/section>/)?.[0],
    ]) {
      if (!block) continue;
      for (const m of block.matchAll(/<dd\b[^>]*>([\s\S]*?)<\/dd>/g)) {
        expect(stripTags(m[1]!).trim(), run.id).not.toMatch(/^0(\.0+)? (bpm|W|spm|ms|cm)$/);
      }
    }
    const attr = html.match(/<\/h1>\s*<p\b[^>]*\bdata-garmin-attribution\b[^>]*>([\s\S]*?)<\/p>/);
    expect(attr ? stripTags(attr[1]!).trim() : null, run.id).toBe(run.device ? `Source: Garmin ${run.device}` : 'Source: Garmin');
    const treadmill = [...html.matchAll(/<span\b[^>]*\bdata-treadmill\b[^>]*>([\s\S]*?)<\/span>/g)];
    expect(treadmill, run.id).toHaveLength(run.treadmill ? 1 : 0);
    if (run.treadmill) expect(stripTags(treadmill[0]![1]!).trim(), run.id).toBe('Treadmill');
  }
});

test('US3.2–US3.4: representative run pages render their panels, attribution and treadmill label in a browser', PHONE_ONLY, async ({ page }) => {
  test.skip(runs.length === 0, 'no runs published');
  for (const run of sampleRuns(runs)) {
    const response = await page.goto(`/running/runs/${run.id}/`);
    expect(response?.status(), run.id).toBe(200);
    expect(await page.locator('canvas, [data-race-map], .maplibregl-map').count(), run.id).toBe(0);
    await expect(page.locator('[data-run-summary] [data-figure="avg-hr"]'), run.id).toHaveCount(run.hr ? 1 : 0);
    await expect(page.locator('[data-splits]'), run.id).toHaveCount(run.splits.length ? 1 : 0);
    await expect(page.locator('[data-hr-zones]'), run.id).toHaveCount(garminZones(run) ? 1 : 0);
    await expect(page.locator('[data-run-efforts]'), run.id).toHaveCount(run.best_efforts.some((e) => e.plausible) ? 1 : 0);
    await expect(page.locator('[data-run-dynamics]'), run.id).toHaveCount(hasDynamics(run) ? 1 : 0);
    await expect(page.locator('[data-run-dynamics] [data-figure="power"]'), run.id).toHaveCount(run.power_w_avg !== undefined ? 1 : 0);
    for (const key of ['pace', 'hr', 'elev', 'cadence', 'power']) {
      await expect(page.locator(`[data-run-charts] [data-series="${key}"]`), `${run.id} ${key}`).toHaveCount(has(run.series[key]) ? 2 : 0);
    }
    await expect(page.locator('h1 + [data-garmin-attribution]'), run.id).toHaveText(run.device ? `Source: Garmin ${run.device}` : 'Source: Garmin');
    await expect(page.locator('[data-treadmill]'), run.id).toHaveCount(run.treadmill ? 1 : 0);
    if (run.treadmill) await expect(page.locator('[data-treadmill]'), run.id).toHaveText('Treadmill');
  }
});

test('FR-013: the charts switch from distance to elapsed time without JS, never clock time', async ({ browser }) => {
  const run = runs.filter((r) => has(r.series.pace)).sort((a, b) => b.date.localeCompare(a.date))[0];
  test.skip(!run, 'no run with charts');
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`/running/runs/${run!.id}/`);
  const charts = page.locator('[data-run-charts]');
  await expect(charts.locator('[data-axis="distance"] [data-series="pace"] svg')).toBeVisible();
  await expect(charts.locator('[data-axis="time"]')).toBeHidden();
  await expect(charts.locator('[data-axis="distance"] .chart-x').first()).toContainText(/km/);
  await charts.getByText('Time', { exact: true }).click();
  await expect(charts.locator('[data-axis="time"] [data-series="pace"] svg')).toBeVisible();
  await expect(charts.locator('[data-axis="distance"]')).toBeHidden();
  await expect(charts.locator('[data-axis="time"] .chart-x').first()).toContainText(/min|\d:\d\d/);
  await expect(charts.locator('[data-axis="time"] .chart-x').first()).not.toContainText(/am|pm/i);
  await context.close();
});

test('the latest run fits 320px and its chart tables open', async ({ page }) => {
  const run = [...runs].sort((a, b) => b.date.localeCompare(a.date))[0];
  test.skip(!run, 'no runs published');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/running/runs/${run!.id}/`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const summary = page.locator('[data-axis="distance"] [data-series="pace"] summary');
  if ((await summary.count()) > 0) {
    await summary.click();
    await expect(page.locator('[data-axis="distance"] [data-series="pace"] table')).toBeVisible();
  }
  await expect(page.getByRole('link', { name: `Runs in ${run!.date.slice(0, 4)}` })).toBeVisible();
});

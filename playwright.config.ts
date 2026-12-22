import { defineConfig, devices } from '@playwright/test';

const port = 4321;

// The drills: each runs the gate or a whole build on a scratch copy of the site in a subprocess
// (tests/helpers/scratch-site.ts), serially, on the desktop project only, and serves its own copy.
// CI runs them in their own job (tests.yml), so a PR that can't affect them doesn't wait for them.
const DRILLS = ['e2e/*-launch.spec.ts', 'e2e/*-none.spec.ts', 'e2e/home-guards.spec.ts', 'e2e/stale.spec.ts'];
const ALL = ['e2e/**/*.spec.ts', 'a11y/**/*.spec.ts'];

// PW_SUITE picks the part of the suite to run: `pages` (everything but the drills), `drills`, or,
// unset, everything (local runs).
const suite = process.env.PW_SUITE;
if (suite && suite !== 'pages' && suite !== 'drills') throw new Error(`PW_SUITE is "${suite}": use pages, drills or leave it unset`);
const drillsOnly = suite === 'drills';

export default defineConfig({
  testDir: 'tests',
  testMatch: drillsOnly ? DRILLS : ALL,
  testIgnore: suite === 'pages' ? DRILLS : [],
  // Each test can run on any worker; a file whose tests need their order says so with
  // test.describe.configure({ mode: 'serial' }) (the drills do). Without this, a whole file ran on
  // one worker: one axe file took 640 s alone.
  fullyParallel: true,
  // GitHub's standard Linux runner has 4 cores; Playwright's default is half as many workers.
  workers: process.env.CI ? 4 : undefined,
  // Stops a run against a stale or deploy build of dist/ (tests/global-setup.ts). The drills build
  // their own copies and don't read dist/, so their run skips the check.
  globalSetup: drillsOnly ? undefined : './tests/global-setup.ts',
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    {
      name: 'mobile-360',
      use: { ...devices['Pixel 7'], viewport: { width: 360, height: 780 } },
      grepInvert: /@desktop-only/,
    },
    // Tests of data, links, text and viewport-independent sweeps (dark mode, forced colours) run on
    // the phone project only: each is tagged PHONE_ONLY (tests/helpers/projects.ts). Layout, motion,
    // interaction and light-mode axe run on both. Desktop-only tests are tagged DESKTOP_ONLY.
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, grepInvert: /@phone-only/ },
  ],
  webServer: drillsOnly
    ? undefined
    : {
        command: `npm run preview -- --port ${port}`,
        port,
        reuseExistingServer: !process.env.CI,
        // Astro 7 starts `astro preview` in the background when it detects a coding agent, and the
        // detached server makes Playwright report "exited early". Keep it in the foreground.
        env: { CLAUDECODE: '', AI_AGENT: '' },
      },
});

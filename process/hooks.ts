// The site's settings for the house process scripts (session-start, pr-ready, after-merge), from
// software-factory's house-process extension. See its templates/process/hooks.ts for every key.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { privateTermsFile } from '../src/shared/privacy/private-terms.ts';
import { parseMainLog, PUBLISHED_DATA, REFRESH_EMAIL, REPO, SITE, touchedTests, writingRefreshCommits } from '../scripts/process/lib.ts';
import type { Hooks, Step } from '../.specify/extensions/house-process/scripts/node/process/hooks.d.ts';

const ROOT = join(import.meta.dirname, '..');
const ASTRO = join(ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs');
/**
 * A deploy build: no test previews (SHELL_PREVIEW unset); `astro check` is left to the gate. pr-ready
 * also runs it in the base's worktree, so Astro comes from the folder it runs in, never from `ASTRO`.
 */
const BUILD = `node scripts/gen-types.ts && node "${join(ROOT, 'scripts', 'process', 'astro.ts')}" build --silent`;
const STALE_HOURS = 6;

const hoursAgo = (iso: string) => `${((Date.now() - Date.parse(iso)) / 3_600_000).toFixed(1)} h ago`;

async function npmLatest(name: string): Promise<{ version: string; dependencies?: Record<string, string>; peerDependencies?: Record<string, string> }> {
	const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}/latest`);
	if (!response.ok) throw new Error(`npm registry answered ${response.status} for ${name}`);
	return response.json();
}

export default {
	repo: REPO,
	timeZone: 'Europe/London',

	coreNpm: ['astro', '@astrojs/check', 'wrangler', 'satori', 'maplibre-gl', 'typescript'],
	holds: {
		astro: '7.5.3 held at 7.5.2: a `?url` CSS import leaves an empty chunk that race maps load before the click (astro #19147, fix in #19148, tested 2026-12-23); take the first release with the fix and restore the ^ range (decisions/2026-12-23-core-versions.md)',
		typescript: 'deliberate pin: astro check refuses TypeScript 7.x (tested 7.1.2 on 2026-12-20); @astrojs/ts-content-mapper (0.2.1) is still experimental (decisions/2026-12-20-core-versions.md)',
	},
	settled: {
		101: 'photos box answered in a comment, 2026-11-01',
		125: 'list look kept as is, owner at session start, 2026-11-06',
		133: 'phone fine, desktop title fixed in a small PR, owner at the guided review, 2026-11-07',
		134: 'answered at the live check: still left-heavy on a wide screen, so the frame narrows (owner, 2026-11-07)',
		135: 'answered at the live check: the menu wrapped on Linux, fixed in #136 (2026-11-07)',
		136: 'answered at the live check: larger desktop text instead (owner, 2026-11-07)',
		164: 'all three kept as recommended, owner at session start, 2026-11-28',
		208: 'drills on src/ changes kept as recommended, owner after the merge, 2026-12-17',
	},
	// main can't require PRs: Refresh commits the published running data with its GITHUB_TOKEN (owner,
	// 2026-11-19), so its commits touching only that data are allowed, and the two from before PRs began.
	mainCommits: {
		allowed: ['cefdf9547b22d08c01530116f671e02701c5a171', 'ae630dcdb8f2d794c626343daba90364c48d8721'],
		allow: (c) =>
			c.parents.length === 1 && c.authorEmail === REFRESH_EMAIL && c.subject === 'data: publish running data' && c.files.length > 0 && c.files.every((f) => f.startsWith(PUBLISHED_DATA)),
		label: 'a Refresh data commit',
	},

	// In a cloud session (no secrets), the Gate's privacy scan, which has the PRIVATE_TERMS secret, decides.
	privateTerms: { file: privateTermsFile(), ciCheck: 'gate' },
	// Every command pr-ready runs builds for deploy unless a step sets SHELL_PREVIEW itself.
	env: { SHELL_PREVIEW: undefined },
	// The generated types the tests and astro check import.
	prepare: [{ label: 'gen-types', command: 'node scripts/gen-types.ts' }],
	touchedSuites: ['unit', 'pytest'],
	// vitest finds its own (`vitest related`, after gen-types, through scripts/process/vitest.ts for the
	// drive letter); ingest's pytest runs the changed test files and the tests of changed modules.
	touchedTests: (files, { run }) => {
		const pytestFiles = new Map(
			run('git', ['ls-files', 'tests'], join(ROOT, 'ingest'))
				.split('\n')
				.filter((file) => /(^|\/)test_[^/]+\.py$/.test(file))
				.map((file) => [file, readFileSync(join(ROOT, 'ingest', file), 'utf8')] as [string, string]),
		);
		const touched = touchedTests(files, pytestFiles);
		const vitest = touched.vitest.filter((file) => !file.endsWith('.md') && !/^\.(specify|claude)\//.test(file));
		const steps: Step[] = [];
		if (vitest.length > 150) steps.push({ label: `npm test (${vitest.length} files changed)`, command: 'npm test' });
		else if (vitest.length > 0) steps.push({ label: 'vitest related', command: `node scripts/process/vitest.ts related --run ${vitest.map((f) => `"${f}"`).join(' ')}` });
		if (touched.pytest.length > 0) steps.push({ label: `pytest (${touched.pytest.join(', ')})`, command: `uv run pytest -q ${touched.pytest.map((f) => `"${f}"`).join(' ')}`, cwd: join(ROOT, 'ingest') });
		if (touched.unmapped.length > 0) console.log(`  No test maps to ${touched.unmapped.join(', ')}: the PR's pytest check runs them all.`);
		if (steps.length === 0) console.log('  No code changed: nothing to run.');
		return steps;
	},
	suites: [
		{ name: 'unit', when: /^(src|scripts|tests|schemas|data|public|\.github)\/|^[^/]+\.(json|ts|mjs)$/, steps: [{ label: 'npm test', command: 'npm test' }] },
		{ name: 'astro-check', when: /^(src|scripts|tests|schemas)\/|^[^/]+\.(json|ts|mjs)$/, steps: [{ label: 'astro check', command: `node "${ASTRO}" check` }] },
		{ name: 'pytest', when: /^(schemas|ingest)\//, steps: [{ label: 'pytest', command: 'uv run pytest -q', cwd: join(ROOT, 'ingest') }] },
		{
			name: 'e2e',
			when: /^(src|public|data|schemas|tests\/(e2e|a11y|fixtures|helpers))\/|^(astro\.config\.mjs|playwright\.config\.ts|package(-lock)?\.json)$/,
			steps: [
				// A running preview server blocks Playwright's, even on another port; `|| exit 0` as none may run.
				{ label: 'stop any preview server', command: `node "${ASTRO}" preview stop || exit 0` },
				{ label: 'preview build (SHELL_PREVIEW=1)', command: BUILD, env: { SHELL_PREVIEW: '1' } },
				{ label: 'Playwright, both projects', command: 'npx playwright test --reporter=line,json', env: { SHELL_PREVIEW: '1' }, playwright: true },
			],
		},
		{
			name: 'gate',
			when: /^(src|public|data|schemas|scripts)\/|^\.github\/actions\/gate\/|^(astro\.config\.mjs|package(-lock)?\.json)$/,
			// In the gate's order (.github/actions/gate/action.yml), over a deploy build.
			steps: [
				{ label: 'deploy build', command: BUILD },
				...['validate-data', 'scan-images', 'check-boundaries', 'check-links', 'scan-privacy'].map((name) => ({ label: name, command: `npm run ${name} --silent` })),
			],
		},
	],
	build: { command: BUILD, output: 'dist' },

	// The Gate's deploy job publishes the site.
	afterMerge: { workflows: ['gate.yml'], deployJob: /deploy/i },
	live: { url: SITE, paths: ['/', '/running/'] },

	sections: {
		'session-start': [
			{
				title: 'Writing on main',
				after: "main's commits",
				// Writing's files arrive only through the owner's merge (spec 005, FR-016): a Refresh commit there is an incident.
				run: ({ git, report }) => {
					const writing = writingRefreshCommits(parseMainLog(git('log', '--first-parent', '--name-only', '--format=%x1e%H%x1f%P%x1f%ae%x1f%ce%x1f%cs%x1f%s', 'origin/main')));
					if (writing.length === 0) {
						console.log('  No Refresh commit touched data/writing/.');
						return;
					}
					report.note(false, `MAIN CHECK: ${writing.length} Refresh commit(s) on main touched data/writing/, which only the owner's merge of a PR may change:`);
					for (const c of writing) report.note(false, `  ${c.sha.slice(0, 7)} ${c.date} ${c.subject}`);
				},
			},
			{
				title: 'Refresh runs',
				after: "main's workflows",
				run: ({ repo, ghApi, report }) => {
					const since = Date.now() - 24 * 3_600_000;
					const runs = ghApi(`repos/${repo}/actions/workflows/refresh.yml/runs?branch=main&per_page=40`).workflow_runs.filter((r: { created_at: string }) => Date.parse(r.created_at) >= since);
					const failed = runs.filter((r: { status: string; conclusion: string }) => r.status === 'completed' && r.conclusion !== 'success');
					report.note(runs.length >= 8 && failed.length === 0, `Refresh runs in the last 24 h: ${runs.length} (about 12 expected), ${failed.length} not green.`);
				},
			},
			{
				title: 'Live freshness',
				after: 'Pull requests',
				run: async ({ report }) => {
					const running = await (await fetch(`${SITE}/running/api/freshness`)).json();
					const fundraising = await (await fetch(`${SITE}/running/api/fundraising-freshness`)).json();
					const stale = (iso?: string) => iso === undefined || Date.now() - Date.parse(iso) > STALE_HOURS * 3_600_000;
					const last = running.intervals?.last_success_at;
					report.note(!stale(last), `Running data: last success ${last ? hoursAgo(last) : 'missing'}`);
					for (const [id, c] of Object.entries(fundraising.campaigns ?? {}) as [string, { last_read_at?: string }][]) {
						report.note(!stale(c.last_read_at), `Fundraising ${id}: last read ${c.last_read_at ? hoursAgo(c.last_read_at) : 'missing'}`);
					}
				},
			},
			{
				title: 'Peers and overrides',
				after: 'Versions',
				run: async () => {
					const check = await npmLatest('@astrojs/check');
					console.log(`  @astrojs/check ${check.version}'s TypeScript peer range: ${check.peerDependencies?.typescript ?? '(none)'}`);
				},
			},
		],
	},
} satisfies Hooks;

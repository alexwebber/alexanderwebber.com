// This project's settings for the house process scripts (session-start, pr-ready, after-merge,
// self-merge), which
// live in software-factory's house-process extension and are installed under
// .specify/extensions/house-process/scripts/node/process/. Copied here by scaffold-memory; edit it
// freely. Every key is optional: delete what doesn't apply. Node 22.18 or later runs this file as it
// is (type annotations only: no enums or namespaces).
//
// A function here gets the script's context: { root, repo, hooks, git, run, ghApi, ghApiAll, cloud,
// report } (report.flag(ok, text) prints a line and, when not ok, marks the run as needing action;
// report.note does the same without failing it). pr-ready's also gets { base, head, branch, changed,
// pr, step, steps }. The `satisfies Hooks` at the end types every function from hooks.d.ts, so the
// project's type check passes with no annotations here.
import type { Hooks } from '../.specify/extensions/house-process/scripts/node/process/hooks.d.ts';

export default {
	// GitHub's owner/name. Default: read from the `origin` remote.
	// repo: 'owner/name',

	// The owner's time zone, for "today" in the dated triggers (a cloud session runs on UTC).
	timeZone: 'Europe/London',

	// --- session-start -------------------------------------------------------------------------

	// The npm packages whose new releases this project adopts (the working norm *Don't miss important
	// updates*). Each is compared with the registry's latest; a difference is a "!" line.
	coreNpm: [],
	// Deliberate holds: package -> the reason (and the decision that made it), shown instead of a "!".
	// Remove one when it ends.
	holds: {},
	// Merged PRs whose unticked boxes the owner answered elsewhere: number -> where, shown as settled.
	settled: {},
	// main's commits that are fine though they aren't PR merges: `allowed` shas (commits from before
	// PRs began), `allow(commit)` for a bot's own commits (commit: sha, parents, authorEmail,
	// committerEmail, date, subject, files), and `label` naming them in the report.
	// mainCommits: { allowed: [], allow: (c) => false, label: 'a data commit' },

	// --- pr-ready ------------------------------------------------------------------------------

	// The private-term list, kept outside the repo: `file` (an absolute path, or `~/...`; the
	// PRIVATE_TERMS and PRIVATE_TERMS_FILE variables win over it), `ciCheck` (the name, or a RegExp, of
	// the PR check that searches for the terms in CI, read instead in a cloud session, which has no
	// secrets), and `skip(file)` for files the project doesn't own (generated from upstream).
	// privateTerms: { file: '~/.my-project/private-terms.txt', ciCheck: /^Gate/ },

	// Variables for every command pr-ready runs (undefined removes one from the inherited environment).
	// env: { WRANGLER_SEND_METRICS: 'false' },

	// Steps run once before any test (the touched files' or the suites'): the generated files a fresh
	// clone lacks, such as `svelte-kit sync` or generated types. A failure stops the tests.
	// prepare: [{ label: 'svelte-kit sync', command: 'npx svelte-kit sync' }],

	// The touched files' tests, pr-ready's default run. Return a list of steps, or undefined for the
	// default: `vitest related` over the changed code. A step is { label, command, cwd?, env?,
	// playwright? } (playwright: true prints its counts per project).
	// touchedTests: (files, ctx) => undefined,
	// Which of `suites` the touched files' tests stand for, so the rest are named as left to the PR's
	// checks. Default ['unit'].
	// touchedSuites: ['unit'],

	// The PR routine's whole suites, in run order, for `pr-ready --suites` (only those whose `when`
	// matches a changed file) and `--suites=all`. `when` is a RegExp over the repo-relative path, or a
	// function of it.
	suites: [
		{ name: 'unit', when: /^(src|scripts|tests)\/|^[^/]+\.(json|ts|mjs)$/, steps: [{ label: 'npm test', command: 'npm test' }] },
	],

	// The build whose output pr-ready compares with the branch's base on main. `command` runs in the
	// repo and in a temporary worktree at .process/base/ (inside the repo, so the project's
	// node_modules are found by walking up), `output` is the folder it writes, relative to either.
	// Resolve the build's tool from the working directory (e.g. `npx --no-install astro build`), not
	// by absolute path from the repo root: when the lockfile changed, the base gets its own `npm ci`,
	// and a tool named from the root runs the branch's new version against the base's old packages.
	// A checkout's own path is masked in text files. What else changes on every build (a build time) is
	// best pinned through `env`, since it can change hashed file names too: for SvelteKit, set
	// `version: { name: process.env.BUILD_VERSION ?? Date.now().toString() }` in Kit's config and
	// `env: { BUILD_VERSION: 'compare' }` here. `normalise(text, file)` takes the rest out of a file's text
	// (a service worker's list of files, whose order follows their hashes: sort it).
	// build: { command: 'npm run build', output: 'dist', env: {} },

	// --- after-merge ---------------------------------------------------------------------------

	// The workflow files run for a merge commit on main, followed in order: a later one runs on the one
	// before's `workflow_run` (a deploy after the Gate). `deployJob`: a RegExp a job among them must
	// match, when the deploy is a job rather than a workflow. `graceMinutes`: how long a later workflow
	// may take to appear. Default: gate.yml, no deploy job, 3 minutes.
	afterMerge: { workflows: ['gate.yml'] },

	// The live checks: `url` (an https origin, or a function returning one or undefined to skip),
	// `paths` checked when no --live is given (default '/'), `hideUrl` (print paths and statuses only),
	// and `check(url, specs, ctx)` to run the project's own checks instead of the default fetch
	// (specs: { path, text? }[]; return { path, ok, got }[]).
	// live: { url: 'https://example.com', paths: ['/'] },

	// --- self-merge ----------------------------------------------------------------------------

	// Record PRs merge themselves once their checks are green (self-merge.mjs): by default a new file
	// in decisions/ and lessons added to or removed from upstream-candidates/. `paths` replaces those
	// rules ({ match: RegExp or function of the path, statuses?: added | modified | removed | renamed });
	// `refuseLabels` keeps PRs with those labels for the owner (default background, draft-slice);
	// `method` is the merge method (default merge); `off: true` turns it off.
	// selfMerge: { method: 'merge' },

	// --- The project's own sections ------------------------------------------------------------

	// Extra sections for each script: { title, after?, run(ctx) }. `after` is the start of a built-in
	// section's title to follow; without it the section goes last. A section that throws prints
	// UNAVAILABLE and the rest carry on.
	sections: {
		'session-start': [],
		'pr-ready': [],
		'after-merge': [],
	},
} satisfies Hooks;

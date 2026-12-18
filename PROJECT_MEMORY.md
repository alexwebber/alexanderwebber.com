# Project Memory

Running context for this repo, kept in-repo so it survives conversation compaction/resets.
Update this as decisions get made — treat it as the source of truth alongside
`.specify/memory/constitution.md`. **Decisions and their reasons are one file each in
[`decisions/`](decisions/)** (the archive to 17 Dec 2026 in [`DECISIONS.md`](DECISIONS.md), frozen),
read on demand (search for the topic at hand); this file keeps what's next and how we work.

## Next session

- **Status (2026-11-07):** Running (001), Fundraising (002) and the journey story (003) are live, and
  003's launch is done: live checks (T087), guided review (T088), reader test skipped (T089). The
  review's desktop changes are live (#134 to #137): on a wide screen the chapter list sits beside the
  text, 18 px from 1200 px, the usual frame. The first nightly Quality run with the story passed every
  page type. House-process 0.30.0 (the house process scripts, 2026-12-18) and Spec Kit 1.5.1 (2026-12-17) are installed. Open: 003's standing follow-ups (T090–T092, below).
- **Spec 004, the interactive CV (2026-12-10):** all seven slices are merged and the real CV is live at
  `/cv/`, unlisted (#187, 9 Dec; T116's live checks passed). T117's review with the owner on 10 Dec: the
  phone reads well; the desktop's two faults (most bars named only on hover; the card opening out of
  sight beneath the picture) are fixed and live (#189, 10 Dec: every bar named; the card in a dialog
  over the picture). He passed the live desktop on 12 Dec. T119 ran on 13 Dec: the visual PDF (the second
  download) and two re-approved items went to the still unlisted page. **The CV is public** (T118 done: #203,
  17 Dec, with spec 006's go-live; his live review passed). T119 stays open for each later approved change. The CV page's
  LinkedIn link and the home page's LinkedIn button come from `page.linkedin`, imported on 17 Dec (the
  `006-linkedin-button` PR, from career #23's export; the main session, no subagent, CI running the full
  suites). `import-cv` now prints what an export changes against `data/cv/` (by kind, field name and count),
  which is T109's sharing check's input.
  - **Sharing rules re-confirmed on:** 2026-12-08 (T107; passed to `import-cv` as `--rules-checked`).
    The whole set was approved in the career record (T108); the sharing check (T109) sent two cards back
    for a fresh approval, given on 9 Dec, before the import.
  - **The export's location:** `C:\temp\cv-export\`, outside every repository, written by the career
    record's own script. Only the files `import-cv` writes to `data/cv/` enter this repo.
  - **Each newly approved PDF or text change** comes the same way as slice 7 (T119).
  - Use counts (US6) are built outside this repo. The CV's paper forms are done in the private career
    repo; nothing comes here before the owner approves that exact text.
- **Spec 006, the home page (2026-12-14):** spec (#192) and plan (#194) merged;
  `specs/006-home-page/tasks.md` has four slices: 1 files and checks (the `home` boundary area, the shared
  pieces lifted from the CV and Running, the `PRIVATE_TERMS` secret, the home text's schema, approval and
  refusals), 2 the page in previews, 3 the words (in-chat question rounds, then his phone review), 4 go-live
  with spec 004's T118. Nothing a visitor sees changes before slice 4. **Slice 1** merged (#198, 14 Dec; the
  `PRIVATE_TERMS` secret is set). **Slice 2** (the page in previews) merged (#199, 16 Dec; the site name stays
  in the header, as recommended). **Slice 3 (the words)** merged (#200, 16 Dec; his phone review passed, T052),
  with the drills' fix (#201). **The photo (T056)** merged (#202, 16 Dec). **Live since 17 Dec** (#203; T054's
  checks and his T055 review passed). Open: the standing follow-ups. **T057** belongs to the session that
  publishes Writing's first piece: in that PR's after-merge, check live that `/` shows Writing's door, the
  header shows "Writing" (its underline below the "g", as Running's), and *What's coming*'s Writing item is
  gone, then tick T057. **T058** (race day) is in `process/triggers.yaml` for 4 Apr 2027. **T059**: whenever a
  term is added to the private-terms file, `gh secret set PRIVATE_TERMS` again the same session. **Next (from HQ's
  *homepage* stream): the site-wide navigation**, his one concern at the review: CV and Running vanish from the
  header once a visitor leaves `/`. He picked option **A** (`DECISIONS.md`, 17 Dec): one header on every
  page, Running's links as page tabs under its title. Mocked up on the real pages and approved as shown the
  same day; **spec 007** (`specs/007-site-navigation/`) is written (#206), and its plan and tasks (17 Dec):
  live at merge, no switch; spec 007 moves Writing's two links into the page. **The build PR** (branch
  `007-site-nav-build`, 17 Dec) holds all four task groups (T003–T030) and the screenshots (T031); his name is
  1rem below 22.5rem (his pick after T012's measurement). **Live since 17 Dec** (#209); the live checks and
  his review passed (T033–T035), and the header's underline was lowered below the descenders after it
  (#210, live 17 Dec). Spec 007 is done.
- **Parallel workstreams (owner, 2026-11-14):** several workstreams run side by side, coordinated
  from the private repo `alexwebber/hq` (`C:\Projects\hq`, set up 2026-11-14), not this site. This
  repo is one stream among several (HQ's *maintenance* and, later, the CV page and blog). A session
  on any other stream opens in `C:\Projects\hq`.
- **Elevation corrected from repeat passes (2026-11-20, this PR):** the altimeter's drift is fitted
  from the places a run passes more than once, with the 2026-11-19 gain-and-loss levelling as the
  fallback (`DECISIONS.md`). `PROCESSOR_VERSION` 7 republishes every run only when Refresh fetches
  something new or at its 00:17 UTC daily run: after the merge, dispatch Refresh with
  `reimport_from=<today>` and `missing_only=true`, then check a few run pages' charts and notes
  live. To be re-evaluated once it has been live for a while (owner).
- **Body fat joined across the scale's reset (#157, live 2026-11-25):** `health-steps.yaml`
  (FR-062a) shifts readings from 6 Nov 2026 by 8.5 points; the goal stays paused until a DEXA at
  about 93 kg (`DECISIONS.md`). Checked live: the joined chart at 25.7%, its note, the goal card's
  pause, and the first new reading (25 Nov) joined at 25.7%.
- **SC-002 measured (T149, 2026-11-25):** all 19 runs synced since go-live appeared on the site
  within 3 h (100%; slowest 2.0 h, median 1.1 h), measured from intervals.icu's `created` in each
  raw `detail.json` to the end of the Refresh run that first published it (`DECISIONS.md`).
- **`/pr-ready` runs only the touched files' tests by default (2026-11-25):** the PR's checks run
  the full suites; `--suites` is for what CI can't cover (the skill says when).
- **Next session (here):** work in this repo comes from HQ's *maintenance* stream: the recurring
  site-upkeep task, designed after HQ's cloud-sessions review. Releases of Astro (the framework) and
  key libraries are adopted, not skipped as routine (the owner's rule): Astro 7.4.14, MapLibre GL
  6.21.0 and Satori 0.64.3 came in on 6 Dec with Spec Kit 1.4.8 (`DECISIONS.md`). Wrangler is
  adopted the same way since 3 Dec: its hold at 4.152.0 is lifted (`DECISIONS.md`).
  Deploy builds take freshness from the live site since 1 Dec (`DECISIONS.md`). Sessions open in
  `C:\Projects\hq`. Nothing from the career repo comes into this repo before the owner approves that
  exact text.
- **The Martlets story is live** (2026-11-10, #141) on the site and JustGiving. When the CV & Blog
  work specifies its drafting eval suite, its first example is this story, anonymised (owner, #141;
  the draft is in `C:\temp\story-draft.md`).
- **At reviews** (fold in, never as chores):
  - Offer a fresh Garmin training-status and predictions reading.
  - 002 T119: check the site's figures match JustGiving's; the tally is **2 of 10**.
- **The journey story (003):**
  - **Private files:** answers and every approval `C:\temp\journey-answers.md` (its privacy rules at
    the end of each round), the read-through `C:\temp\journey-story-review.md`, the wording drafts
    `C:\temp\journey-wording-draft.md`. Words the owner cut stay out of the repo for good.
  - **Standing follow-ups after launch** (event-triggered; T090, a new chapter after Brighton, is in
    `process/triggers.yaml`): **T091**, whenever the owner wants photos in a chapter, check each
    against FR-062 with them, `npm run add-chapter-photo`, and a fresh approval. (T092 is done: the
    Martlets story extended `VOICE.md`, 2026-11-10.)
- **Spec order** (owner, 2026-11-07, replacing 2026-11-01's): **1. the CV:** a CV document first,
  drafted from a private single source of truth (`alexwebber/career`) that also feeds the site's CV
  page and a LinkedIn profile; then the CV page as spec 004, unlisted at first. **2. Writing (the
  blog), spec 005, alongside spec 004** (owner, 2026-11-27: public as soon as possible). The private
  family-admin tool lives in its own repo, not this site (details in the agent's local memory).
- **Spec 005, Writing (2026-12-05):** tasked (`specs/005-writing/tasks.md`, 139 tasks; the analysis and
  the owner's three answers in `DECISIONS.md`; constitution **1.1.0**: an open PR may carry draft site
  text, the merge is publication). **Next, from HQ's *content* stream, two sessions side by side:**
  - **Slice 1a (T001–T055) is merged and live** (#180, 6 Dec; nothing a visitor sees changed): all four
    boxes kept as recommended (`DECISIONS.md`, 8 Dec), `/after-merge 180` green.
  - **The words are approved** (T086, T089's words, 8 Dec, brought forward by the owner's pick): the
    section's and strand's files, the note and the home page's line are committed exactly on
    `005-writing-slice1b`, the content PR's branch (no PR yet), and the UI labels stay as built. Friday
    builds the PR on that branch (rebased on `main`), adding the brief and `sources.yaml`; T082's issue
    says the words are done, so Saturday is his edits and take only.
  - **Slice 1-store, Phase 4 (T059–T081), now**, in the private `alexwebber/writing-sources`
    (created by T061, cloned to `C:\Projects\writing-sources`). At its start: the issues for the
    terms-check session (T059, due **Wed 9 Dec**, the owner watching) and `claude setup-token` (T060,
    due **Thu 10 Dec**); the rehearsal of the locked-down command (T076) must show `mcp: none` before the
    first fetch on Thu 10 Dec. The owner's ticked list of 30 sources goes into that repository as
    `allowlist-seed.md` (T061), from the session's own hand-off.
  - The dates are the latest each can finish, not start dates (owner, 5 Dec): only the first brief's
    drafting (Fri 11 Dec, the week it covers) and his time (Sat 12 Dec) are fixed.
  - Then **slice 1b (T082–T095)**: the first brief drafted Fri 11 Dec, his edits and take and the words
    on **Sat 12 Dec**, the merge and deploy on **Sun 13 Dec** (SC-001). *If time runs short* in
    tasks.md says what may move to slice 2 and what never does.
  Fetched text never enters this repository (FR-025). The drafting eval suite's first post example is
  the Martlets story, anonymised (below).
- **The career SSOT (private):** facts are marked `[draft]`, `[confirmed]` or `[approved]`, each with
  its source; work sources come through the repo's `briefs/`, run by the owner at work, outputs in
  `C:\temp\career-sources\` (raw files never committed anywhere). Its PRs follow the house rule.
- **Standing notes:**
  - **Secrets from the owner** come through a local file outside the repo (`C:\temp\keys.txt`,
    `NAME: value` lines) that the agent passes to `gh secret set --body` and the user environment,
    printing nothing. Never a PowerShell pipe, which adds a BOM to the secret.
  - **Private terms** for `/pr-ready` are in `C:\temp\private-terms.txt`. Add one whenever the owner
    shares a private name, place or detail.
  - **Spec Kit upgrades:** run `C:\Projects\software-factory\scripts\upgrade-speckit.ps1` from the
    project folder after upgrading the CLI (PLAYBOOK > Upgrading Spec Kit).
  - **A refresh that logs "Publishing: the last refresh's deploy didn't finish"** redeployed after
    a failed deploy (002 T108). Check why the earlier deploy failed.
  - **Race pages, maps and photos** are only on the test preview (`/race-preview/` in a
    `SHELL_PREVIEW=1` build) until Brighton.
  - **Sessions are local (Windows)** by default; the cloud credits ended on 2026-11-05. A cloud
    session sets itself up (SessionStart hook: check `node_modules/.session-start.sha256` exists) and
    can reach the live site, but has no `gh api`, `pwsh` or secrets.

## Vision

alexanderwebber.com is Alexander Webber's personal site: a warm, data-rich home for his running
(progress, targets, races, charity fundraising, PBs, videos, training/health/performance
metrics), and a professional CV & AI/software-engineering blog that opens future job
opportunities. Built spec-first with Spec Kit as a modular site that can grow new sections.

## Phasing

1. **Running** — first feature. Garmin-driven stats, races & PBs, targets, charity fundraising
   (Brighton Marathon, 2027-04-04, for Martlets hospice), videos.
2. **CV & Blog** — professional section; AI-drafted, owner-approved content with a living
   `VOICE.md` style guide.
3. **Future sections** — added as self-contained modules (constitution Principle VII).

## Working norms

House defaults from [software-factory](https://github.com/alexwebber/software-factory), plus
project-specific notes.

- **The agent orchestrates.** The coding agent owns, remembers and runs all process (spec-kit
  steps, version checks, lesson capture, model canaries, follow-ups after PRs merge) and pulls
  what it needs from the owner. The owner contributes thoughts, experience and judgement, and is
  never handed a manual workflow to remember. Any owner input is folded into reviews they're
  already doing. If the agent can check something itself (e.g. whether a PR merged), it does.
- **One session per phase; the agent writes the handoff.** Each Claude Code session covers one
  phase of work: specify (+ clarify), plan, tasks (+ analyze), one implement slice, or one
  unrelated concern (e.g. playbook maintenance). New sessions are cheap, because `CLAUDE.md`
  auto-loads this file and the constitution. Long sessions cost more per turn (the whole
  conversation is re-sent) and lose focus (compaction is lossy). When a phase's PR is raised, or
  the context has been compacted, or the conversation has drifted across concerns, the agent
  updates *Next session* above and tells the owner it's a good point to start a new session. The
  owner then opens one in the project folder and types "continue". Quick follow-ups (PR
  conflicts, small review fixes, an in-progress question round) stay in the current session.
  (Adopted from house-process 0.7.0.)
- **Hand off at about 200k context** (house-process 0.26.0, adopted 2026-12-17). Every request
  re-reads the whole context, so a session's cost grows with its requests × its size. After each
  piece of work the agent runs `node .specify/extensions/house-process/scripts/node/context-size.mjs`;
  when it prints `HANDOFF DUE`, the agent finishes the step in hand, writes the hand-off
  (`/speckit-house-process-handoff`) and gives the owner a ready-to-paste line for a fresh session.
- **Small pieces of work, nothing waited on** (house-process 0.26.0). A slice with real code goes to
  one fresh subagent per task group of about 5 to 8 tasks, each brief naming exactly what to read
  (`/speckit-house-process-implement-brief`). Data imports, switches and data-only PRs are the
  *small-change path*: done in the main session, no subagent. Locally, the tests of the files a
  change touches (`/pr-ready`, no `--suites` unless a task names something CI can't run); CI runs
  the rest. A long run goes in the background and is checked once, not polled.
- **Pull requests, not direct commits to `main`.** All changes go on a branch and are raised as
  a PR for the owner to review and merge. Coding agents don't push to `main` or merge their own
  PRs unless explicitly asked. Anything the owner needs to confirm goes in the PR body as a
  checkbox question. If the PR merges with any left unanswered, the next session asks them
  before building on them. Before telling the owner a PR is ready, and again after it merges,
  the agent checks that every check on it is green (`gh pr checks`), not just the required ones.
  After a merge, that includes `main`'s own run, which it waits for to the end. `/pr-ready`
  runs the PR routine's checks, and `/after-merge <pr>` the post-merge ones.
- **Draw requirements out with questions.** For specs, clarifications and design decisions, the
  agent asks focused rounds of questions with recommended options rather than expecting the
  owner to supply everything up front.
- **The owner sees the real site** (owner, 2026-10-23). Every PR that changes what visitors see
  has a *How to view it* section: the exact URLs to open once it merges and deploys (workers.dev
  until go-live), what to look at on a phone and on a desktop, and what isn't built yet. After
  the merge, the agent checks that the deploy finished before pointing the owner at it. Each
  phase that ships pages starts its next session with a short guided review of the live site
  and a question round on what the owner saw.
- **Run spec-kit commands as real subagents.** `/speckit-*` commands are dispatched via the
  Agent tool to a subagent that follows the actual `.claude/skills/speckit-*/SKILL.md`, not
  simulated inline by the main conversation. Subagents can't converse with the owner, so the
  main conversation runs the question rounds first and passes the gathered answers in.
  Exceptions: interactive house-process commands that need the owner's picks partway through
  (e.g. harvest-lessons) run in the main conversation, following their SKILL.md; so does the
  small-change path above.
- **Model selection, evolved by canaries.** Starting assumption: routine work (spikes,
  implementation, well-scoped specify/tasks/implement runs) stays on the session's default
  model. Architecturally consequential steps (e.g. `/speckit-specify` or `/speckit-plan` on
  foundational pieces) get a per-call Opus override, flagged each time. The agent tests and
  evolves this itself via `speckit.house-process.model-canary`: it reruns a step on another
  model when the owner is unhappy with an output. A canary costs 2–3.5× the step, and the
  agent can't see the owner's remaining plan usage. So trying each new model once per step type
  and sampling about 1 in 4 high-value steps happen only if this project opts in. The owner says
  when usage is running low; the agent doesn't ask for usage screenshots. Results, including
  token cost, are logged in `canaries.md`. The judge is never one of the candidate models. Norm
  changes are proposed only once a pattern holds. **Project override (2026-10-04):** this
  project does not opt in. Canaries run only when the owner is unhappy with an output, because
  of plan usage limits. The agent logs each step's token cost anyway.
- **Don't miss important updates.** Check the components in use for updates and adopt the ones
  that matter: new releases of core components (Spec Kit, the main framework, key libraries),
  security fixes that affect us, and fixes/features we'd benefit from. New dependencies start on
  their current release. Routine bumps of supporting tools that work fine can be skipped — the
  agent recommends rather than blanket-upgrading. `/session-start` runs software-factory's
  `scripts/check-versions.ps1` and checks the core npm packages. A deliberate pin of a core
  component gets a file in `decisions/` saying why, and a line in `holds` in
  `process/hooks.ts`.
- **Research before choosing dependencies.** Verify a library/service is current and maintained
  rather than picking from memory, and record the comparison in `decisions/` (see the Garmin
  library decision in `DECISIONS.md`).
- **Capture lessons in the moment; send them upstream later.** Add a one-line entry to
  *Upstream candidates* below **immediately** — don't wait for a milestone — whenever the agent:
  works around a tool/environment problem; is corrected or told a preference by the owner; finds
  software-factory wrong or missing something; or hits a procedure that behaved unexpectedly.
  Capturing is cheap and needs no approval. Sending upstream happens via
  `/speckit-house-process-harvest-lessons` (offered after `/speckit-plan` and
  `/speckit-implement`, or run any time), which proposes changes for the owner to approve.
- **Repeated procedures become scripts** (owner, 2026-11-05). The recurring checks are
  house-process scripts (Node, on `gh api`, the same on the laptop and in a cloud session; house-process
  0.30.0, adopted 2026-12-18) behind thin project skills, with the site's settings and extra sections in
  `process/hooks.ts`: `/session-start` at the start of every session, `/pr-ready` before raising a PR
  and calling it ready, `/after-merge <pr>` once a PR merges. When the agent finds itself doing a
  procedure by hand a second time, it extends the hooks, adds a script under `scripts/process/`, or
  proposes the change to the house scripts upstream. Dated follow-ups go in `process/triggers.yaml`, which `/session-start`
  lists when due. **This covers every part of the SDLC** (owner, 2026-11-05): implementation
  patterns (cards, charts, data files, tests) and reviews become skills too, here or in
  software-factory when they'd help any project. A lesson about how to do a task updates its skill.
  **The loop that keeps them improving** (owner, 2026-11-05) is agent-run: each subagent brief
  asks for skill gaps, which the same PR fixes; each handoff adds or counts up tasks done by hand
  in `process/skill-candidates.yaml` (listed by `/session-start`), and a candidate is built before
  the work its `next` names; the lesson harvest reviews skills used, unused or out of date.
- Spec Kit runs via the Claude integration with PowerShell scripts; house standards are
  installed from software-factory in dev mode (preset `house-constitution`, extension
  `house-process`). Open `C:\Projects\alexanderwebber-workspace.code-workspace` to work on the
  site and the playbook side by side.

## Upstream candidates

Since the harvest of 2026-12-12 ([software-factory#31](https://github.com/alexwebber/software-factory/pull/31)),
which took every entry up to then:

- An unquoted all-digit value in YAML is a number, so a placeholder sha256 of zeros in a contract's example
  failed its own schema as the integer 0 (spec 006, 14 Dec). Quote hashes in examples and fixtures.
- Extracting markup into a child component drops the parent's scoped-style attribute from the moved
  elements: Astro passes the parent's `data-astro-cid-*` to the child as a prop set to `true`, which a spread
  renders as `="true"` on one element only (spec 006, 14 Dec). Put it back bare on each moved element, or
  expect every page using it to change in a `dist/` diff.
- A computed-style comparison of two builds served side by side differs run to run in widths and heights
  when web fonts arrive at different moments; block the font files on both sides (`context.route`) so both lay
  out with the fallback, and compare `@font-face` and preloads separately (spec 006, 14 Dec).
- `commit-step.ps1` refuses a path with brackets (`tests/fixtures/home-preview/[state].astro`): git and
  `Test-Path` read `[...]` as a glob. Pass the folder for now; the fix is `-LiteralPath` and git's
  `:(literal)` pathspec in the script (spec 006, 16 Dec).
- An `export const X = 'lit'` widens to `string` when spread into an array beside literal tuples
  (`[...STATES, X]`), which `astro check` then refuses where a union is expected: declare it `as const`
  (spec 006, 16 Dec).
- A drill that asserts an exact warning list must pin every environment input the validator reads (here
  the private-terms list: a made-up list set for the file, the real file pointed away), or it passes only
  where that input happens to exist: three drills passed on the laptop, which has the list, and failed in
  CI, which doesn't (spec 006, 16 Dec).
- A go-live that waits on a value arriving through an export needs the export's shape checked for that field
  before the build: the 17 Dec CV export carried the LinkedIn address in both PDFs but not as `page.linkedin`,
  an optional field, so the import, the gate and every suite passed with the home page's LinkedIn button
  absent (spec 006, 17 Dec).
- A computed-style comparison must compare property by property: `getComputedStyle` lists custom properties
  (`--x`) in stylesheet order, so joining its list into one string called every element changed when only the
  CSS rules' order had moved; and pair elements without `style`, `link` and `script`, or one extra inline
  style block shifts every pairing after it (spec 006, 17 Dec).
- axe-core 4.14.1 reports `color-contrast` on a button under dark scheme plus forced colours from the authored
  colour (1.33:1) while Chromium draws it yellow on black; check the drawn pixels before treating it as real
  (spec 006, 17 Dec).
- House-process 0.30.0's `scripts/node/process/lib.mjs` has no JSDoc, so a project's TypeScript test that
  imports it reads `directCommits(commits, allowed = [], allow = () => false)`'s `allow` as taking no
  argument, and `astro check` refuses the hooks' `mainCommits.allow` there (house-process 0.30.0 adoption,
  18 Dec). Type the exported helpers with JSDoc (or ship a `lib.d.ts` beside `hooks.d.ts`).

## Open questions

- None open. See `BACKLOG.md` for deferred/future work items.

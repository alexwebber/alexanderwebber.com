# Project Memory

Running context for this repo, kept in-repo so it survives conversation compaction/resets.
Update this as decisions get made — treat it as the source of truth alongside
`.specify/memory/constitution.md`. **Decisions and their reasons are in [`DECISIONS.md`](DECISIONS.md)**,
read on demand (search it for the topic at hand); this file keeps what's next and how we work.

## Next session

- **Status (2026-11-07):** Running (001), Fundraising (002) and the journey story (003) are live, and
  003's launch is done: live checks (T087), guided review (T088), reader test skipped (T089). The
  review's desktop changes are live (#134 to #137): on a wide screen the chapter list sits beside the
  text, 18 px from 1200 px, the usual frame. The first nightly Quality run with the story passed every
  page type. House-process 0.17.0 is installed (2026-11-25). Open: 003's standing follow-ups (T090–T092, below).
- **Spec 004, the interactive CV (2026-12-10):** all seven slices are merged and the real CV is live at
  `/cv/`, unlisted (#187, 9 Dec; T116's live checks passed). T117's review with the owner on 10 Dec: the
  phone reads well; the desktop's two faults (most bars named only on hover; the card opening out of
  sight beneath the picture) are fixed in the PR on branch `004-cv-left-labels` (every bar named; the
  card in a dialog over the picture). After it merges: `/after-merge` with `--live=/cv/`, then show him
  the desktop once more. Still open: T118 (going fully public, when he says) and T119 (each newly
  approved PDF or text change).
  - **Sharing rules re-confirmed on:** 2026-12-08 (T107; passed to `import-cv` as `--rules-checked`).
    The whole set was approved in the career record (T108); the sharing check (T109) sent two cards back
    for a fresh approval, given on 9 Dec, before the import.
  - **The export's location:** `C:\temp\cv-export\`, outside every repository, written by the career
    record's own script. Only the files `import-cv` writes to `data/cv/` enter this repo.
  - **Each newly approved PDF or text change** comes the same way as slice 7 (T119). The page stays
    unlisted until he says otherwise (T118).
  - Use counts (US6) are built outside this repo. The CV's paper forms are done in the private career
    repo; nothing comes here before the owner approves that exact text.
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
  - **Slice 1a (T001–T055) is PR #180** (5 Dec), made-up text, nothing a visitor sees changes
    (byte-identical `dist/`); the owner merges it by **Thu 10 Dec** (T058's issue is in HQ). Four
    keep-or-change boxes (T056): any change he asks for is made on its branch before the merge; at the
    next session, ask any box left unticked and record each pick in `DECISIONS.md`. After the merge,
    `/after-merge 180`.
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
  Exception: interactive house-process commands that need the owner's picks partway through
  (e.g. harvest-lessons) run in the main conversation, following their SKILL.md.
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
  component gets a `DECISIONS.md` entry saying why, and a line in `HOLDS` in
  `scripts/process/session-start.ts`.
- **Research before choosing dependencies.** Verify a library/service is current and maintained
  rather than picking from memory, and record the comparison in `DECISIONS.md` (see the Garmin
  library decision there).
- **Capture lessons in the moment; send them upstream later.** Add a one-line entry to
  *Upstream candidates* below **immediately** — don't wait for a milestone — whenever the agent:
  works around a tool/environment problem; is corrected or told a preference by the owner; finds
  software-factory wrong or missing something; or hits a procedure that behaved unexpectedly.
  Capturing is cheap and needs no approval. Sending upstream happens via
  `/speckit-house-process-harvest-lessons` (offered after `/speckit-plan` and
  `/speckit-implement`, or run any time), which proposes changes for the owner to approve.
- **Repeated procedures become scripts** (owner, 2026-11-05). The recurring checks are
  `scripts/process/` scripts behind thin project skills: `/session-start` at the start of every
  session, `/pr-ready` before raising a PR and calling it ready, `/after-merge <pr>` once a PR
  merges. When the agent finds itself doing a procedure by hand a second time, it extends
  these or adds one. Dated follow-ups go in `process/triggers.yaml`, which `/session-start`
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

Since the harvest of 2026-11-25 ([software-factory#22](https://github.com/alexwebber/software-factory/pull/22)),
which took every entry up to then:

- On a branch not named `NNN-feature` (e.g. `004-interactive-cv-tasks`), `setup-tasks.ps1` ignores
  `SPECIFY_FEATURE` and fails ("Feature directory not found"); setting `SPECIFY_FEATURE_DIRECTORY` to the
  feature folder's absolute path works. A subagent brief should give that variable (spec 004's tasks,
  2026-11-25).
- json-schema-to-typescript declares a `$defs` object that another file references (titled or not) in
  every file that uses it, so a generated index of `export type *` clashes (TS2308). Copying the def into
  each file doesn't help; the index has to export each name once (and refuse two different declarations
  of one name). Spec 004 slice 1's `scripts/gen-types.ts` does (2026-11-26).
- Git for Windows converts the line endings of a PDF it guesses is text (a small hand-written one is all
  ASCII), which changes its bytes and so any hash over them; a repo's first PDF needs `*.pdf binary` in
  `.gitattributes` (spec 004 slice 1, 2026-11-26).
- Committed output that a generator writes with LF (a test that regenerates fixtures and compares) shows
  as modified on every run in a Windows checkout with `core.autocrlf`, with no content change; give the
  generated paths `text eol=lf` by extension when the generator lands (2026-12-03).
- `check-prerequisites.ps1 -Json` on a slice branch (`004-interactive-cv-slice1`) reported spec 003's
  folder, from a stale feature pointer; `/speckit-implement` should check FEATURE_DIR against the branch's
  number before trusting it (2026-11-26).
- A sentinel test found what reading didn't: a schema message's value was stripped only when it matched
  `JSON.stringify(value)`, but the shared messages quote the raw string, so a value with a line break
  came back whole. Strip values the way the message writer writes them (spec 004 slice 1, 2026-11-26).
- `@axe-core/playwright` hangs on a page opened with `javaScriptEnabled: false` (it injects a script);
  check a no-script layout's accessibility with scripts on and the script's classes removed (spec 004
  slice 2, 2026-11-27).
- On back and forward, Chrome focuses the element the URL's fragment names (when it's focusable) after
  `popstate`, overriding focus a hash router set; restore it in a `setTimeout` and test focus after
  `goBack()` (spec 004 slice 2, 2026-11-27).
- A phone-number scan over built HTML matched an SVG path's coordinates ("M12 2.5l2.9 6.1 6.6.8…"); scan
  and test the whole HTML, not tag-stripped text, and write path data with commas (spec 004 slice 2,
  2026-11-27).
- Astro's Fonts API copies the configured font files into `dist/_astro/fonts/` on every build, even when
  no page renders `<Font />`, so a `dist/` comparison shows them added (spec 004 slice 2, 2026-11-27).
- A subagent without a private file (the private-terms list) ran `pr-ready` and was told "Ready: no
  private terms"; a check that was skipped must say so in its verdict line (spec 004 slice 2, 2026-11-27).
- A brief that names a design source the subagent can't read ("the visual CV's palette", in a private
  repo) gets an invented substitute: copy the values the slice needs into the brief, or into the plan,
  before dispatch (spec 004 slice 2, 2026-11-27).
- `String.prototype.replace` with a string replacement expands `$'`, `` $` `` and `$&`: a scripted edit
  whose new text held a template literal ending in `$` spliced half a file into itself. Pass a function as
  the replacement (spec 004 slice 3, 2026-11-28).
- SVG in Chrome: a stroked shape's `getBoundingClientRect` leaves out the stroke, so Playwright calls a
  stroked line "not visible"; text inside a `display: none` group still returns range boxes; and an
  inline `<svg>` holding links becomes a Tab stop of its own unless it has `tabindex="-1"` (spec 004
  slice 3, 2026-11-28).
- Read the subagent's screenshots at the largest made-up state, not only the typical one: year lines
  crossing long lane names showed only in `stress`, after every test had passed (spec 004 slice 3,
  2026-11-28).
- Run a new content check over the real documents it will meet before shipping it, not only the
  fixtures: the CV's PDF phone check passed every made-up PDF, and a local run over real generated PDFs
  failed on CreationDate and ModDate, whose `D:YYYYMMDDHHmmSS` dates read as phone numbers. Print
  pass/fail and field names only, never the text (spec 004 slice 5, 2026-12-01).
- Playwright's `page.clock.install()` lets time flow: a test meant to hold a page's `setTimeout` until
  after a key press passed or failed by luck (3 of 6). `pauseAt()` after the page loads holds every timer
  until `runFor()`, and the race test then failed 18 of 18 without the fix (spec 004 slice 5, 2026-12-01).
- Node 24 evaluates `node -` (stdin) as TypeScript, and a RegExp built from a template literal with
  `\[` matched nothing there; and Git Bash heredocs and `node -e` each strip a layer of backslashes.
  Write a scripted edit to a `.cjs` file with the Write tool, and prefer plain `indexOf` to a regex built
  from a string (spec 004 slice 5, 2026-12-01).
- Astro 7 allows one `astro preview` per project: a preview left running (here on another port) made
  `lighthouse-budget.mjs` fail with "astro preview did not start on :4322", the real message ("Another
  astro preview server is already running") swallowed by its `stdio: 'ignore'`. `astro preview stop` ends
  it (auto mode refused killing the process by id). The script should pass `--force` or print the child's
  output when it doesn't start (spec 004 slice 6, 2026-12-01).
- satori sizes a box content-box for borders too: a ring drawn as a bordered circle came out larger than a
  dot of the same width. Look at a zoomed crop of the rendered PNG, not only the whole card, before trusting
  small marks (spec 004 slice 6, 2026-12-01).
- Print emulation stands in for a PDF renderer: with no poppler or PyMuPDF, `page.emulateMedia({ media:
  'print' })` and a screenshot at A4 width (794 px) showed the printed layout. And `break-inside: avoid`
  on a tall figure carries it to page two when it doesn't fit what's left of page one (spec 004 slice 6,
  2026-12-01).
- Read Cloudflare's `_headers` rules before relying on them with a Worker: they apply only to responses
  served straight from assets, never to ones the Worker makes (`run_worker_first` paths), one splat per
  rule (spec 004 slice 6, 2026-12-01).
- Claude Code's `--bare` never reads OAuth credentials, so a locked-down CI run on a subscription token can't
  use it; isolate it instead (a fresh working folder, an empty `HOME`) and check the session's init event for
  its tools and MCP servers (spec 005 plan, 2026-12-04).
- `anthropics/claude-code-action` always arms the agent with a GitHub token and git tooling; for an agent that
  must hold no token, call the CLI directly in a job with `permissions: {}` (spec 005 plan, 2026-12-04).
- On Linux, Claude Code's default tool set leaves out Glob and Grep: name them in `--tools`, or a file-only
  agent has no search (spec 005 plan, 2026-12-04).
- WebFetch saved long docs pages (52 KB, 97 KB) to a file instead of answering the prompt; grep the saved file
  for the rows needed (spec 005 plan, 2026-12-04).
- This Spec Kit's PowerShell scripts have no update-agent-context script, so a plan brief should say "if
  present" (spec 005 plan, 2026-12-04).
- A plan's owner confirmations are better asked in a second in-session question round once the plan is
  drafted than left as PR checkboxes: the owner answered four in one round, and the PR went up with none open
  (spec 005 plan, 2026-12-04).
- A plan's constitution check passed a design that put an agent's unapproved draft in a public repository's
  PR (Principle VI: nothing committed that isn't meant for the site); only `/speckit-analyze` caught it. The
  plan's check should ask, for every piece of text a pipeline writes, where it first lands and who can read it
  there before approval (spec 005 tasks, 2026-12-05).
- A subagent costing a recurring job put a weekly AI eval run on the owner's plan to catch a change to rules
  that need no AI to check; when a schedule is added to catch drift, ask what actually drifts and check only
  that (spec 005 tasks, 2026-12-05).
- Satori's `lineClamp` needs `display: block`, and an unbroken word needs `wordBreak: 'break-word'`, or a
  long title runs off a share card; only a stress state with a 50-character word showed it (spec 005
  slice 1a, 2026-12-05).
- A JSON Schema `x-error` replaces the message of every rule failing in its subschema: write one message
  that covers them all (spec 005 slice 1a, 2026-12-05).
- A long implement subagent stalled (no output for 10 minutes on one silent command) and later stopped at
  the plan's 5-hour limit mid-phase; resumed with SendMessage it lost nothing it had committed. Briefs for
  long slices should say: commit after each group of tasks, background long runs, keep commands short
  (spec 005 slice 1a, 2026-12-05).
- A background command that wraps its own `&` returns at once: watch its log, not the task (spec 005
  slice 1a, 2026-12-05).
- `Buffer.prototype.slice()` is a view, not a copy, so it can't protect bytes PDF.js takes over: the
  real 137 KB CV came out of `import-cv` as 0 bytes. Tests missed it because Node puts files under 4 KB in
  its shared 8 KB pool, which PDF.js can't take over; every fixture PDF was 1.5 KB. Copy with `new
  Uint8Array(bytes)`, and test a buffer-handling path with a file over 4 KB (spec 004 slice 7, 2026-12-09).
- Local Vitest's "failed to find the runner" (every file, since slice 3) comes from a lower-case drive
  letter in the working directory (`c:\Projects\...`, which Git Bash's `cd /c/...` gives): run from
  `C:\Projects\...` (`cd C:/Projects/...` in Git Bash, or PowerShell) and the suites run (spec 004
  slice 7, 2026-12-09).
- A layout choice the owner makes on made-up previews can fail on the real content's density: "labels where
  they fit" looked fine on the previews and named 12 of the real CV's 60 bars. When a choice depends on how
  dense the content is, show it on the real data (or a preview at the real density) before it's settled, and
  count the outcome (named / on hover) rather than eyeballing one screenshot (spec 004 T117, 2026-12-10).
- An e2e check that the opened thing is "in the viewport" passed while the reader lost their place: the page
  jumped 620 px to a card beneath the picture. For a detail opened from a picture, also assert the page
  doesn't scroll and that what the detail's buttons change stays in view (spec 004 T117, 2026-12-10).
- Playwright's `webServer` failed to start while an agent's own `astro preview` was still running on another
  port: stop any preview server first (spec 004 T117, 2026-12-10).

## Open questions

- None open. See `BACKLOG.md` for deferred/future work items.

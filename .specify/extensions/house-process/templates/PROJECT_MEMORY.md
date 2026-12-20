# Project Memory

Running context for this repo, kept in-repo so it survives conversation compaction/resets.
Update this as decisions get made — treat it as the source of truth alongside
`.specify/memory/constitution.md`.

## Next session

<!-- Overwritten by the agent at each session boundary (see the "One session per phase" norm).
     A new session reads this first; the owner only needs to type "continue". -->

- **Status:** [Where things stand, including open PRs.]
- **Waiting on the owner:** [Reviews, merges or inputs needed, or "nothing".]
- **Next step:** [What the next session does first.]
- **Then:** [Queued items, if any.]

## Vision

[One or two sentences: what this project is and why it exists.]

## Phasing

[If the project has distinct phases, list them here. Delete this section if not applicable.]

## Working norms

<!-- House defaults from software-factory, learned across projects. Keep, adapt, or delete each one
     for this project, and add project-specific norms (pace/rigor, model choices, etc.). -->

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
- **Wrap up at about 200k context.** Every request re-reads the whole context, so a session's
  cost grows with its requests × its size. After each piece of work the agent runs
  `node .specify/extensions/house-process/scripts/node/context-size.mjs`; when it prints
  `HANDOFF DUE`, the agent finishes the step in hand to a commit or a PR and starts no new one,
  then writes the hand-off (`/speckit-house-process-handoff`) and gives the owner a ready-to-paste
  line for a fresh session. It's a signal to wrap up, not a stop: only compaction stops a step
  half done.
- **Long runs when the owner is away.** When the owner leaves a session to run on its own, the
  agent asks one question round up front, then makes every later choice on the recommended option
  and lists it in the PR as an assumption. The main session orchestrates and gives each chunk to
  a fresh subagent with a brief (`/speckit-house-process-long-run`); choosing this mode is the
  owner's OK to start subagents for that run.
- **Small pieces of work, nothing waited on.** A slice with real code goes to one fresh subagent
  per task group of about 5 to 8 tasks, each brief naming exactly what to read
  (`/speckit-house-process-implement-brief`). Data imports, switches and data-only PRs are the
  *small-change path*: done in the main session, no subagent. Locally, the tests of the files a
  change touches; CI runs the rest. A long run goes in the background and is checked once, not
  polled.
- **Pull requests, not direct commits to `main`.** All changes go on a branch and are raised as
  a PR for the owner to review and merge. Coding agents don't push to `main` or merge their own
  PRs unless explicitly asked, with one standing exception: a record PR (a new file in
  `decisions/`, lessons added to or removed from `upstream-candidates/`) merges itself once every
  check is green, through `/speckit-house-process-self-merge`, which refuses anything else. Anything the owner needs to confirm goes in the PR body as a
  checkbox question. If the PR merges with any left unanswered, the next session asks them
  before building on them. Before telling the owner a PR is ready, and again after it merges,
  the agent checks that every check on it is green (`gh pr checks`), not just the required ones.
  After a merge, that includes `main`'s own run, which it waits for to the end.
  PRs open as drafts and are marked ready only once every check is green.
- **Draw requirements out with questions.** For the constitution, specs, clarifications and
  design decisions, the agent asks focused rounds of questions with recommended options rather
  than expecting the owner to supply everything up front.
- **Every piece of work starts as a brief, matched to what the factory has built.** A one-page
  brief in `briefs/`, and the match step (`/speckit-house-process-match-solutions`) before
  anything is built: the agent proposes a reuse at each level from software-factory's solutions
  catalogue, and a lane (light until the app graduates, or full), and the owner confirms them in
  the first question round. The brief's record (days to the first usable slice, what was reused)
  and anything built new go upstream with the lesson harvest.
- **Run spec-kit commands as real subagents.** `/speckit-*` commands are dispatched via the
  Agent tool to a subagent that follows the actual `.claude/skills/speckit-*/SKILL.md`, not
  simulated inline by the main conversation. Subagents can't converse with the owner, so the
  main conversation runs the question rounds first and passes the gathered answers in.
  Exceptions: interactive house-process commands that need the owner's picks partway through
  (e.g. harvest-lessons) run in the main conversation, following their SKILL.md; so does the
  small-change path below.
- **Model selection, evolved by canaries.** Starting assumption: routine work (spikes,
  implementation, well-scoped specify/tasks/implement runs) stays on the session's default
  model. Architecturally consequential steps (e.g. `/speckit-specify` or `/speckit-plan` on
  foundational pieces) get a per-call Opus override, flagged each time. The agent tests and
  evolves this itself via `speckit.house-process.model-canary`: it reruns a step on another
  model when the owner is unhappy with an output. A canary costs 2–3.5× the step, and the
  agent can't see the owner's remaining plan usage. So trying each new model once per step type
  and sampling about 1 in 4 high-value steps happen only if this project opts in. The owner says
  when usage is running low; the agent doesn't ask for usage screenshots. Results, including
  token cost, are logged in `canaries.md`. The judge is never one of the candidate
  models. Norm changes are proposed only once a pattern holds.
- **Don't miss important updates.** Check the components in use for updates and adopt the ones
  that matter: new releases of core components (Spec Kit, the main framework, key libraries),
  security fixes that affect us, and fixes/features we'd benefit from. New dependencies start on
  their current release. Routine bumps of supporting tools that work fine can be skipped — the
  agent recommends rather than blanket-upgrading. Run software-factory's `scripts/check-versions.ps1`
  at the start of a work session. A deliberate pin of a core component gets a decisions-log
  entry saying why.
- **Research before choosing dependencies.** Verify a library/service is current and maintained
  (releases, deprecation notices, open issues) rather than picking from memory, and record the
  comparison in the decisions log.
- **Capture lessons in the moment; send them upstream later.** Add a file to
  `upstream-candidates/` (see *Upstream candidates* below) **immediately** — don't wait for a
  milestone — whenever the agent:
  works around a tool/environment problem; is corrected or told a preference by the owner; finds
  software-factory wrong or missing something; or hits a procedure that behaved unexpectedly.
  Capturing is cheap and needs no approval. Sending upstream happens via
  `/speckit-house-process-harvest-lessons` (offered after `/speckit-plan` and
  `/speckit-implement`, or run any time), which proposes changes for the owner to approve.
- **Repeated work becomes skills.** Any procedure, check, implementation pattern or review done
  by hand a second time becomes a script behind a thin project skill, or a skill naming the files
  to copy and the checks that prove it's done (in software-factory when it would help any project).
  The loop that improves them is agent-run: each subagent brief
  (`/speckit-house-process-implement-brief`) asks for skill gaps, and the same PR fixes the skill;
  each handoff (`/speckit-house-process-handoff`) adds or counts up tasks done by hand in a
  skill-candidates list (e.g. `process/skill-candidates.yaml`) and builds a candidate before the
  work its `next` names; and the lesson harvest reviews skills used, unused or out of date.

## Decisions log

One file per decision in [`decisions/`](decisions/), read on demand, never loaded by every
session: its `README.md` says how to write one. Nothing is appended to a shared file, so two PRs
never conflict over the log.

## Upstream candidates

One file per lesson in [`upstream-candidates/`](upstream-candidates/), captured the moment it
happens (see the working norm above): its `README.md` says how to write one. Nothing is appended
here, so parallel PRs never conflict over the list. The harvest command reads the folder and
deletes each lesson's file once it is sent upstream or rejected.

## Open questions

- [Anything still undecided or deferred. A resolved item becomes a file in `decisions/`.]
- See `BACKLOG.md` for deferred/future work items.

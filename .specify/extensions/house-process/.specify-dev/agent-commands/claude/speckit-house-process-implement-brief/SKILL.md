---
name: speckit-house-process-implement-brief
description: 'Write the brief for a Spec Kit subagent (implement, or specify, clarify, plan, tasks, analyze, constitution): one task group of 5 to 8 tasks, exactly what to read, the skills it must load, the owner''s answers word for word, privacy limits, what it may push, which tests it runs without waiting on them, and what it reports back (token cost, skill gaps). Small changes skip the subagent. Use before dispatching any /speckit-* command to a subagent.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.implement-brief.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Brief a Spec Kit subagent

A subagent starts cold, can't ask the owner anything, and only does what its brief makes clear.
Most bad subagent output in past projects traced back to the brief: a paraphrased owner answer
that changed its meaning, a skill nobody named, a private file it shouldn't have read. The main
conversation writes the brief, dispatches it, and checks what comes back.

## How big a piece to give it

A subagent's cost grows with its requests × its context size, since every request re-reads the
whole context; in one measured week, across two projects, those re-reads were about half of
every subagent's cost. Subagents that ran a whole slice reached about 365k tokens of context.
Keep each one short and light:

- **One subagent per task group of about 5 to 8 tasks**, not one per slice. Each hands back
  briefly (the report below); the main conversation reads it and starts the next group with a
  fresh brief. A follow-up fix to a group's own output still goes to that subagent by
  `SendMessage`.
- **The small-change path: no subagent.** A data import, a switch (a flag, a date, a featured
  item) or a data-only PR is done in the main conversation, with the touched files' tests run
  locally and CI for the rest. One such change, briefed to a subagent, took 41 minutes and 120
  requests. This isn't the *light lane*, which is for whole small apps.

## Before writing it

1. **Run the question rounds first** (the norm *Draw requirements out with questions*). The
   subagent gets the answers, never the questions.
2. **Build the skills the slice needs.** Read the slice's tasks, then the project's skills
   (`.claude/skills/`) and its list of skill candidates (e.g. `process/skill-candidates.yaml`). A
   candidate whose `next` is this slice gets built now, in its own small PR or the slice's, before
   dispatch. Otherwise the subagent works from precedent files and the gap is noted.
3. **Copy in what it can't read.** A brief that names a source the subagent can't open (a
   design's palette in a private repo) gets an invented substitute: one subagent drew its own
   colours. Copy the values the slice needs into the brief, or into the plan, before dispatch.

## The brief

Write it in this order, as plain instructions:

1. **The command and scope**: which `.claude/skills/speckit-*/SKILL.md` to follow, the feature
   folder, the exact task range (e.g. T012–T018, one task group) and the phase header's *Goes live* and *How to
   view it* text. Say what's out of scope. For `/speckit-specify`, the brief file in `briefs/`
   with its match filled in: the spec builds on that reuse and links back to the brief, and the
   subagent skips the optional match hook, since the main conversation has run it.
2. **What to read, and nothing else.** The cold start is the costliest part of a short subagent:
   ones left to find their own way were at 105k to 244k tokens before their first edit, from the
   whole `tasks.md` (63k characters in one project), four to six tips skills read in full, and
   searches of the decisions log. So the brief lists:
   - its own tasks' lines, copied in, not the whole `tasks.md` (it ticks them there by ID);
   - the files it will change, and any it must read to change them;
   - the plan's or spec's sections it needs, by heading;
   - no decisions-log reading unless a task names an entry, which the brief quotes or names
     by file.
3. **Skills to load**, by name, each with the tasks it covers ("`owner-data-file` for T002–T006"),
   plus the house-process topic skills (`speckit-house-process-tips-*`) only where its tasks touch
   that area, each with the tasks it is for. A feature's graduation or polish slice names
   `speckit-house-process-graduation-review`. Ask it to follow each skill's steps, and its *Done
   when* list where it has one (the tips skills don't).
4. **The owner's answers, quoted word for word**, with their dates, and the decisions-log entries
   the slice builds on. Never paraphrase an answer: "no one else in the family appears" became
   "names no one else" in one brief and reached the spec, where it banned crediting a published
   source.
5. **Privacy limits**: files and folders it must not read (private drafts, raw interview
   answers), words that must not appear, and "made-up fixtures only, from a fixed seed". The
   main conversation searches the output itself afterwards; the brief doesn't replace that.
6. **What it may do**: commit on which branch; push or not; raise the PR or stop for the main
   conversation's review. Default: commit on the slice's branch, run the PR routine's checks,
   and stop before pushing, so the main conversation reviews the diff, writes the PR body with
   *How to view it* and checkbox questions, and raises it. Also: commit after each task, and keep
   each command short. One implement subagent stalled for 10 minutes on a silent command, later
   stopped at the plan's 5-hour limit mid-phase, and, resumed with SendMessage, lost nothing it
   had committed.
7. **Which tests, and no waiting on them.** Locally, the tests of the files it touched; CI runs
   the rest after the push. A full local suite only for what CI can't run, named in the brief.
   Anything longer than a minute or two runs in the background and is checked once when it
   should be done, not polled: each check re-reads the whole context. One subagent spent 27 of
   its 41 minutes waiting on local suites, checking their log 9 times, and CI then ran the same
   tests again.
8. **What to report back**, as its final message:
   - tasks done and ticked in `tasks.md`, and anything skipped or changed, with why;
   - choices it made that the owner should confirm (they become PR checkboxes);
   - **skill gaps**: for each skill used, any step it missed, got wrong, or didn't cover, with the
     fix; and any task it did by hand that a skill should cover;
   - lessons for *Upstream candidates* (workarounds, surprises);
   - the suites it ran and their results.
9. **Model**: the session's default; an override (e.g. Opus) only for an architecturally
   consequential step, said in the brief and to the owner.

## Specify, clarify and plan in a subagent

Spec Kit's `speckit-specify`, `speckit-clarify` and `speckit-plan` assume someone is there to
answer. A subagent can't ask, so the brief says how each one runs without the owner:

- **Specify:** leave at most three `[NEEDS CLARIFICATION]` markers, and report each with two to
  four options and a recommendation. The main conversation turns them into a question round.
- **Clarify:** skip the one-question-at-a-time loop and its five-question cap. The brief carries
  every answer from the house rounds (eleven in one project), quoted word for word. Then:
  - under each `- Q: … → A: …` bullet, put a long owner quote as a nested quote rather than
    squeezing it onto the line;
  - when a marker is resolved, also update any note that still says it is pending (step 9 says
    to change only the marker);
  - letter new requirements after the one they extend (FR-020a, FR-020b) rather than
    renumbering, so cross-references stay stable.
- **Plan, in two parts.** Part one is phase 0: the comparisons for each choice, from sources read
  that day, and a stop. The owner picks in question rounds, since the skill's
  Decision/Rationale/Alternatives format assumes the agent decides. Part two resumes the same
  subagent with the picks to write the design. If a merged PR's unticked boxes or a feature the
  owner added has reopened the spec, start part one with a clarify pass that writes the new
  answers into `spec.md` before any research. **If part one ends the session,** the subagent
  can't be resumed from a new one. If the main session read `research.md` and the code it names
  while putting the questions, write part two there; otherwise brief a fresh subagent with
  `research.md`, the picks word for word and the skills list. Log which it was, beside the token
  cost (alexanderwebber.com).
- **Load the stack's tips skills while writing `research.md`,** not only before building. A plan
  imported both versions of a component behind a launch flag, though the Astro tips said an
  imported component's styles ship even when it isn't rendered; only the tasks caught it, and
  amended the plan (alexanderwebber.com).
- **The constitution check asks where each piece of text first lands.** For every piece of text
  the design has a pipeline or an agent write, the check names where it first lands and who can
  read it there before approval. One plan's check passed a design that put an agent's unapproved
  draft in a public repository's PR; only `/speckit-analyze` caught it.
- **Branch:** `setup-plan` reports the feature from `.specify/feature.json`, not the branch
  that's checked out. Name the branch in the brief and have the subagent check it before
  committing. On a branch not named `NNN-feature` (e.g. `004-interactive-cv-tasks`), the setup
  scripts ignore `SPECIFY_FEATURE` and fail ("Feature directory not found"): give
  `SPECIFY_FEATURE_DIRECTORY` as the feature folder's absolute path in the brief.
- **Commits:** by hand with `speckit-house-process-commit-step`, naming the step's own paths.

## Tasks, analyze, constitution and implement in a subagent

The other steps also have places where they expect someone to answer. Say in the brief how each
is settled:

- **Any "ask the user" step:** decide by the rule the skill or the constitution gives, and list
  the decision in the report with a recommended answer, for the PR's boxes.
- **`/speckit-tasks` then `/speckit-analyze`:** one subagent for both. Pass in the merged PRs'
  ticked boxes and the decisions log, or analyze can't see where the spec lags them. Analyze's
  findings come back in the report; the main conversation sorts out the owner's decisions and
  resumes the same subagent to apply the rest, spec and plan edits included. When the owner
  reverses an earlier pick, the brief says to sweep the removed feature out of spec, plan,
  contracts and tasks, and to add it to `BACKLOG.md`.
- **Its own worktree** (`git worktree add`, then copy `.specify/feature.json` in) whenever
  another session may use the main checkout: one session switched the branch under a running
  subagent, which would have read old files and committed onto the wrong branch.
- **Check the feature folder before implementing.** `check-prerequisites` (`--json`, or `-Json` for the ps scripts) on a slice
  branch reported an older spec's folder from a stale feature pointer. The subagent compares
  `FEATURE_DIR`'s number with the branch's before trusting it.
- **`/speckit-constitution`:** amend the file in place (an amendment isn't rebuilt from the
  template), settle the version by the Governance section's semver rule rather than asking, and
  put the Sync Impact Report and the reasoning for the bump in the report (they go in the PR
  body). Make "applied in X.Y.Z" edits in feature docs that quote the version or link the
  proposed wording.
- **Hooks:** say which mandatory hooks run and which are replaced (e.g. `speckit.git.commit` by
  `speckit-house-process-commit-step`).
- **Ticking tasks:** `node .specify/extensions/house-process/scripts/node/tick-tasks.mjs
  --file <tasks.md> --tasks T011,T012` ticks them, and `--note "<text>"` (with `--no-tick` for a
  task left open) adds a note line under the first task named. It keeps CRLF, the encoding and every
  other byte, where sed and one-off scripts didn't on Windows checkouts.
- **Copy and port tasks** (a building block from the catalogue): the subagent first runs `node
  .specify/extensions/house-process/scripts/node/resolve-lives.mjs --entry <ids> --fetch
  --export <scratch folder>`. It resolves each entry's `lives:` line against the source project's
  `origin/main`, not a sibling checkout that may be behind or dirty, and exports those exact
  files to read from. Exit 2 means a `lives:` path has moved: report it for the harvest and find
  the file at that commit rather than guessing. `IMPORTED` lines are files the copies import
  that `lives:` doesn't list (exported too): copy a helper, and report it for the entry; replace
  the source project's own code in the port. The provenance lines it prints (entry, project,
  commit) go in the PR body; the harvest's `reused-by` lines come from them. `--tasks` prints the
  same as copy-task lines, for `/speckit-tasks`.
- **Proving checks fail** (a new checker or its tests, a gate drill): write the breaks as a JSON
  plan and run `node .specify/extensions/house-process/scripts/node/prove-fails.mjs --plan
  <plan.json>`. It checks every edit first, runs the commands on the clean tree, plants every
  break in one batch (`--mode each` for one at a time), and reports which command stopped each
  break and whether a `mustNotPrint` value was printed. Then it restores every byte from a
  journal; after a killed run, `--restore` does it. A plan's commands
  run in the system's shell, so keep them to `npm run <script>` or `node <file>`. Keep the plan in the scratch folder, not
  the repo: it holds the planted values. Its table goes in the PR body.

## When it returns

1. **Log the token cost** from the Agent result in the slice's decisions file, beside earlier
   slices' costs, so changes to briefs and skills can be compared. Its peak context is
   `node .specify/extensions/house-process/scripts/node/context-size.mjs --file <its log>` (the
   log is under the session's folder in `~/.claude/projects/`, in `subagents/`).
2. **Apply the skill gaps** in the same PR: a lesson about how to do a task updates its skill.
   Add or count up skill candidates for tasks done by hand.
3. Add its lessons to *Upstream candidates*, one file each in `upstream-candidates/`.
4. **Filter what it lists for the owner.** Keep only real owner decisions (not, say, a
   test-coverage choice the owner can't judge), and give each a recommended answer before it goes
   in the PR as a box. Unfiltered choices without recommendations sent the owner back to ask.
5. **The next task group** gets a fresh subagent and brief, until the slice is done; the main
   conversation's own context stays small, since each report is short.
6. Read every new or changed file before pushing (privacy), then run the PR routine. If the
   subagent couldn't reach a private file a check needs (e.g. a private-terms list outside the
   repo, so its search was skipped), rerun that check here with the real file. **Watch every
   check of the PR to the end** before calling it ready or ending the session, and rerun locally,
   with the file hidden as CI has it, any drill that reads a file outside the repo. A PR handed
   over as "ready once CI finishes" was merged, then 3 drills failed: they passed only on a laptop
   holding a private file CI hadn't (alexanderwebber.com).

While it runs, and for follow-ups:

- **A notice that the subagent is waiting on its own background work isn't its report.** Check
  the branch (or the process list) for progress rather than calling it finished.
- **When a background script shares the checkout with it,** check the script's clean-up first
  (e.g. a post-merge tidy-up must skip the checked-out branch).
- **To apply follow-up fixes to its output** (e.g. analyze's findings on `tasks.md`), resume the
  same subagent with `SendMessage`, which already holds the docs, rather than starting a fresh one.
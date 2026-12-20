---
name: speckit-house-process-long-run
description: 'Run a session the owner leaves alone for hours: one question round up front, then no stops; the main session stays small as an orchestrator and gives each chunk of work to a fresh subagent with a brief; every choice made on the way goes in the PR as an assumption. Use when the owner says they''re leaving a session to run (a long run, ''I''ll be away'', ''do it all without stopping''), or starts one in this mode.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.long-run.md
  version: 0.31.0
user-invocable: true
disable-model-invocation: false
---

# Long run

When the owner leaves a session to run on its own, a stop costs more than it saves: a question
nobody is there to answer holds the work until they're back. A long run asks once, then decides.
It also has to stay cheap over hours of work. Every request re-reads the whole context, so one
session doing everything itself would grow huge. Instead the main session only orchestrates, and
the work happens in fresh subagent contexts.

## When

- The owner says so when starting the session ("long run", "I'm away until this evening", "do it
  all, don't stop"). **Choosing it is their standing OK to start subagents for this run.**
- Not for work the owner has to be present for: their login, a browser they watch, a check on
  their phone. Leave those parts out and list them in the hand-off.

## 1. One question round, up front

1. **Plan the whole run first.** From the hand-off, the brief and the tasks, cut the work into
   chunks: a task group of about 5 to 8 tasks, or one coherent change; with a module map, one
   module (*Parallel build* below). Say the chunks in one short list.
2. **Ask once** (`/speckit-house-process-question-round`): only the questions that would change
   the direction, plus what always stays with the owner: anything that spends money, contacts
   anyone, speaks in their voice, touches privacy or goes live. Everything else is taken on the
   recommended option; say so in one line.
3. **Then no more questions.** An owner-only decision that comes up later doesn't stop the run:
   the work that depends on it waits as a PR box with the recommended answer, or as an issue, and
   the run carries on with the rest.

## 2. The main session orchestrates

- **It keeps its own context small.** It writes each chunk's brief, reads the short hand-back,
  checks it, commits or raises the PR, and starts the next chunk. It doesn't read the code a chunk
  changed beyond what checking the hand-back needs.
- **Each chunk goes to a fresh subagent with a brief.** Spec Kit tasks by
  `/speckit-house-process-implement-brief`; other work by a brief with the same parts (what to
  read, the decisions word for word, privacy limits, what it may push, what it reports back). The
  small-change path still holds: a data-only change is done in the main session, with no subagent.
- **A follow-up fix to a chunk** goes to the same subagent by `SendMessage`, not to a new one.
- **Nothing is waited on.** CI and long suites run in the background and are checked once.

## 3. Parallel build

When the work has a module map (`/speckit-house-process-module-map`), the chunks are its modules,
and the modules of one wave are built at the same time.

1. **The seams first.** One subagent builds the map's seams on the phase's branch
   (`<feature>-<phase>`): the contracts and their fakes, the empty module folders, each shared
   list turned into a glob, and one file per entry for anything the branches would all log. Its
   checks go green, and its draft PR opens: **this is the one PR the owner reviews for the phase**,
   with the preview deployed from it.
2. **One agent per module, side by side.** For each module in the wave, a subagent in its own
   worktree (the Agent tool's `isolation: "worktree"`) on a branch `<feature>-<phase>-<module>`
   made from the seams branch, all started in the background at once. Its brief (from
   `implement-brief`) adds: the paths it owns, and that it changes nothing outside them; the
   contract it implements and the fakes it builds against; that a change a contract needs comes
   back as a request in its report, never as an edit; and that its decisions go in as files in
   `decisions/`, not in a shared log. At most four at once on a laptop. Once cloud runs can build
   (`CLOUD.md`'s order, items 2 to 4), each module can be a cloud session instead.
3. **An integration agent.** When a wave is in, one subagent merges each module branch into the
   seams branch in turn, wires the real modules where the fakes stood, applies any contract change
   the modules asked for (and sends it to the modules it affects, by `SendMessage`), and runs the
   whole suite. A module that breaks its contract goes back to its own agent, not to the
   integrator. Then the next wave starts from the updated seams branch.
4. **Afterwards:** the module branches and worktrees are deleted once `git cherry` shows nothing
   of theirs left off the phase's branch. The PR lists each module's agent, its token cost and its
   assumptions. Only the orchestrator writes the hand-off.

## 4. Decisions on the way

Each choice the orchestrator or a subagent makes that the owner might have made differently goes
on a running list: the choice, the option taken, and why. The list goes in the PR body under
*Assumptions*. A choice the owner may want to reverse before merging also becomes a box, with the
recommended answer in its text.

## 5. Context

After each chunk the orchestrator runs
`node .specify/extensions/house-process/scripts/node/context-size.mjs`. At `HANDOFF DUE` it
finishes the chunk in hand to a commit or a PR, starts no new one, writes the hand-off with the
chunks left (`/speckit-house-process-handoff`), and ends the run: nobody is there to start a fresh
session, and the next one picks up from the hand-off. Only compaction stops a chunk half done.

## 6. When it ends

- **Every chunk is on a pushed branch**, and the work is raised as PRs: draft until every check is
  green, each with its *Assumptions* and boxes.
- **The hand-off** says what's done, what's left and why, and what waits on the owner; the
  decisions file gets each subagent's token cost.
- **The last message**, for when the owner is back: the PR links, the two or three assumptions
  most worth a look, and what's left.
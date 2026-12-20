---
name: speckit-house-process-module-map
description: 'Draw the module map between the plan and the tasks: the modules, the paths each owns, the typed contracts with a fake for each, what can be built side by side, and what is built for reuse; put the cut, the parallel waves and the reuse to the owner in one question round; then write modules.md and hand it to /speckit-tasks, so the tasks come grouped by module with the seams first. Use after a plan (or a light-lane brief''s draft review) and before the tasks, whenever the work spans more than one module.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.module-map.md
  version: 0.32.0
user-invocable: true
disable-model-invocation: false
---

# Module map

A project can be modular in code, with its boundaries enforced, and still be built in series: one
session per phase, one branch at a time, shared log files in every branch, a few lists every
change edits, and one preview fed from `main`. The module map makes the build parallel and the
reuse deliberate. It is decided once per spec or brief, and the owner steers it: how an app is cut
into modules, what is built side by side and what is built for reuse are rare decisions that
shape everything downstream, so they come to the owner even when routine choices are assumptions.

## When

- **After the plan, before the tasks** (full lane), or after a light-lane brief's draft has been
  reviewed and before its next slices. The house hook offers it before `/speckit-tasks`, but it
  runs **in the main conversation**: `/speckit-*` commands run as subagents, which can't ask the
  owner. The hook is a backstop for when the main conversation forgot.
- **Skip it** when the work is one module (a fix, a page, a single story in one folder). Say so in
  one line and list it in the PR as an assumption.

## 1. Read

- The plan: its structure, data model and contracts (or the brief's slices and the draft's code).
- The constitution's boundaries, and the project's boundary check (which folders may import which).
- The match step's result in the brief: a building block or pattern that already exists is a module
  you don't build.
- What's already shared: `packages/*` in this project, and catalogue entries marked as packages.

## 2. Draft the map

Write `modules.md` beside the plan (`specs/<feature>/modules.md`), or `briefs/<brief>-modules.md`
in the light lane.

```markdown
| Module | Stories | Owns (paths) | Contract (in / out) | Fake | Depends on | Wave | Reuse |
| --- | --- | --- | --- | --- | --- | --- | --- |
| schedule | US1 | src/modules/schedule/** | ScheduleStore (src/contracts/schedule.ts) | tests/fakes/schedule.ts | seams | 1 | stays here |
| ai-port | US1, US3 | packages/ai-port/** | ModelPort | packages/ai-port/fake.ts | seams | 1 | packages/ai-port |
```

- **Owns:** globs no other module owns. A file two modules need (a route table, the nav, a
  registry, a schema index) is a **seam**, not anyone's: the seams PR changes it so each module
  adds a file instead (a folder per entry, found by glob: `import.meta.glob`, a directory read at
  build time). Nothing in a module's tasks edits a seam.
- **Contract:** a typed interface in a contracts folder, with **a fake** that the module's own tests
  and its callers' tests run against. A module is done when its tests pass against the fakes of
  what it depends on, and its contract tests pass against itself.
- **Wave:** modules in the same wave are built side by side. A module waits for a later wave only
  when it needs another's real behaviour, not just its contract, which is rare once fakes exist.
- **Reuse:** *stays here*; *a package* (`packages/<name>` in this project, moved to a shared
  packages repository when a second app needs it: the catalogue's *in its project until a second
  project reuses it* rule); or *an existing entry* (reused, not rebuilt).
- **The seams** get their own short list: the contracts and fakes, the empty module folders, each
  seam turned into a glob, and any log the branches would all edit turned into one file per entry
  (`decisions/`, `upstream-candidates/`). The seams are the first thing built, and they're what
  makes the waves safe to run at once.

Check it before asking: no path owned twice; every contract has a fake; each wave depends only on
earlier waves and the seams; and no wave has more modules than can run at once (four on a laptop,
as a starting figure; a cloud session each, once cloud runs can build).

## 3. One question round

Three questions (`/speckit-house-process-question-round`), each with the map's text in its
preview:

1. **The cut:** the recommended map, and one real alternative where there is one (fewer, larger
   modules; or a different seam). Say what each would mean for the waves and the review.
2. **Side by side:** the waves as drafted, and the alternative of building in series where a
   module carries risk (a new provider, a migration) that the others would build on.
3. **Built for reuse:** which modules become packages, and which stay in the project for now.

Everything inside a module (its files, its internal design, its test layout) is an assumption,
listed in the PR, not asked.

## 4. Record and hand on

- The answers go in the decisions log as one entry (or one file in `decisions/`), with whether the
  recommendation was taken.
- `modules.md` is committed with the plan's or the brief's PR.
- `/speckit-tasks` gets the map in its brief: **the seams phase first**, then one phase per wave
  with each task tagged by its module (`[schedule]`), and no task that writes outside its module's
  paths except in the seams phase.
- The build follows the long-run command's *Parallel build*.
---
name: speckit-house-process-harvest-lessons
description: 'Review recent work for lessons that should be sent upstream to software-factory (or global norms) instead of staying trapped in this project, and for what it built and reused: new solutions, reuse and each brief''s record for the catalogue, and constitution amendments'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.harvest-lessons.md
  version: 0.31.0
user-invocable: true
disable-model-invocation: false
---

# Harvest Lessons Upstream

Lessons learned in one project don't spread to the next unless someone moves them, and nor do the
things it built. This command looks back over the work just completed and proposes which lessons
should be sent upstream, what the solutions catalogue should gain, and whether the constitution
still says what the project now does.

## Behavior

1. **Gather candidates.** Start from the files in `upstream-candidates/` (and any entries still in
   the *Upstream candidates* section of an older `PROJECT_MEMORY.md`), oldest first — the primary
   source, captured in the moment, so it survives long sessions and context
   compaction. Then add anything else from what happened since the last harvest (or since the
   project started): the current conversation, recent decisions and working norms, and the
   spec/plan/implementation just produced. Look for things that would help a *future,
   unrelated* project:
   - process or workflow friction, and what resolved it;
   - tooling/environment gotchas (installs, OS quirks, Spec Kit behaviour, CLI flags);
   - working norms the owner stated or corrected;
   - gaps in the house templates, hooks or bootstrap script;
   - dependency/research lessons that generalise (e.g. "verify maintenance status").

   Also review `canaries.md` (if present). If a pattern holds across several canaries (not a
   single result), add a candidate to update the model-selection norm.

   **Then look at the process itself**, not only at lessons:
   - **Repeated procedures.** List the checks and routines the agent ran by hand in more than one
     session since the last harvest: session-start checks (fetch, alerts, red runs, version
     checks), post-merge checks (PR boxes, checks, `main`'s run to the end, deploy, live pages),
     the PR routine (privacy search, build-output comparison), dated follow-ups. Propose turning
     each into a script with a thin project skill that runs it and says how to act on the result,
     or extending one that exists. A script that would help any project is an SDD-general
     candidate for the playbook's `.specify/extensions/house-process/scripts/`.
   - **Skills.** Go through the skills used since the last harvest (the project's `.claude/skills/`
     and house-process's): were the skill gaps that subagents and handoffs reported applied? Is a
     skill unused for several phases (propose merging or removing it), out of date with the code
     it names (fix it), or general enough to help any project (propose moving it to house-process)?
     Then the project's skill-candidates list (e.g. `process/skill-candidates.yaml`): recount
     `times` from the phases since, propose building any task done twice or more by hand (with
     `next` set to the work that will need it), and add tasks this harvest's evidence shows were
     repeated.
     Compare each skill's description with the one in `extension.yml`: they drift apart unnoticed.
   - **What every session loads.** Measure the files `CLAUDE.md` auto-loads (`PROJECT_MEMORY.md`,
     the constitution). Every session and every subagent pays for them on each request. If they're
     past about 40 KB, propose moving what's read rarely to a file read on demand, and trimming
     *Next session* to status and follow-ups. A decisions log still kept in one file (a section
     here, or a `DECISIONS.md` that every PR appends to) is proposed for `decisions/`, one file per
     entry, with the old file frozen as an archive (`speckit-house-process-scaffold-memory`).
   - **What the work cost.** From the decisions files' token costs since the last harvest, and
     `context-size.mjs --file` on any subagent log still on the machine: subagents past about 250k
     context, cold starts past about 100k before the first edit, and long waits on local suites.
     Each is a candidate for the implement brief's reading list, a smaller task group, the
     small-change path, or moving a suite to CI.

   **Then look at what was built**, against software-factory's solutions catalogue (read
   `solutions/README.md` from its `origin/main`):
   - **New solutions.** Something this work built that another project could reuse, and that
     isn't catalogued: a building block, a pattern, a direction, or a new kind of app. Propose an
     entry in the catalogue's format, with the project that proved it and the versions it used.
     The brief's *Built new* line is the first place to look.
   - **Reuse.** Each entry the work reused (the brief's *The match*) gains this project in its
     `reused-by`, with the level and the source commit the PR body recorded (`resolve-lives.ps1`
     prints it), and any `lives:` path the work found moved is corrected. When that is a building
     block's second project, propose
     extracting its code into the factory as its own piece of work (the catalogue's *Extracting*),
     not inside the harvest PR. An entry the project dropped or replaced, with no other project
     still using it, is proposed for deletion.
   - **Records.** For each brief in `briefs/` whose first slice went live since the last harvest,
     fill in its *Record* and propose a record file for `solutions/records/` (its `README.md`
     gives the format). For each brief whose last slice has since gone live, propose updating its
     record's `done`.
   - **The constitution.** Read the decisions since the last harvest against the constitution. A
     decision that amounts to a principle the constitution lacks, or that works against one it
     has, is a proposed amendment. For a light-lane project, check the brief's graduation signs
     (someone else uses it, money flows through it, another project depends on it): one that has
     happened means proposing graduation to the full lane, which starts with a full constitution
     round (PLAYBOOK, *The light lane*).
   - **The question rounds.** Count the decisions log's answers since the rounds were last tuned,
     by kind: a kind answered with the recommended option more than about 90% of the time, over at
     least ten questions, is proposed as an assumption from now on, and a kind the owner reversed
     goes back to asking (`speckit.house-process.question-round`, step 7). The kinds that always
     stay questions are never proposed.

   A private project's entries and records are generic: no project, data, people or paths, only
   the kind of work and the catalogue's ids.

2. **Classify each candidate** into exactly one destination:
   - **Global working preference** (applies to any project, SDD or not) → the owner's
     `~/.claude/CLAUDE.md`.
   - **SDD-general** → the software-factory repo. Prefer encoding it where it applies
     automatically — a template (`PROJECT_MEMORY.md` working norms, `CLAUDE.md`, constitution
     preset), a hook/command, or `.specify/extensions/house-process/scripts/new-project.ps1` — and fall back to `PLAYBOOK.md`
     (Lessons, Windows gotchas, or the relevant procedure) only when it can't be automated. A
     technical tip for one area (a framework, CI, a host, a shell) goes in the matching topic
     skill, `commands/speckit.house-process.tips-<topic>.md`, or a new topic; a procedure any
     project repeats becomes a house-process command.
   - **Solution or record** → software-factory's `solutions/`: a new entry, a `reused-by` line,
     a deletion, or a file in `solutions/records/`.
   - **Constitution amendment or graduation** → this project, through `/speckit-constitution`.
   - **Project-specific** → stays in this project's `PROJECT_MEMORY.md`; not sent upstream.
   Skip anything already captured upstream (read the playbook's templates and `PLAYBOOK.md`
   first).

3. **Present the list** to the owner: one line per candidate with its proposed destination and
   the concrete change (file + gist of the wording). If there are none (and the Upstream
   candidates list is empty), say so in one line and stop. Do not change anything until the owner picks which ones to apply.
   Where no one is present (a background agent), present the list as an issue the owner answers
   instead (`speckit-house-process-tips-background-agents`).

4. **Apply the accepted ones:**
   - software-factory: locate it as a sibling folder (`../software-factory`) or clone
     https://github.com/alexwebber/software-factory. Create a branch, make the changes (bump
     versions per its README if .specify/extensions/house-process/templates/extension/preset change), and raise a **pull
     request** — never commit to `main`. Solutions and records go in the same PR. When it adds a
     record, its body shows every record in `solutions/records/` as a table, oldest first
     (briefed, kind, lane, days to first reviewed draft and to first live, laptop sessions, usage,
     reuse at each level), so the owner sees the trend.
   - Constitution amendments and graduation: run `/speckit-constitution` with the wording the
     owner picked, in this project's own PR.
   - Global `~/.claude/CLAUDE.md`: show the exact lines and add them only with the owner's
     agreement.
   - Add a file to this project's `decisions/` noting what was sent upstream (with the PR link),
     so the next harvest knows where to start.
   - Delete the file of each processed lesson in `upstream-candidates/` (or its entry in an older
     *Upstream candidates* section): ones sent upstream, and ones the owner rejected or
     classified as project-specific (give those a file in `decisions/` if worth keeping). Leave
     deferred ones in place.

5. Report what was applied and link any PRs.
---
name: speckit-house-process-match-solutions
description: 'Run the match step at a new brief: search software-factory''s solutions catalogue, propose a reuse at each level (app, building block, pattern, direction) and a lane (light or full), put both to the owner in the first question round, and write the one-page brief in briefs/. Use before anything is built: before bootstrapping a new app, before /speckit-specify, or at the start of a light-lane brief.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.match-solutions.md
  version: 0.31.0
user-invocable: true
disable-model-invocation: false
---

# Match a brief to the solutions catalogue

The factory keeps what its projects have built (software-factory's `solutions/`) so a new problem
reuses it instead of being solved again. This step is where that happens: at each new brief, before
anything is built, the agent searches the catalogue, proposes a reuse at each level, and the owner
confirms it in the first question round. The owner sees the reuse before it is built, and the
brief's record later shows how much it saved.

It runs for every piece of work, in either lane: a new app (before `new-project.ps1`, since an app
match may mean copying a project instead), a feature of an existing project (offered before
`/speckit-specify`), and each light-lane brief.

**It runs in the main conversation**, because it ends in a question round and a subagent can't
ask the owner. Run it before dispatching `/speckit-specify` to a subagent, and name the brief in
that subagent's brief (`speckit.house-process.implement-brief`). The `before_specify` hook is a
backstop for a specify run in the main conversation. A subagent that sees it skips it if the brief
has its match, and otherwise stops and says the match step hasn't run.

## Steps

1. **Skip if it has run.** If `briefs/` already holds a brief for this work with its match filled
   in, use it and stop: the owner has confirmed it.
2. **Read the catalogue from software-factory's `main`.** Find it as a sibling folder
   (`../software-factory`), or clone https://github.com/alexwebber/software-factory. Fetch, then
   read from `origin/main` (`git show origin/main:solutions/README.md`), so a stale checkout or an
   open branch doesn't hide an entry. The README's index lists every entry with its `solves` line.
3. **Write the brief down** in a few lines before matching: what the owner asked for (their words
   where they matter), who uses it, what they can do once it's built, and what done looks like.
   Ask the owner first if the brief can't say who uses it or what done looks like. Matching an
   unclear brief proposes the wrong reuse. When the brief comes from notes rather than a fresh
   conversation, open with one open question before matching: "what is it, in your words, and how
   do people use it?" A brief written from weeks-old notes missed the owner's central idea, which
   arrived in a free-text box and changed the match (a new pattern and most of *Built new*).
4. **Search at every level.** Compare the brief with each entry's `solves`, then read each
   candidate in full: *Fits when*, *Doesn't fit when* and *Reuse it*, and its `related` entries.
   - **App**: does the whole brief match one? A new section of an existing project is the closest
     app match of all.
   - **Building blocks** for the parts an app match doesn't cover, or all of them if none does.
   - **Patterns** where only the shape matches.
   - **Directions** the brief fits. Check each against the project's constitution: one it lacks is
     a proposed amendment, for the owner to decide (there is no constitution yet for a new app,
     so it goes into the first one).
   - **Built new**: what nothing covers. Say so plainly. It is the part to estimate, and what the
     harvest may add to the catalogue afterwards.

   Check each candidate's *Doesn't fit when* against the brief, and drop the ones it rules out.
   `proven-with` is a record, not a recommendation: re-check each version against its current
   release when the reuse is planned (*Research before choosing dependencies*). For each building
   block kept, check that its code is still where `lives:` says: `pwsh
   .specify/extensions/house-process/scripts/powershell/resolve-lives.ps1 -Entry <ids> -Fetch`
   lists the files at the source's `origin/main` and exits 2 on a path that has moved. A moved
   path goes on the harvest's list.

   A building block that brings a framework or host with it (an Astro page shell, say) is a
   match on reuse, not on fit. Mark it as a choice the plan reopens: the plan weighs fit to the
   product's core interaction first and gives the reuse as days saved (`tips-research`).
5. **Propose a lane.**
   - **Light** for a new small app, until it graduates: a one-page brief, one usable slice at a
     time, the same PR gates, and the house constitution with a short scope (PLAYBOOK, *The light
     lane*).
   - **Full** for a feature of a project already in the full lane, or when a graduation sign is
     there from the start (someone else will use it, money will flow through it, or another
     project will depend on it).
6. **Put it to the owner** as the first question round (`speckit.house-process.question-round`):
   one question for the app match and the lane, then one per building block, pattern or direction
   where there is a real choice, the recommended option first, each saying what is reused and what
   changes. Name the entries, and link them when the repository is reachable. When nothing
   matched at all, say so in one line: the brief still records "none", so the record shows a cold
   start.
7. **Write the brief** to `briefs/<YYYY-MM-DD>-<short-name>.md` from the house template
   (`.specify/extensions/house-process/templates/BRIEF.md`, or software-factory's
   `extensions/house-process/templates/BRIEF.md` when there is no project yet: it moves into the
   new project at bootstrap). Fill in the lane, the date, the ask, the match as confirmed, the
   slices, and the graduation signs for the light lane. Log the round in the decisions log.
8. **Go on in the chosen lane.**
   - **Full**: hand the brief to `/speckit-specify` as its input. The spec links back to the brief,
     and an amendment the owner accepted goes through `/speckit-constitution` first.
   - **Light**: build slice 1 (PLAYBOOK, *The light lane*).

## Privacy

A private project's brief stays in that project. Nothing from it goes to software-factory at this
step. The harvest later adds only generic entries and a record line with no project details
(software-factory's `solutions/README.md`).
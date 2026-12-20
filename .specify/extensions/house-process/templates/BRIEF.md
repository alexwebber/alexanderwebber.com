# Brief: [NAME]

<!-- One page. Every piece of work starts here, in either lane: the light lane builds from it
     slice by slice, the full lane hands it to /speckit-specify. Written by the agent from the
     owner's words, with the match step's result, before anything is built
     (speckit.house-process.match-solutions). Keep it to one page: detail belongs in the slices'
     PRs, or in the spec once the work is in the full lane. -->

- **Lane:** [light | full]
- **Briefed:** [YYYY-MM-DD, the day the match step ran]

## The ask

[What the owner wants, in their words where they matter. Who uses it, and what they can do once
it's built.]

**Done looks like:** [what the owner can do, see or stop doing when this is finished.]

**Not in this brief:** [what was asked about and left out, or "nothing".]

## The match

<!-- From speckit.house-process.match-solutions, as the owner confirmed it in the first question
     round. One line per level, naming catalogue entries by id; "none" where nothing matched. -->

- **App:** [entry id and what is kept and removed, or none]
- **Building blocks:** [entry ids, or none]
- **Patterns:** [entry ids, or none]
- **Directions:** [entry ids, and whether each is in the constitution already, or none]
- **Built new:** [what nothing in the catalogue covers. The harvest adds what proves reusable.]

## Slices

<!-- Each slice is something the owner can use for real, one PR (or one spec phase in the full
     lane). The first is the smallest thing worth using, built first as a draft on a branch for
     the owner to review (PLAYBOOK, *Draft first*). Work that spans modules gets a module map
     before its tasks (speckit.house-process.module-map). -->

1. [The smallest slice the owner can use]
2. [...]

## Graduation

<!-- Light lane only. The project moves to the full lane (a full constitution round, then
     /speckit-specify for its next feature) when any of these happen. Delete for the full lane. -->

Graduates when someone other than the owner uses it, money flows through it, or another project
depends on it.

## Record

<!-- Filled as the work ships and read by the lesson harvest, which adds a line to
     software-factory's solutions/records/. Days are calendar days from *Briefed*. -->

- **First reviewed draft:** [YYYY-MM-DD, what the owner reviewed for real (a preview, a screen,
  real output) on a branch: N days]
- **First live:** [YYYY-MM-DD, slice N, what the owner could use: N days]
- **Done:** [YYYY-MM-DD, the last slice live: N days, or "open"]
- **Reused as matched:** [yes, or what changed from the match and why]
- **Laptop sessions:** [N, from `node .specify/extensions/house-process/scripts/node/usage.mjs
  --since <briefed>` on the laptop, up to first live; the end state needs one only for an
  architecture round or a login]
- **Usage:** [output and input tokens from the same line, plus each cloud run's own total (the
  `context-size.mjs --total` line in its PR); read against the plan's limits]

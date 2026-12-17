# Decisions

One file per decision, named `<YYYY-MM-DD>-<topic>.md` (e.g. `2026-12-17-ci-shards.md`), so a
listing reads in date order. The file starts `# <YYYY-MM-DD>: <title>`, then the decision, who
made it (the owner, in a question round or a PR, or the agent within its remit), why, and, where
it applies, the token cost of the subagent steps behind it.

A session adds files and never edits an earlier one: a decision that changes an earlier one gets
its own file and names the one it replaces. With nothing appended to a shared file, parallel PRs
don't conflict here, and no session pays to load the whole history.

To find past decisions, list this folder or search it (`git grep -n "<term>" -- decisions/`)
before asking the owner something they may already have answered.

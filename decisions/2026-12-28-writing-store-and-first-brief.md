# 2026-12-28: Writing's private store, its sources and the first brief's week

- **The store** (spec 005, T061). The owner agreed on 4 December 2026 to the agent creating
  `alexwebber/writing-sources`, private; it was created on 5 December and its first slice merged on 28 December.
- **Fetching** (research R9), changed on 22 December while each source's terms were checked:
  - GitHub releases are read through GitHub's REST API, not the releases feed, whose address github.com's
    robots.txt bars for every agent.
  - A response may be up to 4 MB, not 2 MB, so that one source with a 3.2 MB feed can be read (the owner).
  - Anthropic's own sites are read (the owner): their robots.txt allows every agent, and he takes that as the
    permission their terms ask for.
- **The locked-down command** (research R10) runs with `--safe-mode`. Its rehearsal on 28 December showed that an
  empty home folder still let a `CLAUDE.md` in from a parent folder. The check on each run now fails one with
  memory on.
- **The first brief covers 19 to 25 December**, dated Friday 25 December, in place of the tasks' 11 December: the
  store was finished on 28 December, and the last full week is the one a reader would want (the agent). The tasks
  keep their planned dates; SC-001's date is recorded when the brief is live.

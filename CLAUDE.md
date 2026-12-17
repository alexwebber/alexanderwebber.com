# alexanderwebber.com

Spec-driven project built with [Spec Kit](https://github.com/github/spec-kit) and the
[software-factory](https://github.com/alexwebber/software-factory) house standards. Read the project
memory (what's next, working norms) and the constitution before doing any work:

@PROJECT_MEMORY.md
@.specify/memory/constitution.md

Start each session with `/session-start`. Before reading the handoff in `PROJECT_MEMORY.md`,
`git fetch` and fast-forward: a stale checkout auto-loads a stale handoff. Record each decision as
it's made, as its own file in `decisions/` (its `README.md` says how). When a past choice matters,
search there and in the frozen archive `DECISIONS.md` (everything to 17 Dec 2026), on demand,
never all at once. Deferred/future work lives in `BACKLOG.md`.

Before CI, framework, hosting or other technical work, load the matching house-process topic
skill (`speckit-house-process-tips-<topic>`: shell, secrets, git, github-actions,
privacy-pipelines, providers, research, windows-cloud, astro, testing, maps, share-images, docs,
cloudflare, ui-accessibility, owner-content, data-analysis, background-agents). Briefs for
subagents name the ones their tasks need.

# [PROJECT_NAME]

Spec-driven project built with [Spec Kit](https://github.com/github/spec-kit) and the
[software-factory](https://github.com/alexwebber/software-factory) house standards. Read the project
memory (working norms, decisions so far) and the constitution before doing any work:

@PROJECT_MEMORY.md
@.specify/memory/constitution.md

Before reading the handoff in `PROJECT_MEMORY.md`, `git fetch` and fast-forward: a stale checkout
auto-loads a stale handoff. Each piece of work starts from a one-page brief in `briefs/`, matched
to software-factory's solutions catalogue first. Deferred/future work lives in `BACKLOG.md`.
Record each decision as it's made, as its own file in `decisions/` (its `README.md` says how);
read them on demand, not all at once.

Before CI, framework, hosting or other technical work, load the matching house-process topic
skill (`speckit-house-process-tips-<topic>`: shell, secrets, git, github-actions,
privacy-pipelines, providers, research, windows-cloud, astro, sveltekit, testing, maps,
share-images, docs, cloudflare, ui-accessibility, owner-content, data-analysis,
background-agents). Briefs for subagents name the ones their tasks need.

---
name: gate-check
description: Add or change a check in the build gate (.github/actions/gate/action.yml) — a scripts/<name>.ts scan with its npm script, gate step, planted-case tests and a for-real drill — or extend an existing scan (validate-data, scan-images, check-boundaries, scan-privacy, check-links). Use whenever a rule must stop every deploy and every bot refresh.
---

# A gate check

The gate runs on every push and every unattended refresh commit, before anything deploys
(constitution: *Build gate from day one*). A check there must be fast, deterministic, and say exactly
what's wrong without leaking what it found. Copy `scripts/check-boundaries.ts` (a small scan over
`src/`) or `scripts/scan-privacy.ts` (rules over `data/` and `dist/`) and its test.

## Steps

1. **Script** `scripts/<name>.ts`: a pure exported function (`checkX(root)` or `checkX(distDir)`)
   returning issues, for tests and drills; a main guarded by `isMain(import.meta.url)` that prints
   `error: <file>: <message>` per issue and a `<name>: N issue(s)` summary, and exits 1 on any. Use
   `walk` from `scripts/lib/walk.ts`. Node runs it by type stripping, so erasable syntax only (no
   enums, namespaces or parameter properties). Header comment: what it enforces, which spec item,
   and its usage line.
2. **npm script** `"<name>": "node scripts/<name>.ts"` in `package.json`.
3. **Gate step** in `.github/actions/gate/action.yml`: data checks before the build, `dist/` checks
   after it; `shell: bash`, `run: npm run <name>`. Update the action's `description` and the
   feature's gate contract. Add the name to the gate list in `scripts/process/pr-ready.ts` (in the
   gate's order) if it isn't there.
4. **Messages** name the file, line or field, and the rule. They never quote free text: a finding in
   prose (stories, journey chapters) prints `[<n> chars redacted]`, as `scan-privacy` does there.

## Done when

- `tests/unit/<name>.test.ts` over planted trees (`tempRepo()`, `repo.write`): a clean tree passes;
  each failure planted **alone** fails with its message (a scanner that reports one match per rule per
  file hides a second plant); then two together; and the output never contains a planted private
  word.
- **The drill, for real** (load the `gate-drill` skill): in a scratch copy, plant the fault, run
  `runGate` on the copy and see the new step stop it with the message; then remove it and see it
  pass. Add the step to `runGate` and `GATE_STEPS` in `tests/helpers/scratch-site.ts`, in the gate's
  order. A `dist/` check takes `--dist=<dir>`, so also run the real command line on the copy's
  `dist/` and see exit 1, then 0 (`check-links` is the precedent). A rule in a function isn't a rule
  in the gate until this passes. Put the drill's output in the PR.
- The check runs clean on today's site (`npm run <name>` after a deploy build), and
  `node scripts/process/pr-ready.ts` and the PR's checks (the gate among them) are green.
- After the merge: `/after-merge` follows `main`'s Gate to the end, then dispatch one refresh
  (`gh workflow run refresh.yml --ref main`) and confirm the bot's gate passes too.

## Pitfalls

- A `dist/` check needs a **deploy** build (no `SHELL_PREVIEW`); a preview build has test-only pages.
- Ignore what isn't the site's own: external links, `mailto:`, `/_astro/` assets, `/running/api/`.
- `.github/workflows/tests.yml` runs Vitest only for the paths in its filter; `scripts/` is covered.
- The CV (spec 004) adds no gate step: its checks live in `validateCv` (`src/sections/cv/validate.ts`,
  run by `validate-data` and the build's first hook), its phone rule in `scan-privacy` (over
  `data/cv/` and `dist/cv/`, redacted), and its fragment checks in `check-links` (`/cv/`, naming the
  `data-cv-item`).
- Writing (spec 005) adds no gate step either: `validateWriting` (`src/sections/writing/validate.ts`,
  over `WRITING_SCHEMAS`, `WritingStore` and `checkBrief`) runs in `validate-data` and the build's
  first hook; `scan-privacy` covers `data/writing/` and `dist/writing/` (phone rule, redacted);
  `check-links` refuses an outside link on a `/writing/` page that isn't a cited source or a followed
  source's homepage, naming the `data-writing-item`. Drills: `tests/e2e/writing-none.spec.ts`,
  `tests/e2e/writing-launch.spec.ts`.
- **A section that adds no gate step** (the CV, Writing) gives `check-links` its rule's data through its
  store, with a `dataRoot` option for drills; and each section's text needs its own redaction pattern in
  `scan-privacy`, or a finding prints the text.
- **Plant a drill's fault in the parsed YAML, not its text**: the YAML writer may quote a field, and a
  text replace then misses (spec 005 slice 1a).

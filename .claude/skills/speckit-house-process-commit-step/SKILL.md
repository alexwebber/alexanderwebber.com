---
name: speckit-house-process-commit-step
description: 'Commit a Spec Kit step''s output (specify, clarify, plan, tasks, an implement slice) by hand: only the paths named, with the Co-Authored-By trailer. Use instead of the git extension''s auto-commit, which is off by default, can''t carry the trailer, and stages everything when on.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.commit-step.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Commit a Spec Kit step

The git extension's `after_*` auto-commit is off by default
(`.specify/extensions/git/git-config.yml`), its `fixed` message style can't carry the
Co-Authored-By line, and when turned on it runs `git add .`, which in a checkout shared with the
main conversation sweeps in unrelated edits. Commit by hand with the script instead. Subagents
running a `/speckit-*` step use it too.

## Steps

1. List exactly what the step wrote (e.g. the feature folder, plus `PROJECT_MEMORY.md` only if the
   brief says you own that edit). Never pass `.`. To delete a file, use `rm`, not `git rm`:
   `git rm` stages it, and the script refuses when anything is already staged. Name the deleted
   path in `--paths`.
2. Run, from the repo root:

   ```sh
   node .specify/extensions/house-process/scripts/node/commit-step.mjs --message "<type>(<feature>): <what>" --paths <path1>,<path2> --co-author "<the model name and email from your attribution instructions>"
   ```

   Paths are from the repository's root and taken literally (`[state].astro` is a file's name); give
   `--paths` more than once if you prefer. The co-author is the one your session's attribution
   reminder gives, not a remembered one. If a commit hook refuses, nothing is committed and the
   paths are unstaged again.
3. Read the file list it prints. If something unexpected is in it, `git reset --soft HEAD~1` and
   fix the paths.

## Done when

- `git log -1 --format=%B` ends with the `Co-Authored-By:` line.
- `git show --stat HEAD` lists only the step's own files.
- `git status --short` shows nothing of the step's left unstaged.
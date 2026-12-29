---
name: speckit-house-process-upgrade-speckit
description: 'Upgrade Spec Kit or the house bundle in a project: check the release notes, upgrade the specify CLI, run scripts/upgrade-speckit.mjs in a worktree of the project''s main, review the diff, record it and raise a PR. Use when the session-start version check shows a new Spec Kit release, or after a house-process or preset change has merged in software-factory.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.upgrade-speckit.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Upgrade Spec Kit or the house bundle

`PLAYBOOK.md` > *Upgrading Spec Kit* is the full procedure; this command runs it for one project.
A new Spec Kit release is an important update (`.specify/extensions/house-process/scripts/check-versions.mjs`), so it isn't skipped.

## Steps

1. **Read the release notes** between the installed and the latest version (Spec Kit's GitHub
   releases). Note breaking changes, new commands and anything the house preset or extension
   overrides. If the bundle's `requires.speckit_version` or manifest format must change, that's a
   software-factory PR first.
2. **Make sure the playbook clone is current.** Dev-mode installs copy software-factory's working
   tree, so it must be on `main`, pulled, with nothing uncommitted under `presets/` and
   `extensions/` (the script refuses otherwise).
3. **Upgrade the CLI** for a Spec Kit release (skip for a house-bundle-only reinstall):
   `uv tool install specify-cli --force --from git+https://github.com/github/spec-kit.git@vX.Y.Z`.
4. **Run the script in a worktree of its own**, made from `origin/main`
   (`git worktree add -b chore-speckit-<version> ../<project>-upgrade origin/main`: without `-b` the
   worktree is detached), so streams working side by side in the
   shared checkout aren't switched under them. A project with one stream can use its clean,
   fast-forwarded `main` instead. Run `node <software-factory>/scripts/upgrade-speckit.mjs`
   there (or from anywhere with `--project-dir <path>`); running it twice is harmless. It makes its own
   `chore-speckit-<version>` branch off `origin/main` (from `main`, or on a detached worktree); a
   branch made by hand first is left empty.
   It backs up, re-inits, reinstalls extensions then presets then the playbook's extensions,
   restores the backups and compares `extensions.yml` as parsed YAML. It also makes the project work
   in a cloud session: the SessionStart hook where the project has none, LF for `.sh` files, and
   their executable bits, which it stages. **A project still on the `ps` scripts moves to `sh` in the
   same run with `--script sh`**, unless it has a reason not to: `sh` runs on a laptop (through Git
   Bash on Windows) and in the cloud, which has no PowerShell.
5. **Review the diff** with `git diff HEAD --ignore-cr-at-eol --stat` (on a `core.autocrlf` checkout
   most files show as modified). Act on each line the script reported: real `extensions.yml`
   differences, skills added or removed, a constitution template that no longer resolves to the
   house preset. Check the project's own skills that wrap Spec Kit commands still match.
6. **Record and raise:** an entry in the decisions log (versions, what changed, anything held and
   why), then a PR. Run the project's PR routine and confirm every check is green before saying
   it's ready.
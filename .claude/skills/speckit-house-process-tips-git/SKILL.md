---
name: speckit-house-process-tips-git
description: 'Agent tips for git and GitHub: upstream tracking after branching from origin/main, scanning PR refs, confirming deleted PR description revisions, images in PR bodies, worktree folders left behind, labels before issues, gh pr view on reused branch names, gh repo create --clone, checking main without branch protection, reading a repo''s visibility, two PRs appending to one log, PDFs as binary, LF for generated output, image links in private repositories, PR bodies edited from a source file, and the shared checkout after a merge; and gh event listen''s 403, auto mode refusing outward gh calls approved earlier. Read before branching, pushing, raising PRs or issues with gh, or cleaning a repo''s history.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-git.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Git

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **`git checkout -b x origin/main` tracks `origin/main`,** so a bare `git push` targets `main`.
  Use `git push -u origin x`, or `--no-track` when branching.
- **Check `git rev-list --all --not main` before scanning PR refs.** GitHub keeps
  `refs/pull/*/head` after branches go; if that list is empty, `main`'s history covers them.
- **Confirm PR description-revision deletes through the API.** GraphQL
  `pullRequest.userContentEdits` lists each revision with `deletedAt`. An owner missed one of
  three on the first pass.
- **`gh` can't attach images to a PR.** Commit them to a side branch that never merges, link
  them by commit SHA, and keep the branch after the merge: deleting it breaks the merged PR's
  images once GitHub drops the commit. Only made-up or public images go there, so keeping it
  costs nothing. In a public repository link `raw.githubusercontent.com`. In a private one that
  answers 404 without a token, so link `https://github.com/<owner>/<repo>/blob/<sha>/<file>?raw=true`,
  which uses the viewer's sign-in (family-admin).
- **`git worktree add` onto a folder an earlier worktree left behind fails, but still creates
  the branch.** Run `git worktree list` first, and reuse the old folder with `git switch` once its
  branch is verified merged. After a failed add, delete the branch it left behind (`git cherry`
  shows nothing on it) before retrying, or the retry fails with "a branch named ... already exists".
- **A label must exist before `gh issue create --label` uses it** (`gh label create` first).
- **`gh event listen` fails with 403** where event subscriptions aren't enabled on the account
  (gh 2.106.0 suggests it in place of polling a PR). Wait for a merge with a background loop on
  `gh api repos/<owner>/<repo>/pulls/<n>`.
- **Auto mode refuses some outward `gh` calls even when the owner approved them earlier:**
  closing a done issue (`gh api -X PATCH ... state=closed`) was called destructive, and `gh
  secret set`, approved in a spec the day before, was refused in a later session. Plan such a
  step last in the session, so it's the call the owner is asked about, put a "don't merge before"
  box in the PR for it, and say in the summary what was left undone.
- **`gh pr view <branch>` falls back to a merged PR when a branch name is reused,** and a PR's
  checks list is empty for a few seconds after a push. A "checks green" routine filters to
  `state == OPEN` and treats zero checks as not ready (alexanderwebber.com).
- **`gh repo create --clone` clones into the current folder,** even when a clone path follows:
  it left an empty nested clone inside another repo. Create without `--clone`, then
  `gh repo clone <repo> <path>` (alexanderwebber.com).
- **Without branch protection, check `main` with a script.** Where a private repository can't
  have rules (GitHub's free plan), a script over `git log --first-parent` can check that every
  commit on `main` is GitHub's own merge of a PR. Test it by planting a commit on a throwaway
  local branch, never on `main`.
- **Read a repository's visibility before writing a privacy rule about it**
  (`gh repo view --json visibility`): a norms file called a repo public from memory, and it was
  private.
- **Two PRs that both append to one log file** (a decisions log) conflict as soon as the first
  merges. Keep such logs one file per entry (the house `decisions/` folder), so nothing is
  appended. For a log still kept in one file, rebase the second PR onto `main` straight after the
  first merge, or tell the owner the order to merge them in when raising them.
  A harvest PR has a third way out: leave the log alone and record the harvest in the heading of the
  section it concerns (with the PR link), so neither PR touches the same lines.
- **A repo's first PDF needs `*.pdf binary` in `.gitattributes`.** Git for Windows converts the
  line endings of a small all-ASCII PDF it guesses is text, which changes its bytes and any hash
  over them (alexanderwebber.com).
- **Give a generator's committed output `text eol=lf` by extension when the generator lands.**
  Output written with LF otherwise shows as modified on every run in a Windows checkout with
  `core.autocrlf`, with no content change (alexanderwebber.com).
- **Edit a PR body from its source file, not by round-tripping it.** Pulling the body with
  `gh pr view --json body` into a file, editing it and sending it back with `gh pr edit
  --body-file` lost the original text once, unnoticed until a later edit, and a PowerShell splice
  missed the emoji footer. Keep the body's source in the scratchpad, edit that, and check the
  body's sections after each `gh pr edit` (family-admin).
- **After a merge, switch the shared checkout back to `main` and fast-forward it.** Left on
  the merged branch, it auto-loaded a handoff two PRs old, and only `git fetch` showed it. Streams
  that run side by side each work in a worktree of their own and never switch the shared checkout
  (family-admin).
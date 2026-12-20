---
name: speckit-house-process-handoff
description: 'Close a phase or session: update the Next session block in PROJECT_MEMORY.md, log decisions and token costs, fix the skills that fell short, update the skill-candidates list, capture lessons, then tell the owner it''s a good point for a new session. Use when a phase''s PR is raised or merged, after context was compacted, when the conversation has drifted across concerns, or when context-size.mjs prints HANDOFF DUE (about 200k tokens, once the step in hand is committed or raised).'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.handoff.md
  version: 0.32.0
user-invocable: true
disable-model-invocation: false
---

# Hand off to the next session

Each session covers one phase or concern (the norm *One session per phase; the agent writes the
handoff*). The next session starts with only what `CLAUDE.md` auto-loads, so this is what it
knows. It also keeps the skills improving, because the end of a phase is when their gaps are
fresh.

## When

At a phase's boundary (its PR raised or merged), after a compaction, when the conversation has
drifted across concerns, **or when the context reaches about 200k tokens**, whichever comes
first. Every request re-reads the whole context, so past that point each small step costs more
than a fresh session's start. Check it after each piece of work, and before starting a long one:

```sh
node .specify/extensions/house-process/scripts/node/context-size.mjs
```

It prints the session's current context from its own log, and `HANDOFF DUE` from 200k. That is a
signal to wrap up, not a stop: the session finishes the step in hand to a commit or a PR, starts
no new one, and hands off. Only compaction stops a step half done. A session stopped mid-step at
the number left the next one to re-read the work to get back to where it was.

## Steps

1. **Next session** in `PROJECT_MEMORY.md`, kept short (every session and subagent loads it):
   - **Status**: what merged and what's open, with PR links.
   - **First**: the session-start checks, then any post-merge checks for an open PR, then the
     next step itself, naming the skills and brief it needs.
   - **Waiting on others** and **at reviews** items carried forward; drop the ones that are done.
     A follow-up tied to a date goes to the project's dated triggers (e.g.
     `process/triggers.yaml`), not here.
2. **Decisions log**: one file in `decisions/` for the phase (its `README.md` says how), with the
   owner's choices and the token cost of each subagent step ("implement subagent, task group 2,
   about 140k tokens").
3. **Skills**, while the work is fresh:
   - For each skill used: did it miss a step, say something wrong, or send the agent the long way
     round? Fix the skill now, in this PR. A lesson about how to do a task updates its skill.
   - For each task done by hand that a skill could cover: add it to the skill-candidates list, or
     count it up (`times`). Set `next` when planned work will need it. A project without a list
     starts one at `process/skill-candidates.yaml`:

     ```yaml
     - task: what is repeated, in a few words
       times: 2           # how often so far
       home: project      # or playbook, when it would help any project
       next: 003 Phase 2  # the work that next needs it (optional)
     ```
4. **Lessons**: anything worked around, corrected or surprising goes to *Upstream candidates* now,
   as a new file in `upstream-candidates/` (its `README.md` says how), if it isn't there already.
5. **Commit** these with the phase's PR, or in a small docs PR if that one has merged.
6. **Tell the owner** in one line that it's a good point to start a new session, and that typing
   "continue" picks up from *Next session* (a ready-to-paste line). Quick follow-ups (review fixes,
   PR conflicts) stay in this session, unless the hand-off came from the context size.
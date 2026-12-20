---
name: speckit-house-process-question-round
description: 'Run a question round with the owner: draw out requirements and design decisions in focused rounds of up to four questions, each with a recommended option first, check stated facts against stored data, and record every answer with its reason in the decisions log. Use before a spec, plan or implementation phase, at a clarification, or whenever a decision is the owner''s to make.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.question-round.md
  version: 0.31.0
user-invocable: true
disable-model-invocation: false
---

# Question round

House norm: **draw requirements out of the owner with questions.** The owner shouldn't have to
supply everything up front, or remember what's open. The agent works out what's undecided, asks
in short rounds with a recommendation for each, and records the answers so later sessions and
subagents build on them rather than asking again.

## Steps

1. **Find what's open.** From the request, the spec or plan's open questions, unticked PR boxes,
   and the decisions log (search it first: a past answer settles a question). Keep only real
   owner decisions: what visitors see, scope, wording, privacy, cost, priorities. Choices the agent
   can settle from the code, the docs or a convention are made, not asked; say them in one line.
2. **Prepare each question to stand on its own.** The owner may see only the question dialog, so
   name the items it's about and what was found. Two to four mutually exclusive options; the
   recommended one first, marked *(Recommended)*, with a one-line why in its description. Use an
   option's preview for things to compare visually (a layout sketch, wording side by side).
   No prices or other market facts from memory in an option: an owner saw at once that example
   products didn't match their price bands, and a tool's monthly price turned out not to be
   published at all. Read them from the source that day, write "price not checked", or ask
   without examples. Ask a factual gap as an open option, not a list of guesses: an owner answered
   a question about placements with the fact itself under *Other*.
   Say what each design term means and what the owner would see under each option: a question on
   an analysis finding ("a one-change thread: refuse it or treat it as no thread?") couldn't be
   answered until it said what a thread is and what each answer would show.
   Put the project's own rules into the options, reading the target repo's constitution first: a
   voice question became one click once its options carried the principle that the agent drafts
   and the owner approves.
   A recommendation's why is a fact, read that day. Before marking an option *(Recommended)*,
   check its one-line why against the service itself, not instinct, and put that fact in the
   description. One didn't survive "why this way round?": the service signed in with any verified
   address, so the choice only decided where its mail went. When asked why, re-check, and change
   the recommendation openly if it was wrong.
3. **Ask in rounds** of up to four questions (`AskUserQuestion`), most consequential first. Let
   later rounds follow from earlier answers rather than asking everything at once. Stop when what's
   left has a sensible default.
   Keep *Other* open and read its free text for requests outside the round: most of the content
   may arrive that way. Before mocking up a design, ask what the reader should take away at a
   glance and how much text it holds, and show one dense and one sparse sketch: a "visual" brief
   was read first as styled text, then as sparse, and both rounds of mock-ups were rejected.
   Once a plan is drafted, ask its owner confirmations in a second round in the session rather
   than leaving them as PR checkboxes: an owner answered four in one round, and the plan's PR
   went up with none open.
   Drafted text is approved in the session, in rounds, not on a review page. Ask the uncertain
   items first (a drafted fact, an inferred reason), then show the rest in batches, each option's
   preview holding the exact text, with approve or "changes" per batch: 85 items took six rounds.
4. **Check stated facts** (figures, dates, names) against the stored data or a source before
   anything uses them, and confirm with the owner where they differ.
   Test an owner's pick against the real data before building it: "level out loops" assumed runs
   end where they start, and a scan of the archive showed most didn't. The owner changed their
   pick on that evidence.
   A choice that depends on how dense the content is gets shown on the real data, or on a preview
   at the real density, before it's settled, and its outcome counted rather than judged from one
   screenshot: "labels where they fit" looked fine on made-up previews and named 12 of the real
   CV's 60 bars.
5. **Record the answers** straight away: one decisions-log entry per round, with the owner's words
   where they matter (quote them; briefs pass them on word for word), the option picked, whether
   it was the recommendation, the kind of question (step 7), and the reason. Private answers go
   to the project's private notes, with only a pointer in the public log. A "keep it for now"
   answer (a working name, a placeholder, a strict default the owner may relax) also gets a
   backlog item or a dated trigger saying what replaces it and the point by which it must be
   settled, before it blocks anything: an owner kept a working name on that condition
   (family-admin).
6. **Hand them on.** A subagent can't ask the owner, so its brief carries the answers
   (`speckit.house-process.implement-brief`). A preference the owner states for all work goes to
   *Upstream candidates*.
7. **Tune the rounds.** Asking costs the owner's attention, which is scarcer than the agent's time:
   one owner answered over 500 questions in a month and took the recommended option 83% of the
   time (91% counting "yes, but"). So each answer is recorded with its kind, in a short list the
   project keeps in its decisions log's header: for example *technical choice inside the agreed
   stack*, *wording that is neither in the owner's voice nor public*, *routine ordering*, *scope*,
   *how the work is cut*. At each lesson harvest, count each kind's answers. **A kind the owner
   answered with the recommended option more than about 90% of the time, over at least ten
   questions, becomes an assumption from then on:** taken on the recommendation and listed in the
   PR, not asked. Record the change in the decisions log, and put it back to asking the moment the
   owner reverses one.
   Some kinds are always asked, however often the recommendation is taken: anything that spends
   money, contacts anyone, speaks in the owner's voice, touches privacy or goes live, and the kinds
   the owner names as where they steer (one owner named how an app is cut into modules, what is
   built side by side and what is built for reuse: `speckit.house-process.module-map`).
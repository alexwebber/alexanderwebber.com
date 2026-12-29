---
name: speckit-house-process-tips-owner-content
description: 'Agent tips for content written with or about the owner: interviews and the private details people volunteer, figures from data exports, a draft reviewed once at the end, briefs for personal stories, reading an owner''s screenshot, interviews that build a record, public facts and rough eras, framings checked against the record, briefs for other agents, and public text gated on a private matter; and private reasons behind public decisions, copies taking approval from their source, convention changes reaching every builder, re-reading the rules for a kind of text before drafting it. Read before interviewing the owner, drafting a personal story or page text, or acting on an owner''s review.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-owner-content.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Owner content

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **In an interview, people volunteer private details and then ask to keep them out.** Redact
  them in the private notes too (a placeholder plus a rule saying what it stands for and where it
  mustn't go), and search the public repo for earlier mentions (alexanderwebber.com).
- **Figures the owner volunteers from a data export still need their confirmation** before a
  story uses them: the export missed activities recorded in other apps.
- **If the owner wants to review a multi-part draft once, at the end,** keep a clean
  read-through file apart from the working notes, with the choices still open marked inline.
- **For a personal story in a public repo, tell the specify subagent what mustn't appear, then
  search its output yourself.** Keep the owner's raw answers in a private file the next session
  can find. Write the brief from the owner's exact words: "no one else in the family appears"
  became "names no one else" in a brief and reached the spec, where it would have banned
  crediting a published source. Only the agent's own read of the spec caught it.
- **An owner's screenshot can show something other than their complaint.** A screenshot sent
  about a cut-off button showed the button whole and a card's foot cut. Say what the screenshot
  shows, and ask which one they mean before changing anything.
- **An interview that builds a record (a CV, a case study) asks the business *why* behind each
  change as it goes:** what problem it solved, and for whom. Six rounds captured what and how, and
  the owner's review of the first draft found every claim without a reason. Lead with what sets
  the person apart, not what is now the norm. Ask when each responsibility began, separately from
  job titles: a layout by title read as if the person had only recently started managing people.
- **Research the public facts before an interview** (a company's history, products, terms) and
  bring them for confirmation; ask only what only the owner knows. For a career story, rough eras
  beat exact dates (alexanderwebber.com).
- **Check a framing the agent invents against the record before it's drawn.** An "eras" framing
  put a role years later than the record had it, and the owner spotted it at once. When the owner
  corrects a fact, grep every output for it: a wrong title had already reached three documents.
- **Briefs for an agent working in the owner's other systems** (an employer's tools, another
  assistant): say what is needed back (the output's headings and confidentiality rules) with an
  example prompt, and let the owner adapt it and decide what runs there. Ask for a general summary
  of named sources and say "report only what's there": headings shaped by what the agent assumes
  invite the other agent to fill gaps (alexanderwebber.com).
- **A public document gated on something private states the gate's rule, not its reason**
  ("real text waits until the owner's sharing rules are re-checked", with no word on why). Before
  committing, scan the staged diff for words that hint at the reason, not only the private-terms
  list.
- **A decision's reasons can be private when the decision isn't.** A public decisions entry and
  spec carried why a feature was named as it was and how an account was set up; the permission
  check stopped the commit, and the pushed branch had to be rewritten. In a public repo, record
  what was decided and keep the reasons in the private record (alexanderwebber.com).
- **A block copied into a second output takes its approval from its source.** A word-for-word
  copy kept an approval marker of its own, so when the source went back to draft and was
  re-approved, the copy read as unapproved for ten days. Mark a copy as taken from its source, or
  have the build compare the two.
- **When a source file's convention changes** (markers, headings, front matter), grep every
  builder and check for the old pattern in the same change, and read the generated output.
  Markers went from `[approved]` to `[approved 2026-12-04]`; the step that strips them matched
  only the bare form, and the approved PDF printed the marker for four days with nothing failing.
- **Before drafting public text in the owner's voice** (a post, a profile block, an email),
  re-read the project's own rules for that kind of text, not only the approved wording it reuses.
  A draft reused an approved phrase in a place the rules said it shouldn't appear, and only the
  owner's review caught it. Approved wording settles how to say something, not whether to say it
  there.
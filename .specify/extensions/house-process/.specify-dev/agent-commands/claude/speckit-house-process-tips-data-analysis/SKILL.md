---
name: speckit-house-process-tips-data-analysis
description: 'Agent tips for analysing measurements and the owner''s data: step changes from a recalibrated source, plotting a series'' shape before summarising it, trend versus level and model ensembles, verifying a fix against what the owner sees, and scanning the whole history; and null checks that need variance, with a positive control. Read before analysing a data series, writing a data correction, or answering the owner''s question about their data.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-data-analysis.md
  version: 0.35.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Data analysis

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **Flag a step change in a series the day it happens.** A calibration value the owner typed
  into a source app silently shifted every later reading, and a goal could then have been met on
  the new readings alone. A data check that flags the step lets the owner hear of it before the
  site makes a claim from it (alexanderwebber.com).
- **Plot a measurement's shape over time before choosing the figure that summarises it.** A
  sensor's drift was reported as a rate per hour; the fitted curve showed a step in the first
  half hour and flat after, so the rate made long sessions look clean and pointed the cause the
  wrong way (alexanderwebber.com).
- **When a measurement needs "a better reference", separate the trend from the level first.** A
  step that the series' own readings measure can be joined at once, with no reference; only the
  true level waits for one. Averaging several AI models' estimates cancels their disagreement, not
  a bias they share: test such an ensemble against the reference before it sets anything.
- **Verify a data fix against what the owner looks at,** not only the figure the fix targets. A
  fix checked by end-minus-start numbers alone left the middle of a chart still sloped, which the
  owner's screenshot showed at once. An internal consistency test (the same spot read twice)
  found the real error and became the method (alexanderwebber.com).
- **When the owner asks "has this only started since X?", scan the whole history before
  answering.** One pass over the archive dated a fault months before the assumed start and ruled
  out the cause another assistant had suggested (alexanderwebber.com).
- **Check that the source a task names holds the quantity before running it.** A success-criterion measurement said to compute a sync time from a workflow run list, which has no such time. The provider's own record (a `created` timestamp in the raw activity) gave the true figure, in minutes. Read one sample from the named source first.
- **A null check needs variance under the null, and a positive control beside it.** "A model
  identical to its reference must score z near 0" can't fail: every case scores exactly 0, and z
  is 0 ÷ 0. Add seeded noise to the reference and run many seeds: z should have a mean near 0 and
  a spread near 1. Pair it with a planted signal of known size that must be found, so together
  they show the test finds a signal when there is one and invents none.
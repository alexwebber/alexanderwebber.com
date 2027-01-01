# 2027-01-01: A corrected activity type, and a skipped backup run

Two faults a code review proved in the Refresh pipeline, fixed by the agent within its remit.

- **A run whose type is corrected in intervals.icu is unpublished.** The adapter dropped every row that wasn't a run, so
  the fetch never saw the correction and the run stayed up, counting in totals and best efforts (FR-008, FR-009).
  The adapter now lists every typed activity and marks which are runs. The fetch skips one that isn't, unless it is
  already in the archive. So nothing of a walk, a ride or a gym session is archived unless it was first filed as a run.
  A row that has lost its type is left out, as before: missing data never unpublishes a run.
- **A backup run that `guard` skipped no longer counts as "the last refresh".** It ends green, so after a failed publish
  it made the next idle refresh skip publishing. The step now steps over runs whose `fetch` was skipped.

Known and left: if an owner file or a story chapter names the corrected run, the publish stops at the gate until that
file is edited (`BACKLOG.md`, *Alert on publish failures*). The live site stays as it was meanwhile.

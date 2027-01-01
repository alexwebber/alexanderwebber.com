# 2027-01-01: A finished campaign's description, and a fundraising read that can't get stuck

Four small faults a code review found in the fundraising page and its JustGiving job, fixed by the agent
within its remit. None shows on the site today.

- **A finished campaign's description says "the final total".** Search results and shared links would have
  gone on offering "the total so far, and how to give" after the page itself had dropped Donate (FR-023).
- **A back-off lasts 24 hours at most.** `Retry-After` was taken as it stood, so a 20-digit figure crashed the
  read and a date centuries ahead would have stopped a campaign's reads for good. The quota it comes
  with resets daily. The running data's fetch shares the code, so it gets the same limit.
- **A state entry that isn't an object is dropped, with a `state_entry_dropped` warning,** and that campaign starts
  afresh. It used to stop every campaign's read, and the alert had nothing to say. A state file that isn't
  valid JSON still fails and alerts, as before (T108).

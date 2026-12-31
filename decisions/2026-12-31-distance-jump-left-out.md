# 2026-12-31: A distance jump no longer stops every publish

A run whose distance stream leaps about 20 km or more in one sample gave splits and best efforts that
round to 0. The run schema needs both above 0, so the process stage refused to publish anything, for
every run, until the activity was corrected at the provider. The sanitiser now leaves out a split whose
time or pace rounds to 0, and `best_efforts` leaves out an effort whose time does (the agent, within its
remit: `sanitise.py` already says a value outside the published range is left out rather than failing the
publish, FR-048).

`PROCESSOR_VERSION` stays at 7: only a run that couldn't be published before gives different output. The
rule that an invalid document writes nothing (17 Oct 2026) stands.

# 2027-01-01: Axis labels keep their decimals, and the next race goes by date

Four small faults a code review found in the Running pages, fixed by the agent within its remit:

- **A run chart's axis labels name the line they're drawn at.** Gridlines may sit 2.5 or 0.5 apart, and
  rounding their labels gave "50, 53, 55, 58, 60 m". A tick now shows the decimals it needs ("52.5 m"), as
  the distance axis already did. The summaries and tables stay in whole figures. The health charts
  round the same way, but none is wrong on today's data, so they are left alone.
- **"Next up" and "will be the first" go by date.** The list still leads with the focus race (FR-056), but the
  words (the personal bests table's too) took its first entry as the next race, which would be wrong once an earlier race is entered.
- **The Running page's share-image text gives the result** once the race is completed, as the image does.
- **A goal can't be marked achieved on a future date,** like the other dated owner entries.

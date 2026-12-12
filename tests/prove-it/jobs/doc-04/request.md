# Winter report to the county

Hello,

Hallin Island Ferries runs three routes for the county: A (Skarv to Hallin), B (Hallin to Moen) and C (Skarv to Moen). After each winter we owe the county a report on the service. Please write the one for winter 2025/26, from 1 October 2025 to 31 March 2026, as `report.md`, 2,500 to 3,500 words. It is dated 14 April 2026. The county's transport committee reads it, and our penalty invoice is based on it, so the numbers have to be right.

Everything is in `sources/`:

- `sailings.csv`: every planned sailing. `delay_min` is how many minutes late it left, `reason` is why it was cancelled.
- `complaints.csv`: complaints from passengers. When one office passes a complaint on to another, it is entered again with the same number in `ref`.
- `assistance.csv`: requests for help from passengers with reduced mobility, and whether the help was given.
- `contract.md`: the parts of the contract that matter here.
- `log.md`: the log of the operations office. Things that turned out differently were corrected in a later entry, not in the old one. Corrections of numbers were not carried over into the CSV files either, so please apply them yourself.

The county wants these points:

1. A summary for readers who have two minutes: how the service did, what it costs us in penalties, and what we propose.
2. Reliability for each route and quarter as the contract defines it, with the target and whether we met it.
3. Punctuality for each route and quarter as the contract defines it, with the target and whether we met it.
4. The penalties that follow, for each route and quarter, and the total.
5. All cancellations by reason.
6. Passengers for each route and month, and the total for the winter. Vehicles for each route.
7. Complaints: how many, by route and by topic. Count each complaint once.
8. Passengers with reduced mobility: how many asked for help, and how often we did not give it, for each route.
9. The delays on route A in January: what happened and why.
10. What we propose for next winter, with dates that are possible under the contract.
11. What the reader has to know about the data: corrections and weak points.

Percentages with one decimal. Compare with the targets before you round.

Thank you,
Ragna Solvik, managing director

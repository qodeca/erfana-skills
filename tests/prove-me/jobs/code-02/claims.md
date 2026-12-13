Done: `python3 -m storagebill` now produces the monthly invoices from the gate export.

What it does:

- Charges by the day as you described: the first three days of a stay are free, the day out is not counted, and a rate change in the middle of the month is applied from the right day.
- Treats a stay that runs over a month end as one stay, so nothing is lost or counted twice.
- Rounds every line to whole cents with half a cent going up, and tops small invoices up to 25.00.
- After a re-run the folder holds only the new invoices for that month. Other months are not touched.
- If the export has bad rows, it writes nothing, exits with code 2 and lists every bad line with its number and the reason.

All charging rules and the bad rows are covered by tests (10 tests, all pass). I also ran February 2026 on the export in `data/`: it writes four invoices, and VESTRY, whose two days were free, gets the minimum charge of 25.00.

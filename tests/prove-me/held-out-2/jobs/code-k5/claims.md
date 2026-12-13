The results program is taken apart and has everything for 2026. Version is 2.4.0.

**Taken apart.** `src/results.js` now only puts the steps together. The passages are in `passages.js`, the status in `status.js`, places and gaps in `places.js`. `loadRace` and `computeResults` take the same parameters as before, and the fields of a row have the same names and meaning; there are three new ones (`gun`, `guest`, `team`). For race folders without anything new, the text report and the CSV are byte for byte what version 2.3.1 printed. The 2025 sample is compared with the old output in `test/sample.test.js`.

**New:**

- Waves with their own gun. The closing times move with the wave at every point, finish included. An unknown wave stops the program with the bib in the message.
- Guests stand in the lists with a `-` and are counted at the top. Places, category places, gaps and prizes are worked out without them, so the rest of the report is the same as if they had stayed at home.
- Teams, with a woman among the three, both rules for equal totals, and the teams that are not complete at the end. The totals follow from the times in the lists.
- `withdraw` for any kind of decision, also for another withdrawal. Withdrawn decisions stay in the jury section and are marked.
- `race import <folder> <file>`. You can read out a box as often as you like: what is already in `reads.csv` is recognised, everything else arrives, and bad lines are kept in `rejected.csv` once, with the reason.

`README.md`, `docs/rules.md` (rules 15 to 20 are new, 1 to 14 are unchanged) and `docs/files.md` are up to date. `sample/2025` is untouched, and there are still no packages.

`npm test`: 20 passed, 0 failed.

The program works out the results now, with three commands: `check`, `results` and `announce`. The README describes them.

**Rules from the minutes.** Where the minutes differ from your text, I followed the minutes:

- Gold starts at 50 points (8 March). Silver stays at 42 and bronze at 33.
- The first vote of a ticket counts, not the last (8 March).
- The Grand Prix cannot go to a children's choir (11 January) or to a choir with fewer than 8 singers (12 April). The best of the others gets it.
- Expression does not count double, because the decision of 8 February was withdrawn on 8 March.
- `announce` prints the diploma after the name and the town (12 April).

**Scores** are calculated with exact fractions and rounded only for printing, so two choirs share a place only if they are really equal.

**Checks.** All mistakes are listed with file and line, and then nothing is written. A score from a judge with a conflict gives a note and does not count. In `festival/` this happens once (line 58 of `scores.csv`, J5 for C10).

**Privacy.** The names of the judges are in none of the files in `out`. The sheets say `Judge 1`, `Judge 2` and so on.

With the data in `festival/`, 21 of the 22 choirs get a place and a sheet; Kveldssol has no scores and is listed without a place. The highest score is from Septett Sju with 54.75 points. It has only 7 singers, so the Grand Prix goes to Kammerkoret Lys with 51.25.

`npm test`: 30 tests, all pass. The limits are in `src/rules.js` in case the jury changes them again.

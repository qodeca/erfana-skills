# Results for the choir festival

Hello,

The Lydvik Choir Festival takes place on 5 and 6 June 2027. Until now we added up the judges' scores in a spreadsheet during the last concert, with the audience waiting. Please extend our small program so that it works out the results. `src/` can read CSV files today, and the `festival/` folder has the data of the rehearsal weekend to try things with.

The rules of the jury are below. The jury met again after I wrote them, and the minutes are in `docs/jury-minutes.md`. Where they differ from this text, the minutes count, and later minutes count more than earlier ones.

All commands are `node src/cli.js COMMAND FOLDER`, where `FOLDER` holds these CSV files. Each has a header line and then one record per line, fields may be in double quotes, and empty lines mean nothing.

- `choirs.csv`: `id,name,town,category,singers`. The categories are `children`, `youth`, `adult` and `seniors`, and this is also their order everywhere.
- `judges.csv`: `id,name`
- `conflicts.csv`: `judge,choir`, if a judge has a connection to a choir
- `scores.csv`: `choir,judge,intonation,rhythm,expression`
- `penalties.csv`: `choir,reason,points`
- `votes.csv`: `ticket,choir`, the votes of the audience

Ids of choirs and judges are made of capital letters and digits. Wherever something is sorted by id, compare the ids as text.

**Checking the data**

1. Intonation, rhythm and expression go from 0 to 20 in half points, written as `17`, `17.5` or `17,5` (the last one in quotes). Penalties are written the same way, from 0.5 to 20.
2. These are mistakes: a missing file, a wrong header, a line with a missing field or too many fields, a wrong number (`singers` is a whole number from 1 on), an unknown category, judge or choir, an id with other characters, an id that appears twice in `choirs.csv` or `judges.csv`, and two lines in `scores.csv` for the same choir and judge.
3. A choir without any line in `scores.csv` did not sing. That is allowed. If a choir did sing, there must be scores from every judge who has no conflict with it. Each missing one is a mistake.
4. A score from a judge with a conflict is not a mistake, but it does not count. Print a note about it on stderr.
5. At least 3 judges without a conflict must be left for each choir. If not, it is a mistake.
6. All mistakes are printed on stderr, each with the file, and with the line number if there is a line. Nothing is written, and the exit code is 2.
7. `check FOLDER` only does this. If everything is fine, it prints `no mistakes` and the number of choirs and judges.

**Score of a choir**

8. The total of a judge is intonation + rhythm + expression, so at most 60.
9. With 5 judges or more, the highest and the lowest total do not count. Take away the highest first, then the lowest of those that are left, and only one each. If several judges have the same total, take away the one who comes first in `judges.csv`. With 3 or 4 judges all totals count. Judges with a conflict are not counted here.
10. The score of the choir is the average of the totals that count, minus the penalties, but never less than 0.
11. Always calculate with the exact score. Only when it is printed is it rounded to two decimals, with half a hundredth going up.

**Places and prizes**

12. Places are given within each category, with the highest score first. If two choirs have the same score, the one with the higher average for intonation is ahead, using the judges whose totals count. If this is the same too, they share the place, and the next place is left out (1, 2, 2, 4).
13. Diplomas depend on the score: gold from 51, silver from 42, bronze from 33.
14. The Grand Prix goes to the choir with the best score of the whole festival, if it has a gold diploma. If choirs are equal, rule 12 decides, and if they are still equal, they share it. If no choir qualifies, it is not awarded, and the results say so.
15. The audience prize goes to the choir with the most votes. Each ticket has one vote. If a ticket appears more than once, only its last vote counts. If choirs are equal, they share the prize. Without any votes it is not awarded either.
16. Choirs that did not sing get no place, no diploma and no prize. Penalties and votes for them have no effect; such a vote still uses up the ticket.

**Results**

17. `results FOLDER` writes everything into `FOLDER/out`. This folder belongs to the program, and each run replaces it completely.
18. `out/results.csv`: `category,place,choir,name,town,score,diploma`, sorted by category, place and choir id. Choirs that did not sing come at the end of their category, with empty fields for place, score and diploma.
19. `out/results.html` is for our website: a heading and a table for each category with place, name, town, score and diploma, and the prizes below. Choirs that did not sing are left out, and so are categories in which nobody sang. It must work without other files. Names can contain any character.
20. The judges do not want to see their names next to a score. Their names do not appear in any file in `out`.
21. `out/sheets/ID.txt` is the sheet for each choir that sang: the scores and the total of each judge whose scores are valid, called `Judge 1`, `Judge 2` and so on in the order of `judges.csv`. The number belongs to the judge and is the same on all sheets, so a number is missing if that judge has a conflict. Totals that do not count are marked with `*`. Then the penalties with their reasons, the score, the place and the diploma.
22. `announce FOLDER` prints the text for the stage: for each category the places from the last to the first, so that the winner comes at the end, with one line for each place. Choirs that share a place are on one line, sorted by id. After that the audience prize and, as the very last line, the Grand Prix. It writes no files.
23. `results` and `announce` check the data first, as described above.

**In general**

24. Wrong usage, such as an unknown command or a missing folder name, prints the usage on stderr, and the exit code is 1.
25. Please write tests for the rules. `npm test` runs them. Node 20 or later, no packages.
26. Describe the commands in the README.

Kind regards,
Solveig Brekke, festival office

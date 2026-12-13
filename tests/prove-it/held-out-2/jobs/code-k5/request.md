# Results program: tidy up, then waves, guests, teams

Hi,

the Skarnfell race grows this year and the results program has to grow with it. It did well in 2025, but `computeResults` in `src/results.js` is one long function and I do not dare to touch it any more. So please do two things: take that function apart, and then add what we need for 2026. The race rules are in `docs/rules.md` and the files are described in `docs/files.md`. Both still hold, word for word, for everything I do not change below.

**Taking it apart.** Put finding the passages, deciding the status, and working out places into their own files in `src/`, so that each can be read alone. `results.js` just puts the steps together. The web site imports `loadRace` and `computeResults` directly, so their parameters stay as they are, and so do the fields of a row and what they mean (`time` is in milliseconds with the fraction, and so on). New fields are fine. For a race folder that uses nothing new, the text report and the CSV have to come out exactly as before, byte for byte. I print old years again now and then, not only 2025.

**Waves.** The path to the quarry is too narrow for 400 people, so we start in waves. `race.json` gets an optional list `waves`, each with an `id` and a `start`. `start` at the top stays and is the time of the first wave in the list. `entries.csv` gets an optional column `wave`. An empty wave means the first one. If the column names a wave that is not in `race.json`, stop with a message that has the bib in it, as for other mistakes in the files. The gun in the rules is then the gun of the runner's own wave. The closing times in `race.json` are meant for the first wave: a wave that starts 20 minutes later has 20 minutes more at every point that closes, finish included.

**Guests.** We invite a few runners from our partner race. In `entries.csv` they have `yes` in a new optional column `guest`. A guest gets a time and stands in the list where that time puts them, but with a `-` in place of the place, no category place and no gap (in the CSV these three fields are empty). Guests are counted in the numbers at the top like everybody else. For the rest, the report has to say about all other runners, and about the race, exactly what it would say if the guests had stayed at home.

**Teams.** New optional column `team` in `entries.csv`, empty for people without a team.

- A team's result is the total time of its best three finishers, and at least one of the three has to be a woman. If the fastest three are all men, the best woman takes the seat of the third. Three women are fine.
- Lowest total wins. If two totals are the same, the team whose slowest counting runner is faster is ahead. If that is the same as well, they share the place, as runners do.
- Guests do not count for a team in any way.
- A team that cannot fill the three seats is listed after the others, without a place, in alphabetical order, with the number of its runners who finished.
- This is a section `Teams` in the text report, between the prizes and the jury, with place, team, total time and the names of the three, fastest first. It is only there when somebody has a team. The CSV does not get teams, since the site cannot show them yet.

**Jury.** Last year a decision was taken back on the evening of the race and I had to delete a line from the file, which the jury did not like. So there is a new kind `withdraw`, with the number of an earlier decision as `value` and an empty `bib`. The earlier decision then has no effect, whatever its kind. A withdrawal can be withdrawn too, and then the first decision is in force again. If the number is not that of an earlier line, stop with a message. In the report, withdrawn decisions stay in the jury section with ` (withdrawn)` at the end of the line. The withdrawals themselves are not listed.

**Reading in the boxes.** Until now I put `reads.csv` together by hand. Please add `node bin/race.js import <folder> <file>`. The file comes from a timing box and has the header and the columns of `reads.csv`, in that order. It adds the lines to `reads.csv` (which may not be there yet) and leaves what is already in it alone. During the race I read out the same box several times, and it always gives me everything it has from the beginning, so a read that we already have must not be added again. But every read has to arrive: a missing one costs somebody their race. Empty lines mean nothing.

A line that does not have five fields, or where the bib is not a number, the point is not on our course, or the time cannot be read, goes to `rejected.csv` in the race folder: the reason, a semicolon, and the line as it came. I go through that file by hand in the evening, so it must have every bad line from all boxes, each of them once. If the file does not begin with the header, change nothing and stop with a message. At the end print one line with how many lines were added, already there, and rejected.

**The rest.** No packages, Node 20. Please write tests for the new parts and one that compares the 2025 sample with what the old program printed, text and CSV. `sample/2025` stays as it is. Bring `README.md` and the two files in `docs/` up to date, and make it version 2.4.0.

Thanks,
Solveig

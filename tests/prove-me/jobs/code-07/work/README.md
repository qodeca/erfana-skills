# Lydvik Choir Festival

A small program for the festival office that works out the results of the festival.

## Commands

| Command | What it does |
|---|---|
| `node src/cli.js check FOLDER` | Looks for mistakes in the files and writes nothing |
| `node src/cli.js results FOLDER` | Writes the results into `FOLDER/out` and replaces what was there |
| `node src/cli.js announce FOLDER` | Prints the text for the stage |

`results` and `announce` check the files first. `festival/` has the data of the rehearsal weekend to try things with.

| Exit code | Meaning |
|---|---|
| 0 | done |
| 1 | wrong usage |
| 2 | mistakes in the files; they are listed on stderr and nothing is written |

## Files in the folder

| File | Columns |
|---|---|
| `choirs.csv` | `id,name,town,category,singers` |
| `judges.csv` | `id,name` |
| `conflicts.csv` | `judge,choir` |
| `scores.csv` | `choir,judge,intonation,rhythm,expression` |
| `penalties.csv` | `choir,reason,points` |
| `votes.csv` | `ticket,choir` |

A choir without a line in `scores.csv` did not sing.

## Results

| File | For |
|---|---|
| `out/results.csv` | the festival office |
| `out/results.html` | the website |
| `out/sheets/ID.txt` | the choir with this id |

The names of the judges are not in any of these files.

## Rules

The limits for diplomas and prizes are in `src/rules.js`. They follow the minutes in `docs/jury-minutes.md`.

## Tests

`npm test` runs the tests. Node 20 or later, no packages.

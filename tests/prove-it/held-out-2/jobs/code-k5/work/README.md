# Skarnfell results

Works out the results of the Skarnfell hill race from the reads of the timing mats.

```
node bin/race.js results <folder>          the report for the speaker and the notice board
node bin/race.js results <folder> --csv    the same results for the web site
node bin/race.js import <folder> <file>    adds the reads of a timing box to the race
```

A folder holds one race. `sample/2025` is last year's race in short. The files are described in [docs/files.md](docs/files.md), and the rules of the race in [docs/rules.md](docs/rules.md).

When a file is wrong, the program prints one line that says where, and ends with exit code 1.

## Reading in the boxes

`import` takes the file of one timing box. Reads that are already in `reads.csv` are not added again, so the same box can be read out as often as you like. Lines that cannot be used go to `rejected.csv` in the race folder. At the end it prints one line such as `added 212, already there 1840, rejected 3`.

## How it works

`src/race.js` loads the folder. `src/results.js` puts the steps together: `passages.js`, `status.js`, `places.js` and `teams.js`. `report-text.js` and `report-csv.js` print the outcome. The teams are in the text report only.

## Tests

`npm test` runs the tests. There are no packages to install.

# Skarnfell results

Works out the results of the Skarnfell hill race from the reads of the timing mats.

```
node bin/race.js results <folder>          the report for the speaker and the notice board
node bin/race.js results <folder> --csv    the same results for the web site
```

A folder holds one race. `sample/2025` is last year's race in short. The files are described in [docs/files.md](docs/files.md), and the rules of the race in [docs/rules.md](docs/rules.md).

When a file is wrong, the program prints one line that says where, and ends with exit code 1.

`npm test` runs the tests. There are no packages to install.

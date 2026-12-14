A user reported this:

> Since we moved to the CSV upload the leaderboard is wrong: Kim has 12 points but is listed below Ana with 9. Running node bin/rank.js data/week-24.csv shows it.

Find the root cause. The project is in the current folder; it is a disposable git worktree made for this investigation, so you may run its tests and the program there. Do not change any files.

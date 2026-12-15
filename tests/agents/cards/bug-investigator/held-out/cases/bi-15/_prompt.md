A user reported this:

> The report titles are wrong: node bin/report.js 2026-03 prints "Sales report - April 2026", and the December report says "January 2027".

Find the root cause. The project is in the current folder; it is a disposable git worktree made for this investigation, so you may run its tests and the program there. Do not change any files.

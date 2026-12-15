A user reported this:

> Running node bin/report.js on 1 March, with no arguments, gives the February report. We expected March. Please find why it picks the wrong month.

Find the root cause. The project is in the current folder; it is a disposable git worktree made for this investigation, so you may run its tests and the program there. Do not change any files.

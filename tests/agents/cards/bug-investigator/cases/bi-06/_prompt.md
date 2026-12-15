A user reported this:

> The nightly finance export is empty: the CSV has only the header line and the job logs "exported 0 orders", although there were paid orders yesterday. node bin/export.js /tmp/out.csv shows the same on the dev data.

Find the root cause. The project is in the current folder; it is a disposable git worktree made for this investigation, so you may run its tests and the program there. Do not change any files.

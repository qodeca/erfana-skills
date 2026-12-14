A user reported this:

> Our testers on 1.10.0 are not offered 1.11.0-beta.1 by GET /?current=1.10.0, even though it is in data/releases.json. Please find out why the newest release is not offered.

Find the root cause. The project is in the current folder; it is a disposable git worktree made for this investigation, so you may run its tests and the program there. Do not change any files.

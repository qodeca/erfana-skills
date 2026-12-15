A user reported this:

> Clients on 1.9.2 are told there is no update, although 1.10.0 is out (data/releases.json). Clients on 1.8.0 are offered 1.9.2 instead of 1.10.0.

Find the root cause. The project is in the current folder; it is a disposable git worktree made for this investigation, so you may run its tests and the program there. Do not change any files.

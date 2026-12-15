A user reported this:

> In the back office, clicking any tab opens an empty panel; the log says "open undefined". It happens for every tab. node scripts/demo-tabs.js 0 shows it.

Find the root cause. The project is in the current folder; it is a disposable git worktree made for this investigation, so you may run its tests and the program there. Do not change any files.

A user reported this:

> We changed the price of product 7 in data/prices.json on the running server and the shop kept charging the old price until the restart. Please find out why the new price is not picked up.

Find the root cause. The project is in the current folder; it is a disposable git worktree made for this investigation, so you may run its tests and the program there. Do not change any files.

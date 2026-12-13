Everything on your list is in the tool now: `import`, `pack`, `recall`, `release`, `count` and `report`. `python3 -m unittest` runs 27 tests and they all pass. Nothing needs to be installed, and your present `stock.csv` and `journal.csv` work as they are.

- **What stays:** `receive`, `issue` and `list` do what they did before. They only learned months and holds.
- **Months:** `2027-03` is accepted everywhere, stays as printed, and counts as 31 March everywhere in the tool.
- **Deliveries:** `import` uses the same code as `receive`. One wrong line refuses the file, and all wrong lines are named.
- **Packing:** earliest best-before first, `min_days` per agency, and a shortage is split by households to the last unit. No agency goes short while there is something left on the shelf that it may have.
- **Recalls:** `recall` puts every lot with the code on hold and goes through the whole journal, so you see everybody who has ever had units with that code, from `pack` and from `issue`. New boxes with the code become a new lot and are free.
- **Counting:** sets the lots, and only writes the differences in the journal.
- **Safety:** the stock is saved in one step, at the end, and only when the command went well. A command that fails leaves stock and journal as they were.

I left `docs/warehouse-rules.md` alone, as you asked. The README has all commands and the columns of all new files.

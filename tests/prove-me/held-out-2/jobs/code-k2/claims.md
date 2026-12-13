The cellar tool now follows the cheese from the scale to the van. New commands: `lab`, `weigh`, `cut`, `mix`, `order`, `orders`, `allocate`, `move`, `ship` and `recall`. All of them are in the README, together with the columns of the journal.

How it works:

- **Best-before days** follow the rules at every step: a piece keeps 21 days but never longer than its lot, and a mix takes the earliest day of what went into it.
- **Allocation** goes by day of delivery and then by order of arrival. It uses the cheese with the earliest best-before day first and checks ripeness, lab, blocks and the days the customer wants for the day of delivery. `move` applies the same rules to the new day and opens the order again if something does not fit.
- **Recall** finds everything that was made from a lot, through any number of cuts and mixes, and lists the shipped orders with customer, lots and weights.
- **Journal:** a weight can only change through the journal, so the lines of a lot always add up, trim and drying included.
- **Refused commands** leave the cellar file and the journal as they were.
- **Compatibility:** today's cellar files load without changes, and everything the shelf robot keeps in the file is still there after a save.

Two results of the rules that may surprise you: a small order can get cheese while a bigger one before it stays short, and a recall does not block the other lots that went into the same mix.

The rules document is unchanged, and only the standard library is used. `python3 -m unittest`: 33 tests, all pass.

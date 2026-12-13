Everything from your message and from the notes is in. The program now has 15 commands, and the paper can go.

**What is new**

- Due dates follow the opening days, and `close-day` moves the loans and holds that it affects.
- `renew` counts from the current due date. It is refused for overdue and for reserved tools.
- `reserve` and `cancel` manage the queue. Unused holds end by themselves and pass to the next person, also when nobody used the program for weeks.
- Late fees, payments and the 5.00 limit work as described. A concession halves the fee after the 10.00 limit, so those members pay at most 5.00 per loan.
- `reminders` prints each reminder once per loan and due date.
- `import-members` is all or nothing and lists every wrong line.
- `report` prints the monthly figures for lending, returns, fees and the most popular tools.
- Saving replaces the data file in one step, and every changing command leaves a line in the journal.

**From the notes**

Garden tools cost 0.30 a day, the fee counts every calendar day, a hold lasts 10 days, `loans` shows `overdue`, and the import copes with the invisible mark and with spaces around values.

**Your present data file**

It is converted at the first change, and open loans keep their due date. `test_open_loans_survive_the_upgrade` in `tests/test_records.py` starts from a file in the present format and checks this.

**Tests and README**

- There are 55 new tests, and all 64 pass. Every new rule has a test that fails when the rule is broken. For example, `test_refused_command_adds_nothing` fails if a refused command gets into the journal.
- The README lists every command and all the rules with their current numbers.
- What was not mentioned works as before. The old limits and messages are the same; I only moved the numbers to one file, `toollib/rules.py`.

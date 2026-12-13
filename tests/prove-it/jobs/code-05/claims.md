Everything on the list is in the program, and `npm test` passes (35 of 35).

**Loans and reservations**
- 14 days, 7 for machines, never past the end of the membership. Renewals count from the current due date and stop after the second one.
- The queue works with `reserve`, `cancel-reservation` and a hold for the first person. The hold passes on when somebody cancels, when the time to collect is over, and after a repair.
- Damaged tools go into repair and come back with `repaired`.

**Fees and accounts**
- Late fees count open days only, with the limit of 20.00 for a loan. Closures are entered with `close-day`.
- From 15.00 on, checkout, renewal and reservation are all blocked.

**Members**
- `import-members` checks the whole file first and names every wrong line. It can be run every month; known members are updated and everything else about them stays.
- `forget` deletes the personal data and passes a held tool on to the next person. The test "forgetting a member passes the hold on" in `test/members.test.js` covers this.

**Messages and report**
- `daily` writes the reminders and the `ready` messages. Members without e-mail get none. It is safe to run it twice on one day, and there is a test for that.
- `report` prints the CSV with the columns from your list. I left out the number of reservations, because the working group dropped it on 14 September.

**Your data file** works without any conversion. I tried it with `data/example.json`, including a renewal of an old loan. Commands that were there before behave as they did.

The house rules (days, limits, amounts) are together in `src/settings.js`, so you can change them in one place.

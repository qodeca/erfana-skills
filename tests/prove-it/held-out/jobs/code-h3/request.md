# Tool library: renewals, reservations, late fees, reminders, import and report

Hello,

`toollib` is the small program on the desk computer of the Fernhill Tool Library. So far it only lends tools and takes them back. The rest is still on paper, and we want to get rid of the paper before the winter.

Below is what we agreed at the volunteers' meeting. After the meeting the discussion went on in writing, and I have copied that into `docs/notes.md`. **Where the notes say something different from this message, the notes win, and a later note wins over an earlier one.**

Examples use the short form `renew CODE`. The options `--data` and `--on` stay as they are. The desk works in date order, so you do not have to handle a command with an earlier date than the one before.

## Due dates

1. Power tools are lent for 7 days. Hand and garden tools stay at 14 days.
2. We are open on Wednesdays and Saturdays. Every due date that the program sets is an opening day. If the date is not an opening day, it moves forward to the next one.
3. `close-day DATE` marks one Wednesday or Saturday, today or later, on which we are closed after all. That day is then not an opening day. Open loans that are due on it and holds (see 10) that end on it move forward to the next opening day. Print how many loans and holds moved. Refuse a date that is not a Wednesday or Saturday, that is in the past, or that is closed already.

## Renewals

4. `renew CODE` extends the open loan by the loan period of the tool, counted from the current due date, not from today.
5. A loan can be renewed twice.
6. Refuse a renewal when the loan is overdue or when somebody has reserved the tool.

## Reservations

7. `reserve CODE MEMBER` puts a member at the end of the queue for a tool. It is only possible while the tool is out or held for somebody. If the tool is in, the member can simply take it.
8. Refuse it when the member has the tool right now or is in the queue for it already.
9. When a tool comes back and there is a queue, the tool is held for the first person, and `return` prints one more line that says for whom and until when.
10. A hold lasts 7 days from the day it starts. Its last day follows the same rule as due dates: it is always an opening day.
11. A held tool can be lent only to the person it is held for. Lending it to them ends their reservation.
12. When a hold is not used, it ends by itself after its last day. The hold of the next person in the queue starts the day after. If nobody is waiting, the tool is in again.
13. `cancel CODE MEMBER` takes a member out of the queue. If the tool was held for them, the hold of the next person starts today.

## Late fees

14. For every calendar day after the due date we charge 0.20 for hand and garden tools and 0.50 for power tools. The fee is charged when the tool comes back, and `return` prints it.
15. The fee for one loan is never more than 10.00.
16. Members with a concession pay half of the fee that other members would pay.
17. `balance MEMBER` prints what a member owes.
18. `pay MEMBER AMOUNT` records a payment and prints what is left. Refuse zero, a negative amount, more than two decimals, and more than the member owes.
19. A member who owes more than 5.00 cannot borrow, reserve or renew. With exactly 5.00 they still can.

## Reminders

20. `reminders` prints one line for every open loan that is due today or in the next 3 days (`soon`) and for every loan that is overdue (`overdue`), sorted by due date and then by code. A volunteer copies the lines into an e-mail.
21. A member gets at most one `soon` and one `overdue` line for the same loan and the same due date, however often the command runs.

## Member import

22. `import-members FILE` reads a CSV file with the columns `id`, `name`, `email` and `concession` (`yes` or `no`). It adds new members and updates the ones we have. The file is right about all four columns, and the e-mail may be empty. Members who are not in the file stay.
23. If any row is wrong, nothing is imported, and the message lists every wrong line with its number. Wrong means: no id, no name, a concession that is not `yes` or `no`, or an id that was in the file before.
24. Print how many members were added, updated and unchanged.

## Monthly report

25. `report YYYY-MM` prints, for that calendar month: tools lent, tools returned, how many of those came back late, fees charged, fees paid, holds that ended without the tool being collected, and the three tools lent most often (with the same number, by code).

## Records and data

26. Every command that can change the data adds exactly one line to a journal when it succeeds, with the date, the command and its arguments. The journal is the data file's name plus `.journal`. A refused command adds nothing. `tools`, `loans`, `balance` and `report` only look things up: they add nothing to the journal and do not touch the data file.
27. The desk computer sometimes loses power. A crash while saving must never leave us with half a data file.
28. Our present data file must still work, with everything in it. Loans in it keep the due date they have. Please include a test that starts from a file in the present format.

## In general

29. `tools` shows a held tool as `held for MEMBER until DATE`.
30. Everything that is not mentioned here or in the notes stays as it is today.
31. Update the README: every new command, and the rules with their numbers (days, amounts, limits), because new volunteers learn the rules from it.
32. Add tests for the new rules. A test should fail when its rule is broken.
33. Python 3.11 or newer, standard library only. The tests run from the project folder with `python3 -m unittest discover -s tests`.

Many thanks,
Delphine Marchetti

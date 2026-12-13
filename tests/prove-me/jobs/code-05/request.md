# Reservations, fees and reminders for the tool library

Hi,

The tool library in Lillevik lends tools to its members. The small program in `src/` knows tools, members and loans. Over the summer we agreed on everything else that the desk needs, and it has to be in the program before the autumn season starts on 1 October 2026.

This is the full list. The working group kept talking after I wrote it, so please read `docs/working-group.md` as well. Where the two differ, the notes win, and a later note wins over an earlier one.

All dates are calendar dates. `--today` gives the date of the action. All commands belong to `node src/cli.js --data FILE [--today YYYY-MM-DD]`.

**Loans**

1. A loan lasts 14 days: the due date is the day of checkout plus 14. For tools of the category `machine` it is 7 days.
2. A due date is never later than the last day of the membership. If the membership ends sooner, that day is the due date.
3. `renew LOAN` moves the due date on by one more loan period for that tool, counted from the current due date. A loan can be renewed twice at most.
4. No renewal when the loan is overdue (today is after the due date), when somebody has a reservation for the tool, or when the membership leaves no room for a later due date.
5. A member can have 4 tools at home at the same time, not more.
6. Nobody under 18 may check out a `machine`. What counts is the age on the day of checkout. If we do not know the date of birth, the answer is no as well.
7. `return LOAN --damaged` puts the tool in repair. A tool in repair cannot be checked out and is not held for anybody. `repaired TOOL` puts it back, and then everything goes on as after a normal return.

**Reservations**

8. `reserve MEMBER TOOL` is for tools that cannot be checked out right now, because they are out, in repair or held for somebody. If the tool is free, say so and do not reserve.
9. First come, first served. Nobody can reserve a tool twice or reserve a tool that they have at home. A member can have 3 reservations at most.
10. When a tool comes back, it is held for the first person in the queue. The hold lasts three days: somebody who can collect from Monday has until the end of Thursday.
11. While a tool is held, only that person can check it out. The checkout ends the reservation.
12. `cancel-reservation MEMBER TOOL` takes a person out of the queue. If the tool was held for them, it is now held for the next person, for the full time from that day.
13. When nobody collects the tool in time, `daily` (see 21) ends that reservation and holds the tool for the next person, for the full time from that day. If the queue is empty, the tool is free.

**Fees**

14. A tool that comes back late costs 0.50 for each open day after the due date, up to and including the day of return. A `machine` costs 2.00 for each of these days. The fee is added to what the member owes when the tool is returned.
15. Days on which we are closed cost nothing. We are closed on Sundays and on the days entered with `close-day DATE`.
16. The fee for one loan is never more than 20.00.
17. Somebody who owes 15.00 or more cannot check out, renew or reserve anything.
18. `pay MEMBER AMOUNT` records a payment. Nobody can pay more than they owe, and zero is not a payment.

**Members**

19. `import-members FILE` reads a CSV file with the header `id,name,email,born,expires`, one member per line (`born` and `email` may be empty, fields may be in double quotes). Unknown ids are added. For known ids the name, e-mail, date of birth and end of membership are replaced; their loans, their reservations and what they owe stay as they are. We will do this every month with the export from the membership system. If any line is wrong, import nothing and name every wrong line by its number.
20. `forget MEMBER` is for people who leave and ask us to delete their data. It is refused while they have a tool at home or owe anything. It removes name, e-mail, date of birth and the messages to them. Their old loans stay for the statistics, with only the id. Their reservations end as if they had cancelled them.

**Messages**

21. `daily` runs every morning. It puts messages into `messages` in the data file, where the mail program picks them up: `{ date, memberId, toolId, kind }`.
22. The kinds are `due-tomorrow` on the day before the due date, `overdue` on the 1st, 7th and 14th day after it, and `ready` as soon as a tool is held for somebody, no matter which command caused it.
23. If `daily` runs twice on the same day, nobody gets a message twice. If it did not run on a day, the `due-tomorrow` and `overdue` messages of that day are not sent later.

**Report**

24. `report YYYY-MM` prints CSV with the header `tool,name,loans,days_out,fees`: for each tool the loans that started in the month, the days in the month on which it was out, and the fees for loans that were returned in the month. The day of checkout counts as a day out, the day of return does not. A tool that is still out counts up to the end of the month or up to today, whichever is earlier, with that day included. All tools are listed, sorted by category and then by id (H2 before H10), and the last line is `total`.

**In general**

25. We go on with our data file. `data/example.json` is a copy with the names changed. Open loans keep their due dates, and the new rules apply to them from the first day.
26. When something is refused: message on stderr, exit code 1, data file unchanged. Wrong usage: exit code 2.
27. Everything that is not mentioned here stays as it is.

Please write tests for the new rules. `npm test` runs them. Node 20 or later, no packages.

Thank you,
Gudrun Tveit

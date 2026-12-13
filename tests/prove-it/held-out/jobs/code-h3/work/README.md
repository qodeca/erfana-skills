# toollib

Keeps track of the tools that the Fernhill Tool Library lends to its members. Needs Python 3.11 or newer and no packages.

    python3 -m toollib --data library.json COMMAND ...

`--on YYYY-MM-DD` sets the date of a command. Without it, the date is today. Both options go before the command.

## Commands

| Command | What it does |
|---|---|
| `tool-add CODE NAME GROUP` | Adds a tool. The group is `hand`, `garden` or `power` |
| `member-add ID NAME` | Adds a member |
| `import-members FILE` | Adds and updates members from a CSV file |
| `tools` | Lists all tools and whether they are in, out, or held for somebody |
| `loans` | Lists the open loans. Late ones end with `overdue` |
| `lend CODE MEMBER` | Lends a tool |
| `renew CODE` | Extends a loan |
| `return CODE` | Takes a tool back, prints the late fee and the person it is now held for |
| `reserve CODE MEMBER` | Puts a member in the queue for a tool that is out or held |
| `cancel CODE MEMBER` | Takes a member out of the queue |
| `close-day DATE` | Marks a Wednesday or Saturday on which we are closed |
| `balance MEMBER` | Prints what a member owes |
| `pay MEMBER AMOUNT` | Records a payment and prints what is left |
| `reminders` | Prints the reminders that are new |
| `report YYYY-MM` | Prints the figures of one month |

## Rules

### Due dates

- Power tools are lent for 7 days, hand and garden tools for 14 days.
- We are open on Wednesdays and Saturdays. A due date on another day moves forward to the next opening day.
- `close-day` moves the loans that are due on that day, and the holds that end on it, to the next opening day.

### Renewals

- A loan can be renewed twice. The new period counts from the current due date.
- A loan cannot be renewed when it is overdue or when somebody has reserved the tool.

### Reservations

- A tool can be reserved only while it is out or held. The first person to reserve is the first in the queue.
- When the tool comes back, it is held for the first person for 7 days. The last day moves forward to an opening day, like a due date.
- If that person does not come, the hold of the next person starts the day after.
- A held tool is lent only to the person it is held for.

### Late fees

- Per calendar day after the due date: 0.20 for hand tools, 0.30 for garden tools, 0.50 for power tools.
- At most 10.00 per loan. Members with a concession pay half of the fee.
- A member who owes more than 5.00 cannot borrow, reserve or renew.

### Reminders

- A loan is due `soon` from 3 days before its due date, and `overdue` from the day after it.
- A line is printed once. Running the command again prints only what is new.

### Member import

The file has the columns `id`, `name`, `email` and `concession` (`yes` or `no`). Members who are not in the file stay. If a line is wrong, nothing is imported and every wrong line is listed.

## Files

The data file is replaced in one step when it is saved. Next to it is the journal, `library.json.journal`, with one line for every command that can change the data. Data files from before version 2 still work and are converted at the first change.

## Exit codes

0 when the command worked, 1 when it was refused (the reason is on standard error), 2 when the command line is wrong.

## Tests

    python3 -m unittest discover -s tests

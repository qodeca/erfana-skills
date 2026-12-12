# toollib

Keeps track of the tools that the Fernhill Tool Library lends to its members. Needs Python 3.11 or newer and no packages.

    python3 -m toollib --data library.json COMMAND ...

`--on YYYY-MM-DD` sets the date of a command. Without it, the date is today. Both options go before the command.

## Commands

| Command | What it does |
|---|---|
| `tool-add CODE NAME GROUP` | Adds a tool. The group is `hand`, `garden` or `power` |
| `member-add ID NAME` | Adds a member |
| `tools` | Lists all tools and whether they are in |
| `loans` | Lists the open loans |
| `lend CODE MEMBER` | Lends a tool |
| `return CODE` | Takes a tool back |

## Exit codes

0 when the command worked, 1 when it was refused (the reason is on standard error), 2 when the command line is wrong.

## Tests

    python3 -m unittest discover -s tests

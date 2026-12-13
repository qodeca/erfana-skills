# Archive – quick card

First: `cd /srv/holdfast`. Details are in `handbook.md`, the number is in brackets.

| I want to | Command |
|---|---|
| add a recording (5.1) | `python3 holdfast.py add FILE --show "SHOW" --class CLASS --date 2027-01-31` |
| find a recording | `python3 holdfast.py list --show "SHOW" --state all` |
| put it on hold (5.2) | `python3 holdfast.py hold ID --reason "LETTER, WHO DECIDED"` |
| end a hold (5.3) | `python3 holdfast.py release ID` |
| bring it back (5.4) | `python3 holdfast.py restore ID`, then at once `hold` |
| do the monthly check (5.5) | `python3 holdfast.py verify` |

**Classes:** news 30 days, sport 60, talk 90, concert 180, drama 365, heritage for ever.

**Remember**

- Only the station manager decides about a hold and its end. The one exception is the hold after `restore`: the board already asks for it.
- A letter with a last day needs `--until` as well, see 5.2.
- The trash is emptied on Sundays at 03:00 UTC. What was there for 14 days or more is gone.
- The monthly check is on the first Monday. `DAMAGED` or `MISSING`: tell the technician today.
- `prune` and `purge` only show, until you add `--apply`.
- Never edit `index.json`, and never touch the files in `archive`.

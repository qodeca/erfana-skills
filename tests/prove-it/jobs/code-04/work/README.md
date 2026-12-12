# backups

Tools for the nightly database backups at Fennimore Labs.

## File names

A backup is named `DATABASE-YYYYMMDD-HHMM.dump`. The time is in UTC. `backups/naming.py` builds the names.

## Removing old backups

`python3 -m backups.prune FOLDER` shows which backups would go. Nothing is deleted until you add `--apply`.

For each database it keeps:

| Rule | Keeps |
|---|---|
| `daily` | every backup from today and the 6 days before |
| `weekly` | the newest backup of each ISO week, for this week and the 7 before |
| `monthly` | the newest backup of each month, for this month and the 11 before |
| `newest` | the newest backup, however old |
| `future` | backups dated after today, with a warning; the other rules ignore them |

The age comes from the file name, not from the modification time. Other files, subfolders and links are skipped. `--today YYYY-MM-DD` shows the plan for another day; the default is today in UTC.

| Exit code | Meaning |
|---|---|
| 0 | done |
| 1 | at least one file could not be deleted |
| 2 | the folder does not exist or cannot be read, or an argument is wrong |

## Tests

`python3 -m unittest discover -s tests`

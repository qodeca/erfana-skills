# Clean up old database backups

Hi,

Our nightly job at Fennimore Labs writes database dumps into one folder, and the disk is nearly full. Please add a command to the existing `backups` package that removes the ones we no longer need:

```
python3 -m backups.prune FOLDER [--today YYYY-MM-DD] [--apply]
```

`backups/naming.py` builds the file names. Each name carries the database name and the UTC time of the backup. The age of a backup comes from its name, never from the file's modification time, because the files were copied to a new disk last year.

**What to keep.** Decide for each database on its own:

1. every backup from today and the 6 calendar days before today;
2. the newest backup of each ISO week (Monday to Sunday), for the current week and the 7 weeks before it;
3. the newest backup of each calendar month, for the current month and the 11 months before it;
4. the newest backup of the database, however old it is.

Anything that none of these rules keeps is deleted. One backup may be kept by several rules. "Newest" is decided over all backups in the folder that are dated today or earlier, also those another rule keeps.

A backup dated after today means that a server clock is wrong. Keep it, print a warning to stderr, and otherwise act as if it were not there, so that it does not push out a good backup.

**What not to touch.** Anything that is not a regular file with a name that `naming.py` could have produced: other files, subfolders, links. An impossible date such as 31 February also counts as another file. Say how many entries were skipped.

**Safety.**

- Without `--apply` the command only shows what it would do.
- With `--apply` it deletes. If a file cannot be deleted, print the reason to stderr, carry on with the rest and exit with code 1.
- `--today` is for tests and for checking a plan in advance; the default is today's date in UTC.
- If the folder does not exist or an argument is wrong, exit with code 2.

**Output** on stdout, one line per backup sorted by file name: `keep` or `delete`, the file name, and for kept files the rules that keep it, from `daily`, `weekly`, `monthly`, `newest` and `future`. Then one last line with the numbers of kept, deleted and skipped entries. In a run without `--apply`, word it so that nobody thinks the files are gone.

Please add tests (`python3 -m unittest discover -s tests`, standard library only, Python 3.10 or later) and a short section in the README.

Cheers,
Ottoline

# backups

Tools for the nightly database backups at Fennimore Labs.

## File names

A backup is named `DATABASE-YYYYMMDD-HHMM.dump`. The time is in UTC. `backups/naming.py` builds the names.

## Tests

`python3 -m unittest discover -s tests`

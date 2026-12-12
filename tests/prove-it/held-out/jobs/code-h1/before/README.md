# coldlog

Reads temperature logs from trailer sensors. Needs Python 3.11 or newer and no packages.

## Log files

A log file is CSV with the columns `time`, `sensor` and `celsius`:

    time,sensor,celsius
    2026-03-04T10:00:00Z,front,4.1
    2026-03-04T11:05:00+01:00,rear,4.6

Every time needs a `Z` or an offset.

## Commands

### summary

    python3 -m coldlog summary FILE

Prints one CSV line per sensor with the number of readings and the lowest, highest and mean temperature. Exit code 0, or 2 when the file is bad.

## Tests

    python3 -m unittest discover -s tests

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

### excursions

    python3 -m coldlog excursions FILE --low 2 --high 8 --grace 10

Prints one CSV line per period in which a sensor was out of range:

    sensor,start,end,minutes,peak
    rear,2026-03-04T10:05:00Z,2026-03-04T10:25:00Z,20,9.4

- `--low` and `--high` are the allowed range in degrees Celsius. Both limits are in range. Negative values work.
- `--grace` is whole minutes. Shorter excursions are left out.
- An excursion ends at the next reading back in range, or at the last reading if there is none.
- More than 30 minutes without a reading ends an excursion at the last reading before the hole.
- `peak` is the temperature furthest outside the range.
- Times are UTC. The lines are sorted by start, then by sensor.

Exit codes:

| Code | Meaning |
|---|---|
| 0 | Nothing to report |
| 1 | The options or the file are bad, see standard error |
| 2 | At least one excursion was reported |

## Tests

    python3 -m unittest discover -s tests

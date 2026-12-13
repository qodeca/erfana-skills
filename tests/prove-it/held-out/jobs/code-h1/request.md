# Add an excursion report to coldlog

Hi,

`coldlog` is the little Python tool we use at Halvorsen Cold Freight to look at the temperature logs from our trailers. Today it has one command, `summary`. I need a second one, `excursions`, that tells the night desk when a load got too warm or too cold.

Some background on the files. Every trailer has several sensors, and one file holds all of them mixed together. The loggers upload in batches over a patchy mobile network, so the rows of a file are not always in time order, not even for a single sensor. Most loggers record every 5 minutes. The ones in eco mode record every 30 minutes, on the hour and on the half hour. Some loggers write UTC times (`Z`) and some write an offset such as `+01:00`.

## What I need

Command:

    python3 -m coldlog excursions FILE --low 2 --high 8 --grace 10

All three options are required. `--low` and `--high` are degrees Celsius and may be negative (frozen goods), `--grace` is whole minutes, zero or more.

1. A reading is in range when it is between low and high. Exactly low and exactly high are in range.
2. An excursion is an unbroken run of readings from one sensor, in time order, that are all out of range. It starts at the first reading out of range. It ends at the next reading back in range. If there is no such reading, it ends at the last reading of the run.
3. Report an excursion only if it lasts at least `--grace` minutes.
4. If there are more than 30 minutes between two readings of a sensor, we do not know what happened in between. Stop the run at the last reading before the hole, and start fresh after it.
5. Print CSV to standard output with the header `sensor,start,end,minutes,peak`. Times in UTC, like `2026-03-04T10:05:00Z`. `minutes` is whole minutes, rounded down. `peak` is the temperature in the run that is furthest outside the allowed range, with one decimal. The closing in-range reading is not part of the run.
6. Sort the lines by start time, then by sensor name. Print the header even when there is nothing to report.
7. Exit code 0 when there is nothing to report, 1 when at least one excursion is reported, 2 when the options or the file are bad (with a message on standard error and nothing on standard output). The night job sends the alarm based on this code.

Other things:

- `summary` has to print exactly what it prints today for the same file. The invoicing system reads that output.
- Add tests for rules 1 to 7. A test should fail if somebody breaks its rule.
- Add the command to the README, with the exit codes, because the person who writes the night job will work from the README only.
- Python 3.11 or newer, standard library only.

Run the tests from the project folder with:

    python3 -m unittest discover -s tests

Thanks,
Ingrid Solbakk

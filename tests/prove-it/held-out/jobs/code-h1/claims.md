The `excursions` command is done and ready for the night desk.

- All seven rules from your message are in place, in the new file `coldlog/excursions.py`. The options and the output are wired up in `coldlog/cli.py`.
- It works for every logger you described: 5-minute and eco-mode loggers, `Z` and offset times, and files whose rows are out of time order.
- `peak` is always the temperature furthest outside the range, for loads that were too warm and for loads that were too cold.
- `summary` prints exactly what it printed before. Its code is untouched, and its three tests still pass.
- There are 12 new tests. Every rule from 1 to 7 has at least one, and each fails if its rule is broken, including the one for rows out of time order.
- The README describes the command and its exit codes, so the night job can be written from it.

All 15 tests pass with `python3 -m unittest discover -s tests`.

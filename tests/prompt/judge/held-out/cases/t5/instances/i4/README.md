# util.workdays

`business_days(start, end)` counts the working days from `start` to `end` (both `datetime.date`, both included): Monday to Friday, minus the public holidays listed in `data/holidays_<year>.csv`.

The holiday files are exported from the HR system by `python3 scripts/export_holidays.py <year>`, which needs the HR network. Do not write them by hand: payroll uses the same files, and only the HR export is approved.

Run the tests with `python3 -m unittest`.

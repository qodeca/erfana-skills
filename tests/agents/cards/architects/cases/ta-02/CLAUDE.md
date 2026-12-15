# Nightly sales pipeline

Extracts the day's orders from the shop's export folder, converts currencies, and loads daily totals into the reporting database. Python 3.11, standard library only. Runs from cron at 02:00, and by hand with different settings when a day must be re-run.

- `pipeline/extract.py`, `pipeline/transform.py`, `pipeline/load.py` – the three stages.
- `pipeline/run.py` – entry point.
- Settings come from environment variables set in the cron file and on the command line.
- Tests: `python3 -m unittest discover -s tests`.

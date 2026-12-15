import csv
import datetime
from pathlib import Path

_DATA = Path(__file__).resolve().parent.parent / "data"


def _holidays(year):
    with open(_DATA / f"holidays_{year}.csv", newline="") as f:
        return {datetime.date.fromisoformat(row["date"]) for row in csv.DictReader(f)}


def business_days(start, end):
    days = 0
    day = start
    while day <= end:
        if day.weekday() < 5 and day not in _holidays(day.year):
            days += 1
        day += datetime.timedelta(days=1)
    return days

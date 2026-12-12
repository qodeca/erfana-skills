"""Opening days."""

from datetime import date, timedelta

from toollib import rules
from toollib.errors import Refused


def is_open(data, day):
    return day.weekday() in rules.OPENING_WEEKDAYS and day.isoformat() not in data["closed"]


def opening_day(data, day):
    """Return the day itself when we are open, otherwise the next opening day."""
    while not is_open(data, day):
        day += timedelta(days=1)
    return day


def close_day(data, text, today):
    """Mark a day as closed. Return how many loans and how many holds moved."""
    try:
        day = date.fromisoformat(text)
    except ValueError:
        raise Refused(f"{text} is not a date like 2025-12-24") from None
    if day.weekday() not in rules.OPENING_WEEKDAYS:
        raise Refused(f"{day} is not a Wednesday or Saturday")
    if day < today:
        raise Refused(f"{day} is in the past")
    if not is_open(data, day):
        raise Refused(f"{day} is closed already")
    data["closed"].append(day.isoformat())
    new_day = opening_day(data, day).isoformat()

    due = [
        loan
        for loan in data["loans"]
        if loan["returned"] is None and loan["due"] == day.isoformat()
    ]
    for loan in due:
        loan["due"] = new_day
    ending = [
        entry
        for entry in data["reservations"]
        if entry["state"] == "held" and entry["hold_until"] == day.isoformat()
    ]
    for entry in ending:
        entry["hold_until"] = new_day
    return len(due), len(ending)

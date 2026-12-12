"""Decides which backups to keep. Knows nothing about files."""

from collections import defaultdict
from datetime import timedelta

DAYS = 7
WEEKS = 8
MONTHS = 12

RULES = ("daily", "weekly", "monthly", "newest", "future")


def _monday(day):
    return day - timedelta(days=day.weekday())


def _month_number(day):
    return day.year * 12 + day.month


def _reasons_for_one_database(times, today):
    """Return {time: set of rules} for the backups of one database."""
    reasons = {when: set() for when in times}
    past = []
    for when in sorted(times):
        if when.date() > today:
            reasons[when].add("future")
        else:
            past.append(when)

    # Going from old to new, the last one to enter a slot is the newest.
    weeks, months = {}, {}
    for when in past:
        day = when.date()
        if (today - day).days < DAYS:
            reasons[when].add("daily")
        if (_monday(today) - _monday(day)).days // 7 < WEEKS:
            weeks[_monday(day)] = when
        if _month_number(today) - _month_number(day) < MONTHS:
            months[_month_number(day)] = when

    for when in weeks.values():
        reasons[when].add("weekly")
    for when in months.values():
        reasons[when].add("monthly")
    if past:
        reasons[past[-1]].add("newest")
    return reasons


def plan(backups, today):
    """Return {(database, time): list of rules that keep it}.

    An empty list means that the backup can go.
    """
    by_database = defaultdict(list)
    for database, when in backups:
        by_database[database].append(when)

    result = {}
    for database, times in by_database.items():
        for when, reasons in _reasons_for_one_database(times, today).items():
            result[database, when] = [rule for rule in RULES if rule in reasons]
    return result

"""Reads the shift list, which is typed by hand, and finds the mistakes in it."""

import csv
import re
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta

FIELDS = ("date", "start", "end", "employee", "site")


class Mistakes(Exception):
    """The shift list cannot be used. Holds (line number, text) pairs."""

    def __init__(self, found):
        super().__init__(f"{len(found)} mistakes")
        self.found = sorted(found)


@dataclass(frozen=True)
class Shift:
    employee: str
    site: str
    begin: datetime
    finish: datetime
    line: int = 0

    @property
    def day(self):
        """The day that the shift belongs to."""
        return self.begin.date()

    @property
    def month(self):
        return f"{self.day:%Y-%m}"

    @property
    def sunday(self):
        """The last day of the week that the shift belongs to."""
        return self.day + timedelta(days=6 - self.day.weekday())


def _day(text):
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", text):
        raise ValueError(f"cannot read the date {text!r}")
    try:
        return date.fromisoformat(text)
    except ValueError:
        raise ValueError(f"cannot read the date {text!r}") from None


def _time(text):
    if not re.fullmatch(r"([01][0-9]|2[0-3]):[0-5][0-9]", text):
        raise ValueError(f"cannot read the time {text!r}")
    return time.fromisoformat(text)


def make_shift(day, start, end, employee, site, line=0):
    """Build a shift from texts. An end before the start is on the next day."""
    begin = datetime.combine(_day(day), _time(start))
    finish = datetime.combine(begin.date(), _time(end))
    if finish == begin:
        raise ValueError("start and end are the same")
    if finish < begin:
        finish += timedelta(days=1)
    return Shift(employee, site, begin, finish, line)


def _read_row(row, line, tables):
    values = [(row.get(name) or "").strip() for name in FIELDS]
    missing = [name for name, value in zip(FIELDS, values) if not value]
    if missing:
        raise ValueError(f"missing: {', '.join(missing)}")
    shift = make_shift(*values, line=line)
    employee = tables.employees.get(shift.employee)
    if employee is None:
        raise ValueError(f"unknown employee {shift.employee}")
    if shift.site not in tables.sites:
        raise ValueError(f"unknown site {shift.site}")
    if not employee.employed_on(shift.day):
        raise ValueError(f"{shift.employee} was not employed on {shift.day}")
    return shift


def find_overlaps(shifts):
    """Return a mistake for each shift that starts before an earlier one ends."""
    by_day = {}
    for shift in shifts:
        by_day.setdefault((shift.employee, shift.day), []).append(shift)

    found = []
    for group in by_day.values():
        group.sort(key=lambda shift: (shift.begin, shift.line))
        longest = group[0]
        for shift in group[1:]:
            if shift.begin < longest.finish:
                found.append((shift.line, f"{shift.employee} overlaps with line {longest.line}"))
            if shift.finish > longest.finish:
                longest = shift
    return found


def load_shifts(path, tables):
    """Return all shifts in order of time, or raise Mistakes."""
    shifts, found = [], []
    with open(path, newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            try:
                shifts.append(_read_row(row, reader.line_num, tables))
            except ValueError as error:
                found.append((reader.line_num, str(error)))
    found += find_overlaps(shifts)
    if found:
        raise Mistakes(found)
    return sorted(shifts, key=lambda shift: (shift.begin, shift.employee))

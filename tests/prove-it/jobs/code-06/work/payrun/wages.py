"""Turns shifts into the lines of a payslip."""

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import timedelta
from fractions import Fraction

from .hours import paid, supplements, worked
from .money import to_cents

WEEK = 40 * 60  # minutes after which overtime starts

# Kind of pay, share of the rate, text on the payslip; in the order of the payslip.
KINDS = {
    "basic": (Fraction(1), "Basic pay"),
    "night": (Fraction(1, 4), "Night 25%"),
    "sunday": (Fraction(1, 2), "Sunday 50%"),
    "holiday": (Fraction(1), "Holiday 100%"),
    "overtime": (Fraction(1, 4), "Overtime 25%"),
}


@dataclass(frozen=True)
class Line:
    text: str
    exact: Fraction
    minutes: int = 0
    rate: object = None

    @property
    def amount(self):
        return to_cents(self.exact)


@dataclass
class Wage:
    """What one employee earned in a month. Amounts are in cents."""

    employee: object
    shifts: int
    lines: list = field(default_factory=list)
    deducted: int = 0
    carried: int = 0

    @property
    def gross(self):
        return to_cents(sum(line.exact for line in self.lines))

    @property
    def payout(self):
        return self.gross - self.deducted


def overtime_by_sunday(shifts):
    """Return {Sunday: minutes above 40 hours} for the shifts of one employee."""
    weeks = defaultdict(int)
    for shift in shifts:
        weeks[shift.sunday] += worked(shift)
    return {sunday: total - WEEK for sunday, total in weeks.items() if total > WEEK}


def wage_lines(employee, shifts, month, tables):
    """Return the payslip lines of one employee for the month."""
    minutes = defaultdict(int)  # (kind, rate) -> minutes
    allowance = 0
    for shift in shifts:
        rate = tables.rate(employee.id, shift.day)
        minutes["basic", rate] += paid(shift)
        for kind, length in supplements(shift, tables.holidays).items():
            minutes[kind, rate] += length
        allowance += tables.sites[shift.site].allowance

    for sunday, extra in overtime_by_sunday(shifts).items():
        if f"{sunday:%Y-%m}" == month:
            minutes["overtime", tables.rate(employee.id, sunday)] += extra

    lines = []
    for kind, (share, text) in KINDS.items():
        for (other, rate), total in sorted(minutes.items()):
            if other == kind and total:
                exact = Fraction(total, 60) * Fraction(rate) * share
                lines.append(Line(text, exact, total, rate))
    if allowance:
        lines.append(Line("Site allowance", Fraction(allowance, 100)))
    return lines


def month_wages(shifts, month, tables):
    """Return the wages of everybody who earned something, sorted by id."""
    by_employee = defaultdict(list)
    for shift in shifts:
        if shift.month == month:
            by_employee[shift.employee].append(shift)

    wages = []
    for id_, own in sorted(by_employee.items()):
        employee = tables.employees[id_]
        wages.append(Wage(employee, len(own), wage_lines(employee, own, month, tables)))
    return wages


def deduct_advances(wages, month, tables, carried):
    """Take the advances off and return {employee: cents} for the next month."""
    due = dict(carried)
    for (employee, advance_month), cents in tables.advances.items():
        if advance_month == month:
            due[employee] = due.get(employee, 0) + cents

    for wage in wages:
        wage.deducted = min(due.get(wage.employee.id, 0), wage.gross)
        wage.carried = due.pop(wage.employee.id, 0) - wage.deducted
        if wage.carried:
            due[wage.employee.id] = wage.carried
    return due

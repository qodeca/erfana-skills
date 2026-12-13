"""Reminder lines for loans that are due soon or overdue."""

from datetime import date, timedelta

from toollib import rules
from toollib.catalogue import find_member, find_tool
from toollib.loans import is_overdue, open_loans


def reminder_kind(loan, today):
    """Return "overdue", "soon", or None when there is nothing to say yet."""
    if is_overdue(loan, today):
        return "overdue"
    if date.fromisoformat(loan["due"]) <= today + timedelta(days=rules.SOON_DAYS):
        return "soon"
    return None


def new_reminders(data, today):
    """Return (loan, tool, member, kind) for each new reminder and remember it."""
    found = []
    for loan in sorted(open_loans(data), key=lambda loan: (loan["due"], loan["code"])):
        kind = reminder_kind(loan, today)
        if kind is None or kind in loan["reminded"]:
            continue
        loan["reminded"].append(kind)
        tool = find_tool(data, loan["code"])
        found.append((loan, tool, find_member(data, loan["member"]), kind))
    return found

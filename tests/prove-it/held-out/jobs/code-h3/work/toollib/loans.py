"""Lending, renewing and taking back. Dates are kept as YYYY-MM-DD text."""

from datetime import date, timedelta

from toollib import rules
from toollib.catalogue import find_member, find_tool
from toollib.errors import Refused
from toollib.fees import charge_late_fee, check_debt
from toollib.opening import opening_day
from toollib.reservations import current_hold, hold_for_next, queue


def open_loans(data):
    return [loan for loan in data["loans"] if loan["returned"] is None]


def open_loan(data, code):
    """Return the open loan of a tool, or None."""
    return next((loan for loan in open_loans(data) if loan["code"] == code), None)


def is_overdue(loan, today):
    return date.fromisoformat(loan["due"]) < today


def lend(data, code, member_id, today):
    """Lend a tool and return the new loan."""
    tool = find_tool(data, code)
    find_member(data, member_id)
    if open_loan(data, code):
        raise Refused(f"{code} is out")
    hold = current_hold(data, code)
    if hold and hold["member"] != member_id:
        raise Refused(f"{code} is held for {hold['member']} until {hold['hold_until']}")
    if sum(loan["member"] == member_id for loan in open_loans(data)) >= rules.MAX_LOANS:
        raise Refused(f"{member_id} has {rules.MAX_LOANS} tools already")
    check_debt(data, member_id)
    if hold:
        hold["state"] = "collected"
    due = opening_day(data, today + timedelta(days=rules.LOAN_DAYS[tool["group"]]))
    loan = {
        "code": code,
        "member": member_id,
        "lent": today.isoformat(),
        "due": due.isoformat(),
        "returned": None,
        "renewals": 0,
        "reminded": [],
    }
    data["loans"].append(loan)
    return loan


def renew(data, code, today):
    """Extend the open loan of a tool and return it."""
    tool = find_tool(data, code)
    loan = open_loan(data, code)
    if loan is None:
        raise Refused(f"{code} is not out")
    if is_overdue(loan, today):
        raise Refused(f"{code} is overdue since {loan['due']}")
    if loan["renewals"] >= rules.MAX_RENEWALS:
        raise Refused(f"{code} has been renewed {rules.MAX_RENEWALS} times already")
    if queue(data, code):
        raise Refused(f"{code} is reserved by {queue(data, code)[0]['member']}")
    check_debt(data, loan["member"])
    # Loans run for whole weeks, so the new date is the same weekday as the old one.
    due = date.fromisoformat(loan["due"]) + timedelta(days=rules.LOAN_DAYS[tool["group"]])
    loan["due"] = due.isoformat()
    loan["renewals"] += 1
    return loan


def give_back(data, code, today):
    """Close the open loan of a tool. Return (loan, fee in cents, new hold)."""
    find_tool(data, code)
    loan = open_loan(data, code)
    if loan is None:
        raise Refused(f"{code} is not out")
    loan["returned"] = today.isoformat()
    fee = charge_late_fee(data, loan, today)
    return loan, fee, hold_for_next(data, code, today)

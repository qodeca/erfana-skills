"""Lending tools and taking them back. Dates are kept as YYYY-MM-DD text."""

from datetime import timedelta

from toollib.catalogue import find_member, find_tool
from toollib.errors import Refused

LOAN_DAYS = 14
MAX_LOANS = 5


def open_loans(data):
    return [loan for loan in data["loans"] if loan["returned"] is None]


def open_loan(data, code):
    """Return the open loan of a tool, or None."""
    return next((loan for loan in open_loans(data) if loan["code"] == code), None)


def lend(data, code, member_id, today):
    """Lend a tool and return the new loan."""
    find_tool(data, code)
    find_member(data, member_id)
    if open_loan(data, code):
        raise Refused(f"{code} is out")
    if sum(loan["member"] == member_id for loan in open_loans(data)) >= MAX_LOANS:
        raise Refused(f"{member_id} has {MAX_LOANS} tools already")
    loan = {
        "code": code,
        "member": member_id,
        "lent": today.isoformat(),
        "due": (today + timedelta(days=LOAN_DAYS)).isoformat(),
        "returned": None,
    }
    data["loans"].append(loan)
    return loan


def give_back(data, code, today):
    """Close the open loan of a tool and return it."""
    find_tool(data, code)
    loan = open_loan(data, code)
    if loan is None:
        raise Refused(f"{code} is not out")
    loan["returned"] = today.isoformat()
    return loan

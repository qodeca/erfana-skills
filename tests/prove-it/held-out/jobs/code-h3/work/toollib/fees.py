"""Late fees, payments and what a member owes."""

from datetime import date

from toollib import rules
from toollib.catalogue import find_member, find_tool
from toollib.errors import Refused
from toollib.money import parse_amount, show


def late_fee(group, days_late, concession):
    """Return the fee in cents for a loan that came back days_late days late."""
    fee = min(max(days_late, 0) * rules.FEE_PER_DAY[group], rules.MAX_FEE)
    # All daily fees are an even number of cents, so half is a whole number too.
    return fee // 2 if concession else fee


def charge_late_fee(data, loan, today):
    """Charge the fee for a loan that comes back today. Return the cents."""
    days_late = (today - date.fromisoformat(loan["due"])).days
    group = find_tool(data, loan["code"])["group"]
    concession = find_member(data, loan["member"])["concession"]
    cents = late_fee(group, days_late, concession)
    if cents > 0:
        data["charges"].append(
            {
                "member": loan["member"],
                "code": loan["code"],
                "date": today.isoformat(),
                "cents": cents,
            }
        )
    return cents


def balance(data, member_id):
    """Return what a member owes, in cents."""
    find_member(data, member_id)
    charged = sum(entry["cents"] for entry in data["charges"] if entry["member"] == member_id)
    paid = sum(entry["cents"] for entry in data["payments"] if entry["member"] == member_id)
    return charged - paid


def pay(data, member_id, text, today):
    """Record a payment and return what is left, in cents."""
    owed = balance(data, member_id)
    cents = parse_amount(text)
    if cents > owed:
        raise Refused(f"{member_id} owes only {show(owed)}")
    data["payments"].append({"member": member_id, "date": today.isoformat(), "cents": cents})
    return owed - cents


def check_debt(data, member_id):
    """Refuse when a member owes too much to borrow, reserve or renew."""
    owed = balance(data, member_id)
    if owed > rules.MAX_DEBT:
        raise Refused(f"{member_id} owes {show(owed)} and has to pay first")

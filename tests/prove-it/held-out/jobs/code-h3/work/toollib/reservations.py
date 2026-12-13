"""The queue for a tool, and holding a returned tool for the first in it.

A reservation is "waiting", then "held", and ends as "collected", "cancelled"
or "expired". Ended reservations stay in the data.
"""

from datetime import date, timedelta

from toollib import rules
from toollib.catalogue import find_member, find_tool
from toollib.errors import Refused
from toollib.fees import check_debt
from toollib.opening import opening_day

ACTIVE = ("waiting", "held")


def queue(data, code):
    """Return the active reservations of a tool, first in line first."""
    return [
        entry
        for entry in data["reservations"]
        if entry["code"] == code and entry["state"] in ACTIVE
    ]


def current_hold(data, code):
    """Return the reservation that a tool is held for, or None."""
    return next((entry for entry in queue(data, code) if entry["state"] == "held"), None)


def hold_for_next(data, code, start):
    """Hold a tool for the first person who waits. Return the entry or None."""
    waiting = [entry for entry in queue(data, code) if entry["state"] == "waiting"]
    if not waiting:
        return None
    last_day = opening_day(data, start + timedelta(days=rules.HOLD_DAYS))
    waiting[0]["state"] = "held"
    waiting[0]["hold_until"] = last_day.isoformat()
    return waiting[0]


def end_unused_holds(data, today):
    """End every hold whose last day is over and pass the tool on.

    This runs before every command, so a hold ends on time even when nobody
    used the program for weeks and several people in the queue had their turn.
    """
    for tool in data["tools"]:
        hold = current_hold(data, tool["code"])
        while hold and date.fromisoformat(hold["hold_until"]) < today:
            hold["state"] = "expired"
            next_day = date.fromisoformat(hold["hold_until"]) + timedelta(days=1)
            hold = hold_for_next(data, tool["code"], next_day)


def reserve(data, code, member_id, loan):
    """Put a member in the queue. Loan is the open loan of the tool or None."""
    find_tool(data, code)
    find_member(data, member_id)
    if loan is None and current_hold(data, code) is None:
        raise Refused(f"{code} is in, so it can be lent right away")
    if loan and loan["member"] == member_id:
        raise Refused(f"{member_id} has {code} now")
    if any(entry["member"] == member_id for entry in queue(data, code)):
        raise Refused(f"{member_id} is in the queue for {code} already")
    check_debt(data, member_id)
    data["reservations"].append(
        {"code": code, "member": member_id, "state": "waiting", "hold_until": None}
    )
    return len(queue(data, code))


def cancel(data, code, member_id, today):
    """Take a member out of the queue. Return the new hold, if there is one."""
    find_tool(data, code)
    find_member(data, member_id)
    for entry in queue(data, code):
        if entry["member"] == member_id:
            was_held = entry["state"] == "held"
            entry["state"] = "cancelled"
            return hold_for_next(data, code, today) if was_held else None
    raise Refused(f"{member_id} is not in the queue for {code}")

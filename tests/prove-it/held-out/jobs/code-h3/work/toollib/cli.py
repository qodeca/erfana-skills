"""Command line entry point."""

import argparse
import sys
from datetime import date

from toollib import (
    catalogue,
    fees,
    importer,
    loans,
    opening,
    reminders,
    report,
    reservations,
    store,
)
from toollib.errors import Refused
from toollib.money import show


def hold_line(hold):
    return f"{hold['code']} is held for {hold['member']} until {hold['hold_until']}"


def do_tool_add(data, args):
    catalogue.add_tool(data, args.code, args.name, args.group)
    return [f"added {args.code}"]


def do_member_add(data, args):
    catalogue.add_member(data, args.member, args.name)
    return [f"added {args.member}"]


def do_import_members(data, args):
    added, updated, unchanged = importer.import_members(data, args.file)
    return [f"added: {added}", f"updated: {updated}", f"unchanged: {unchanged}"]


def tool_state(data, code):
    loan = loans.open_loan(data, code)
    if loan:
        return f"out until {loan['due']}"
    hold = reservations.current_hold(data, code)
    if hold:
        return f"held for {hold['member']} until {hold['hold_until']}"
    return "in"


def do_tools(data, args):
    return [
        f"{tool['code']}  {tool['name']}  {tool['group']}  {tool_state(data, tool['code'])}"
        for tool in sorted(data["tools"], key=lambda tool: tool["code"])
    ]


def do_loans(data, args):
    lines = []
    for loan in sorted(loans.open_loans(data), key=lambda loan: (loan["due"], loan["code"])):
        late = "  overdue" if loans.is_overdue(loan, args.on) else ""
        lines.append(f"{loan['code']}  {loan['member']}  due {loan['due']}{late}")
    return lines


def do_lend(data, args):
    loan = loans.lend(data, args.code, args.member, args.on)
    return [f"{args.code} is due on {loan['due']}"]


def do_renew(data, args):
    loan = loans.renew(data, args.code, args.on)
    return [f"{args.code} is due on {loan['due']}"]


def do_return(data, args):
    loan, fee, hold = loans.give_back(data, args.code, args.on)
    lines = [f"{args.code} is back"]
    if fee:
        lines.append(f"late fee for {loan['member']}: {show(fee)}")
    if hold:
        lines.append(hold_line(hold))
    return lines


def do_reserve(data, args):
    loan = loans.open_loan(data, args.code)
    place = reservations.reserve(data, args.code, args.member, loan)
    return [f"{args.member} is number {place} in the queue for {args.code}"]


def do_cancel(data, args):
    hold = reservations.cancel(data, args.code, args.member, args.on)
    lines = [f"{args.member} is no longer in the queue for {args.code}"]
    if hold:
        lines.append(hold_line(hold))
    return lines


def do_close_day(data, args):
    moved_loans, moved_holds = opening.close_day(data, args.day, args.on)
    return [f"closed on {args.day}", f"loans moved: {moved_loans}", f"holds moved: {moved_holds}"]


def do_balance(data, args):
    return [f"{args.member} owes {show(fees.balance(data, args.member))}"]


def do_pay(data, args):
    left = fees.pay(data, args.member, args.amount, args.on)
    return [f"{args.member} still owes {show(left)}"]


def do_reminders(data, args):
    return [
        f"{loan['due']}  {tool['code']}  {tool['name']}  {member['name']}"
        f"  {member['email'] or '-'}  {kind}"
        for loan, tool, member, kind in reminders.new_reminders(data, args.on)
    ]


def do_report(data, args):
    return report.report_lines(data, args.month)


# command: (function, can change the data, names of its arguments)
COMMANDS = {
    "tool-add": (do_tool_add, True, ("code", "name", "group")),
    "member-add": (do_member_add, True, ("member", "name")),
    "import-members": (do_import_members, True, ("file",)),
    "tools": (do_tools, False, ()),
    "loans": (do_loans, False, ()),
    "lend": (do_lend, True, ("code", "member")),
    "renew": (do_renew, True, ("code",)),
    "return": (do_return, True, ("code",)),
    "reserve": (do_reserve, True, ("code", "member")),
    "cancel": (do_cancel, True, ("code", "member")),
    "close-day": (do_close_day, True, ("day",)),
    "balance": (do_balance, False, ("member",)),
    "pay": (do_pay, True, ("member", "amount")),
    "reminders": (do_reminders, True, ()),
    "report": (do_report, False, ("month",)),
}

CHOICES = {"group": catalogue.GROUPS}


def build_parser():
    parser = argparse.ArgumentParser(prog="toollib")
    parser.add_argument("--data", required=True, metavar="FILE")
    parser.add_argument("--on", type=date.fromisoformat, default=None, metavar="DATE")
    commands = parser.add_subparsers(dest="command", required=True)
    for name, (_, _, arguments) in COMMANDS.items():
        command = commands.add_parser(name)
        for argument in arguments:
            command.add_argument(argument, choices=CHOICES.get(argument))
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    args.on = args.on or date.today()
    run, changes, names = COMMANDS[args.command]
    try:
        data = store.load(args.data)
        reservations.end_unused_holds(data, args.on)
        lines = run(data, args)
        if changes:
            arguments = [getattr(args, name) for name in names]
            with store.journal_line(args.data, args.on, args.command, arguments):
                store.save(args.data, data)
    except Refused as refusal:
        print(f"toollib: {refusal}", file=sys.stderr)
        return 1
    for line in lines:
        print(line)
    return 0

"""Command line entry point."""

import argparse
import sys
from datetime import date

from toollib import catalogue, loans, store
from toollib.errors import Refused


def do_tool_add(data, args):
    catalogue.add_tool(data, args.code, args.name, args.group)
    return [f"added {args.code}"]


def do_member_add(data, args):
    catalogue.add_member(data, args.member, args.name)
    return [f"added {args.member}"]


def do_tools(data, args):
    lines = []
    for tool in sorted(data["tools"], key=lambda tool: tool["code"]):
        loan = loans.open_loan(data, tool["code"])
        state = f"out until {loan['due']}" if loan else "in"
        lines.append(f"{tool['code']}  {tool['name']}  {tool['group']}  {state}")
    return lines


def do_loans(data, args):
    found = sorted(loans.open_loans(data), key=lambda loan: (loan["due"], loan["code"]))
    return [f"{loan['code']}  {loan['member']}  due {loan['due']}" for loan in found]


def do_lend(data, args):
    loan = loans.lend(data, args.code, args.member, args.on)
    return [f"{args.code} is due on {loan['due']}"]


def do_return(data, args):
    loans.give_back(data, args.code, args.on)
    return [f"{args.code} is back"]


# command: (function, changes the data, names of its arguments)
COMMANDS = {
    "tool-add": (do_tool_add, True, ("code", "name", "group")),
    "member-add": (do_member_add, True, ("member", "name")),
    "tools": (do_tools, False, ()),
    "loans": (do_loans, False, ()),
    "lend": (do_lend, True, ("code", "member")),
    "return": (do_return, True, ("code",)),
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
    run, changes, _ = COMMANDS[args.command]
    try:
        data = store.load(args.data)
        lines = run(data, args)
        if changes:
            store.save(args.data, data)
    except Refused as refusal:
        print(f"toollib: {refusal}", file=sys.stderr)
        return 1
    for line in lines:
        print(line)
    return 0

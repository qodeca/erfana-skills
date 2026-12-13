"""Command line entry point."""

import argparse
import csv
import sys

from coldlog.reader import LogError, read_log
from coldlog.summary import summarise


def build_parser():
    parser = argparse.ArgumentParser(prog="coldlog")
    commands = parser.add_subparsers(dest="command", required=True)
    summary = commands.add_parser("summary", help="one line per sensor")
    summary.add_argument("file")
    return parser


def run_summary(args, out):
    rows = summarise(read_log(args.file))
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["sensor", "readings", "min", "max", "mean"])
    for sensor, count, low, high, mean in rows:
        writer.writerow([sensor, count, f"{low:.1f}", f"{high:.1f}", f"{mean:.2f}"])
    return 0


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        return run_summary(args, sys.stdout)
    except LogError as error:
        print(f"coldlog: {error}", file=sys.stderr)
        return 2

"""Command line entry point."""

import argparse
import csv
import math
import sys

from coldlog.excursions import find_excursions
from coldlog.reader import LogError, read_log
from coldlog.summary import summarise


def temperature(text):
    value = float(text)
    if not math.isfinite(value):
        raise ValueError(text)
    return value


def grace_minutes(text):
    value = int(text)
    if value < 0:
        raise ValueError(text)
    return value


def build_parser():
    parser = argparse.ArgumentParser(prog="coldlog")
    commands = parser.add_subparsers(dest="command", required=True)
    summary = commands.add_parser("summary", help="one line per sensor")
    summary.add_argument("file")
    excursions = commands.add_parser("excursions", help="times out of range")
    excursions.add_argument("file")
    excursions.add_argument("--low", type=temperature, required=True)
    excursions.add_argument("--high", type=temperature, required=True)
    excursions.add_argument("--grace", type=grace_minutes, required=True)
    return parser


def run_summary(args, out):
    rows = summarise(read_log(args.file))
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["sensor", "readings", "min", "max", "mean"])
    for sensor, count, low, high, mean in rows:
        writer.writerow([sensor, count, f"{low:.1f}", f"{high:.1f}", f"{mean:.2f}"])
    return 0


def utc(time):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ")


def run_excursions(args, out):
    found = find_excursions(read_log(args.file), args.low, args.high, args.grace)
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["sensor", "start", "end", "minutes", "peak"])
    for item in found:
        writer.writerow(
            [item.sensor, utc(item.start), utc(item.end), item.minutes, f"{item.peak:.1f}"]
        )
    return 1 if found else 0


def main(argv=None):
    parser = build_parser()
    args = parser.parse_args(argv)
    if args.command == "excursions" and args.low > args.high:
        parser.error("--low must not be higher than --high")
    try:
        if args.command == "excursions":
            return run_excursions(args, sys.stdout)
        return run_summary(args, sys.stdout)
    except LogError as error:
        print(f"coldlog: {error}", file=sys.stderr)
        return 2

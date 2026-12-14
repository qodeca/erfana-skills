"""Print the lines of a log file that fall inside a time window."""
import argparse
import datetime as dt
import os
import sys

TS_FORMAT = os.environ.get("LOGSLICE_TIME_FORMAT", "%Y-%m-%dT%H:%M:%S")


def parse_ts(line):
    try:
        return dt.datetime.strptime(line[:19], TS_FORMAT)
    except ValueError:
        return None


def main(argv=None):
    p = argparse.ArgumentParser(prog="logslice", description=__doc__)
    p.add_argument("file", help="log file, or - for standard input")
    p.add_argument("--from", dest="start", required=True, help="first time to keep, e.g. 2026-05-01T08:00:00")
    p.add_argument("--to", dest="end", help="last time to keep (default: end of file)")
    p.add_argument("-l", "--level", choices=["DEBUG", "INFO", "WARN", "ERROR"],
                   help="keep only lines with this level or higher")
    args = p.parse_args(argv)
    start = dt.datetime.strptime(args.start, "%Y-%m-%dT%H:%M:%S")
    end = dt.datetime.strptime(args.end, "%Y-%m-%dT%H:%M:%S") if args.end else None
    order = ["DEBUG", "INFO", "WARN", "ERROR"]
    floor = order.index(args.level) if args.level else 0
    fh = sys.stdin if args.file == "-" else open(args.file, encoding="utf-8")
    with fh:
        for line in fh:
            ts = parse_ts(line)
            if ts is None or ts < start or (end and ts > end):
                continue
            parts = line[19:].split()
            lvl = parts[0] if parts else ""
            if args.level and (lvl not in order or order.index(lvl) < floor):
                continue
            sys.stdout.write(line)


if __name__ == "__main__":
    main()

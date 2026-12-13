"""Removes old backups: python3 -m backups.prune FOLDER [--today DATE] [--apply]"""

import argparse
import os
import sys
from datetime import date, datetime, timezone
from pathlib import Path

from .naming import parse_name
from .retention import plan


def _date(text):
    try:
        day = datetime.strptime(text, "%Y-%m-%d").date()
    except ValueError:
        day = None
    if day is None or day.isoformat() != text:
        raise argparse.ArgumentTypeError(f"not a date (use YYYY-MM-DD): {text}")
    return day


def scan(folder):
    """Return ({(database, time): path}, number of skipped entries)."""
    found, skipped = {}, 0
    with os.scandir(folder) as entries:
        for entry in entries:
            parsed = parse_name(entry.name)
            if parsed and entry.is_file(follow_symlinks=False):
                found[parsed] = folder / entry.name
            else:
                skipped += 1
    return found, skipped


def main(argv=None):
    parser = argparse.ArgumentParser(
        prog="python3 -m backups.prune",
        description="Shows which old backups would go; deletes them with --apply.",
        allow_abbrev=False,  # "--app" must not delete anything
    )
    parser.add_argument("folder", type=Path)
    parser.add_argument("--today", type=_date, metavar="YYYY-MM-DD",
                        help="default: today's date in UTC")
    parser.add_argument("--apply", action="store_true", help="really delete")
    args = parser.parse_args(argv)
    today: date = args.today or datetime.now(timezone.utc).date()

    try:
        if not args.folder.is_dir():
            parser.error(f"not a folder: {args.folder}")
        found, skipped = scan(args.folder)
    except OSError as error:
        parser.error(f"cannot read the folder: {error}")
    kept = deleted = failed = 0
    decisions = plan(found, today)
    for key, path in sorted(found.items(), key=lambda item: item[1].name):
        reasons = decisions[key]
        if reasons:
            kept += 1
            print(f"keep    {path.name}  {', '.join(reasons)}")
            if "future" in reasons:
                print(f"warning: {path.name} is dated after {today}", file=sys.stderr)
            continue
        print(f"delete  {path.name}")
        if args.apply:
            try:
                path.unlink()
            except OSError as error:
                failed += 1
                print(f"cannot delete {path.name}: {error}", file=sys.stderr)
                continue
        deleted += 1

    if args.apply:
        summary = f"{kept} kept, {deleted} deleted, {skipped} skipped"
        if failed:
            summary += f", {failed} could not be deleted"
    else:
        summary = (f"Dry run, nothing was deleted: {kept} to keep, "
                   f"{deleted} to delete, {skipped} skipped")
    print(summary)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())

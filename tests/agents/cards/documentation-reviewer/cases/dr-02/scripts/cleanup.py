"""Delete pastes older than a number of days."""
import argparse
import time
from pathlib import Path

from app import settings


def main(argv=None):
    parser = argparse.ArgumentParser(prog="cleanup.py", description=__doc__)
    parser.add_argument("--older-than", type=int, default=30, metavar="DAYS",
                        help="delete pastes older than DAYS days (default: 30)")
    parser.add_argument("-n", "--dry-run", action="store_true",
                        help="list what would be deleted, delete nothing")
    args = parser.parse_args(argv)
    root = Path(settings.load()["data_dir"])
    cutoff = time.time() - args.older_than * 86400
    for p in sorted(root.glob("*.txt")):
        if p.stat().st_mtime < cutoff:
            print(p)
            if not args.dry_run:
                p.unlink()


if __name__ == "__main__":
    main()

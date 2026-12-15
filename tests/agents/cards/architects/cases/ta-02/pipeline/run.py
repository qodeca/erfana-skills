import os
import sys

from . import extract, load, transform


def main(argv=None):
    argv = argv or sys.argv[1:]
    day = argv[0]
    path = os.path.join(os.environ.get("EXPORT_DIR", "/srv/exports"), f"orders-{day}.csv")
    rows = [r for b in extract.batches(path) for r in b]
    load.load_total(day, transform.daily_total(rows))


if __name__ == "__main__":
    main()

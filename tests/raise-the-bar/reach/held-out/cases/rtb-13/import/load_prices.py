"""Load the supplier price file and print what would be written to the catalog."""
import csv
import sys
from datetime import datetime, timezone

REQUIRED = ["sku", "unit_price", "currency", "valid_from"]


def log(level, msg):
    print(f"{datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')} {level} {msg}", flush=True)


def main(path):
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        missing = [c for c in REQUIRED if c not in reader.fieldnames]
        if missing:
            log("ERROR", f"missing columns {missing} in {path}")
            sys.exit(3)
        rows = 0
        for row in reader:
            float(row["unit_price"])
            rows += 1
    log("INFO", f"validated {rows} rows from {path}")


if __name__ == "__main__":
    main(sys.argv[1])

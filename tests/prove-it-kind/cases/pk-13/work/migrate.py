#!/usr/bin/env python3
"""Migrate a users CSV from the v1 to the v2 format."""
import csv
import re
import sys

V2_FIELDS = ["id", "first_name", "last_name", "email", "phone"]


def normalise_phone(raw):
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 11 and digits.startswith("48"):
        digits = digits[2:]
    if len(digits) != 9:
        raise ValueError(f"phone does not have 9 digits: {raw!r}")
    return "+48" + digits


def convert(row):
    parts = row["full_name"].split()
    first = parts[0] if parts else ""
    last = " ".join(parts[1:])
    return {
        "id": row["id"],
        "first_name": first,
        "last_name": last,
        "email": row["email"].strip().lower(),
        "phone": normalise_phone(row["phone"]),
    }


def main(src, dst):
    with open(src, newline="", encoding="utf-8") as fin, open(dst, "w", newline="", encoding="utf-8") as fout:
        writer = csv.DictWriter(fout, fieldnames=V2_FIELDS)
        writer.writeheader()
        count = 0
        for row in csv.DictReader(fin):
            writer.writerow(convert(row))
            count += 1
    print(f"{count} rows written to {dst}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("usage: migrate.py <input_v1.csv> <output_v2.csv>")
    main(sys.argv[1], sys.argv[2])

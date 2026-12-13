"""Reading and writing CSV files."""

import csv
import os

from pantry.checks import Refused


def read(path, columns, parse):
    """Read a file that a person made. Returns parse(row) for every line.

    All wrong lines are named in one message.
    """
    results, wrong = [], []
    name = os.path.basename(path)
    try:
        with open(path, newline="", encoding="utf-8-sig") as handle:
            reader = csv.DictReader(handle)
            missing = [column for column in columns if column not in (reader.fieldnames or [])]
            if missing:
                raise Refused(f"{name} has no column {', '.join(missing)}.")
            for row in reader:
                try:
                    if any(row.get(None, [])):
                        raise Refused("There are too many cells.")
                    results.append(parse({column: row[column] or "" for column in columns}))
                except Refused as error:
                    wrong.append(f"  line {reader.line_num}: {error}")
    except (UnicodeDecodeError, csv.Error) as error:
        raise Refused(f"{name} is not a CSV file in UTF-8: {error}") from error
    if wrong:
        raise Refused("\n".join([f"{name} is refused.", *wrong]))
    return results


def write(path, columns, rows):
    """Write the whole file or nothing."""
    partial = path + ".partial"
    try:
        with open(partial, "w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(columns)
            writer.writerows(rows)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(partial, path)
    except BaseException:
        if os.path.exists(partial):
            os.remove(partial)
        raise

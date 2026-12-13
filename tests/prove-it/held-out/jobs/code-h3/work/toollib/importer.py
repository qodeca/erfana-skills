"""Import of the member list from a CSV file."""

import csv

from toollib.errors import Refused

COLUMNS = ("id", "name", "email", "concession")
CONCESSION = {"yes": True, "no": False}


def read_rows(path):
    """Return (line number, row) pairs with the spaces around values removed."""
    try:
        # utf-8-sig drops the invisible mark that spreadsheets put at the start.
        with open(path, newline="", encoding="utf-8-sig") as handle:
            reader = csv.DictReader(handle, skipinitialspace=True)
            names = [name.strip() for name in reader.fieldnames or ()]
            missing = [column for column in COLUMNS if column not in names]
            if missing:
                raise Refused(f"{path} has no column {', '.join(missing)}")
            reader.fieldnames = names
            return [
                (reader.line_num, {name: (row[name] or "").strip() for name in COLUMNS})
                for row in reader
            ]
    except (OSError, UnicodeDecodeError, csv.Error) as error:
        raise Refused(f"cannot read {path}: {error}") from None


def problem_with(row, seen):
    """Return what is wrong with a row, or None."""
    if not row["id"]:
        return "no id"
    if row["id"] in seen:
        return f"{row['id']} was in the file before"
    if not row["name"]:
        return "no name"
    if row["concession"] not in CONCESSION:
        return "concession must be yes or no"
    return None


def import_members(data, path):
    """Add and update members. Return (added, updated, unchanged)."""
    members = []
    problems = []
    seen = set()
    for line, row in read_rows(path):
        problem = problem_with(row, seen)
        seen.add(row["id"])
        if problem:
            problems.append(f"line {line}: {problem}")
            continue
        members.append(
            {
                "id": row["id"],
                "name": row["name"],
                "email": row["email"],
                "concession": CONCESSION[row["concession"]],
            }
        )
    if problems:
        raise Refused("nothing imported\n" + "\n".join(problems))

    known = {member["id"]: member for member in data["members"]}
    added = updated = unchanged = 0
    for member in members:
        if member["id"] not in known:
            data["members"].append(member)
            added += 1
        elif known[member["id"]] != member:
            known[member["id"]].update(member)
            updated += 1
        else:
            unchanged += 1
    return added, updated, unchanged

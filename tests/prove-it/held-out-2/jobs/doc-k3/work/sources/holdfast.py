#!/usr/bin/env python3
"""holdfast - keeps, moves and deletes the recordings of a small radio station."""
import argparse
import configparser
import datetime as dt
import hashlib
import json
import os
import shutil
import sys

VERSION = "2.3.0"
DEFAULTS = {"trash_days": 7, "keep_last": 1, "limit": 100, "recheck_days": 30}


def fail(code, text):
    print(f"holdfast: {text}", file=sys.stderr)
    sys.exit(code)


def parse_date(text):
    try:
        return dt.datetime.strptime(text, "%Y-%m-%d").date()
    except ValueError:
        fail(1, f"not a date: {text} (write it like 2027-01-31)")


def today():
    fixed = os.environ.get("HOLDFAST_TODAY")
    if fixed:
        return parse_date(fixed)
    return dt.datetime.now(dt.timezone.utc).date()


class Config:
    def __init__(self, path):
        if not os.path.isfile(path):
            fail(3, f"no configuration file: {path}")
        self.ini = configparser.ConfigParser()
        self.ini.read(path, encoding="utf-8")
        here = os.path.dirname(os.path.abspath(path))
        self.root = os.path.join(here, self.ini.get("archive", "root", fallback="archive"))

    def number(self, section, key, fallback):
        raw = self.ini.get(section, key, fallback=None)
        if raw is None:
            return fallback
        if not raw.strip().isdigit():
            fail(3, f"{key} in [{section}] must be a whole number, 0 or more")
        return int(raw)

    def rule(self, key):
        return self.number("rules", key, DEFAULTS[key])

    def class_rule(self, name):
        section = f"class {name}"
        if not self.ini.has_section(section):
            fail(3, f"class '{name}' is not in the configuration")
        days = self.number(section, "days", None)
        if days is None:
            fail(3, f"[{section}] has no days")
        return days, self.number(section, "keep_last", self.rule("keep_last"))


class Archive:
    def __init__(self, cfg):
        self.cfg = cfg
        self.index = os.path.join(cfg.root, "index.json")
        self.items = []
        if os.path.isfile(self.index):
            with open(self.index, encoding="utf-8") as f:
                self.items = json.load(f)

    def path(self, item):
        return os.path.join(self.cfg.root, item["state"], item["file"])

    def save(self):
        with open(self.index + ".new", "w", encoding="utf-8") as f:
            json.dump(self.items, f, indent=1)
        os.replace(self.index + ".new", self.index)

    def get(self, rec_id):
        for item in self.items:
            if item["id"] == rec_id:
                return item
        fail(1, f"no recording {rec_id}")

    def twin(self, show, date):
        for item in self.items:
            if item["state"] == "live" and item["show"] == show and item["date"] == date:
                return item
        return None

    def move(self, items, state):
        for item in items:
            if not os.path.isfile(self.path(item)):
                fail(1, f"the file of {item['id']} is missing, nothing was moved")
        for item in items:
            old = self.path(item)
            item["state"] = state
            os.replace(old, self.path(item))


def checksum(path):
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def days_since(text):
    return (today() - parse_date(text)).days


def on_hold(item):
    hold = item.get("hold")
    if not hold:
        return False
    return hold["until"] is None or today() < parse_date(hold["until"])


def note(item):
    if item["state"] == "trash":
        return f"in the trash since {item['trashed']}"
    if on_hold(item):
        until = item["hold"]["until"]
        return f"on hold until {until}" if until else "on hold"
    return ""


def show_rows(items):
    for i in items:
        row = f"{i['id']}  {i['class']:<9} {i['date']}  {i['show']:<18} {note(i)}"
        print(row.rstrip())


def cmd_add(arc, args):
    if not os.path.isfile(args.file):
        fail(1, f"file not found: {args.file}")
    arc.cfg.class_rule(args.cls)
    date = (parse_date(args.date) if args.date else today()).isoformat()
    twin = arc.twin(args.show, date)
    if twin:
        fail(1, f"there is allready a recording of {args.show} on {date} ({twin['id']})")
    number = 1 + max([int(i["id"][1:]) for i in arc.items], default=0)
    rec_id = f"R{number:04d}"
    item = {
        "id": rec_id, "show": args.show, "class": args.cls, "date": date,
        "file": rec_id + os.path.splitext(args.file)[1], "state": "live",
        "trashed": None, "hold": None,
        "sha256": checksum(args.file), "checked": today().isoformat(),
    }
    shutil.copyfile(args.file, arc.path(item))
    arc.items.append(item)
    arc.save()
    print(f"{rec_id} added: {args.show}, {date}, class {args.cls}")


def cmd_list(arc, args):
    items = [i for i in arc.items if args.state in ("all", i["state"])]
    if args.cls:
        items = [i for i in items if i["class"] == args.cls]
    if args.show:
        items = [i for i in items if i["show"] == args.show]
    items.sort(key=lambda i: (i["date"], i["id"]))
    show_rows(items)
    print(f"{len(items)} recordings")


def live_item(arc, rec_id):
    item = arc.get(rec_id)
    if item["state"] != "live":
        fail(1, f"{rec_id} is in the trash, restore it first")
    return item


def cmd_hold(arc, args):
    item = live_item(arc, args.id)
    until = None
    if args.until:
        if parse_date(args.until) <= today():
            fail(1, "the end of a hold must be after today")
        until = args.until
    item["hold"] = {"reason": args.reason, "until": until}
    arc.save()
    print(f"{item['id']} is {note(item)}")


def cmd_release(arc, args):
    item = live_item(arc, args.id)
    if not on_hold(item):
        fail(1, f"{args.id} is not on hold")
    item["hold"] = None
    arc.save()
    print(f"{args.id} is no longer on hold")


def cmd_reclass(arc, args):
    item = live_item(arc, args.id)
    arc.cfg.class_rule(args.cls)
    item["class"] = args.cls
    arc.save()
    print(f"{args.id} is now in class {args.cls}")


def due_for_trash(arc):
    live = [i for i in arc.items if i["state"] == "live"]
    live.sort(key=lambda i: (i["date"], i["id"]), reverse=True)
    seen, due = {}, []
    for item in live:
        days, keep_last = arc.cfg.class_rule(item["class"])
        seen[item["show"]] = seen.get(item["show"], 0) + 1
        if seen[item["show"]] <= keep_last or on_hold(item) or days == 0:
            continue
        if days_since(item["date"]) > days:
            due.append(item)
    due.reverse()
    return due


def cmd_prune(arc, args):
    due = due_for_trash(arc)
    limit = args.limit or arc.cfg.rule("limit")
    left = max(0, len(due) - limit) if limit else 0
    if left:
        due = due[:limit]
    if args.apply:
        arc.move(due, "trash")
        for item in due:
            item["trashed"] = today().isoformat()
        arc.save()
    show_rows(due)
    print(f"{len(due)} recordings {'moved' if args.apply else 'would move'} to the trash")
    if left:
        print(f"{left} more are due and wait for the next run")


def cmd_purge(arc, args):
    keep = arc.cfg.rule("trash_days")
    due = [i for i in arc.items if i["state"] == "trash" and days_since(i["trashed"]) >= keep]
    show_rows(due)
    if args.apply:
        for item in due:
            if os.path.isfile(arc.path(item)):
                os.remove(arc.path(item))
            arc.items.remove(item)
        arc.save()
    print(f"{len(due)} recordings {'deleted' if args.apply else 'would be deleted'} for good")


def cmd_restore(arc, args):
    item = arc.get(args.id)
    if item["state"] != "trash":
        fail(1, f"{args.id} is not in the trash")
    arc.cfg.class_rule(item["class"])
    twin = arc.twin(item["show"], item["date"])
    if twin:
        fail(1, f"there is allready a recording of {item['show']} on {item['date']} ({twin['id']})")
    arc.move([item], "live")
    item["trashed"] = None
    item["hold"] = None
    arc.save()
    print(f"{args.id} is back in the archive")


def cmd_verify(arc, args):
    recheck = arc.cfg.rule("recheck_days")
    compared = skipped = bad = 0
    for item in arc.items:
        if not args.full and days_since(item["checked"]) < recheck:
            skipped += 1
            continue
        compared += 1
        if not os.path.isfile(arc.path(item)):
            print(f"{item['id']}  MISSING")
            bad += 1
        elif checksum(arc.path(item)) != item["sha256"]:
            print(f"{item['id']}  DAMAGED")
            bad += 1
        else:
            item["checked"] = today().isoformat()
    arc.save()
    print(f"{compared} compared, {skipped} skipped, {bad} bad")
    if bad:
        sys.exit(1)


def cmd_import_legacy(arc, args):
    """Reads the list of the old recorder: one line per file, path;show;class;date."""
    with open(args.list, encoding="utf-8") as f:
        for line in f:
            if line.strip():
                path, show, cls, date = line.strip().split(";")
                cmd_add(arc, argparse.Namespace(file=path, show=show, cls=cls, date=date))


def build_parser():
    p = argparse.ArgumentParser(prog="holdfast")
    p.add_argument("--version", action="version", version=VERSION)
    p.add_argument("--config", default="holdfast.ini", help="configuration file")
    sub = p.add_subparsers(dest="command", required=True)

    c = sub.add_parser("add", help="copy a file into the archive")
    c.add_argument("file")
    c.add_argument("--show", required=True)
    c.add_argument("--class", dest="cls", required=True)
    c.add_argument("--date", help="day of the broadcast")
    c.set_defaults(run=cmd_add)

    c = sub.add_parser("list", help="show recordings")
    c.add_argument("--class", dest="cls")
    c.add_argument("--show")
    c.add_argument("--state", choices=["live", "trash", "all"], default="live")
    c.set_defaults(run=cmd_list)

    c = sub.add_parser("hold", help="protect a recording")
    c.add_argument("id")
    c.add_argument("--reason", required=True)
    c.add_argument("--until", help="end of the hold")
    c.set_defaults(run=cmd_hold)

    c = sub.add_parser("release", help="end a hold")
    c.add_argument("id")
    c.set_defaults(run=cmd_release)

    c = sub.add_parser("reclass", help="change the class of a recording")
    c.add_argument("id")
    c.add_argument("--class", dest="cls", required=True)
    c.set_defaults(run=cmd_reclass)

    c = sub.add_parser("prune", help="move old recordings to the trash")
    c.add_argument("--apply", action="store_true")
    c.add_argument("--limit", type=int, help="most recordings to move in this run")
    c.set_defaults(run=cmd_prune)

    c = sub.add_parser("purge", help="delete old recordings from the trash")
    c.add_argument("--apply", action="store_true")
    c.set_defaults(run=cmd_purge)

    c = sub.add_parser("restore", help="bring a recording back from the trash")
    c.add_argument("id")
    c.set_defaults(run=cmd_restore)

    c = sub.add_parser("verify", help="compare files with their checksums")
    c.add_argument("--full", action="store_true")
    c.set_defaults(run=cmd_verify)

    c = sub.add_parser("import-legacy", help="one-time import from the old recorder")
    c.add_argument("list")
    c.set_defaults(run=cmd_import_legacy)
    return p


def main():
    args = build_parser().parse_args()
    if getattr(args, "limit", None) is not None and args.limit < 0:
        fail(2, "--limit must be 0 or more")
    cfg = Config(args.config)
    for state in ("live", "trash"):
        os.makedirs(os.path.join(cfg.root, state), exist_ok=True)
    lock = os.path.join(cfg.root, "holdfast.lock")
    try:
        os.close(os.open(lock, os.O_CREAT | os.O_EXCL))
    except FileExistsError:
        fail(4, f"another command is running ({lock} exists)")
    try:
        args.run(Archive(cfg), args)
    finally:
        os.remove(lock)


if __name__ == "__main__":
    main()

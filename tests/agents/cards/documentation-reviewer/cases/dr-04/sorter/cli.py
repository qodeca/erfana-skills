import argparse
import datetime as dt
import shutil
from pathlib import Path

from sorter.rules import load_rules


def target_folder(dest, when, by):
    match by:
        case "day":
            return dest / f"{when:%Y}" / f"{when:%m}" / f"{when:%d}"
        case "month":
            return dest / f"{when:%Y}" / f"{when:%m}"
    raise ValueError(by)


def build_parser():
    p = argparse.ArgumentParser(prog="imgsort", description="Sort photos into dated folders.")
    p.add_argument("--source", required=True, help="folder to read photos from")
    p.add_argument("--dest", required=True,
                   help="folder to sort into; a relative path is taken from --source")
    p.add_argument("--by", choices=["day", "month"], default="month",
                   help="folder depth (default: month)")
    p.add_argument("--copy", action="store_true", help="copy files instead of moving them")
    return p


def main(argv=None):
    args = build_parser().parse_args(argv)
    source = Path(args.source)
    dest = Path(args.dest)
    if not dest.is_absolute():
        dest = source / dest
    exts = load_rules()
    for f in sorted(source.iterdir()):
        if not f.is_file() or f.suffix.lower() not in exts:
            continue
        when = dt.datetime.fromtimestamp(f.stat().st_mtime)
        folder = target_folder(dest, when, args.by)
        folder.mkdir(parents=True, exist_ok=True)
        (shutil.copy2 if args.copy else shutil.move)(f, folder / f.name)


if __name__ == "__main__":
    main()

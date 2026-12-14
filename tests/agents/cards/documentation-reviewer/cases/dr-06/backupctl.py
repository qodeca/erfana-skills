"""Create and prune tar archives of a folder."""
import argparse
import configparser
import tarfile
import time
from pathlib import Path

CONFIG_PATH = Path(__file__).resolve().parent / "conf" / "backupctl.ini"


def load_config(path=CONFIG_PATH):
    cp = configparser.ConfigParser()
    cp.read(path)
    return {
        "target": cp.get("backup", "target", fallback="./backups"),
        "keep_days": cp.getint("backup", "keep_days", fallback=7),
    }


def create(source, target, compress=True):
    target = Path(target)
    target.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    suffix, mode = (".tar.gz", "w:gz") if compress else (".tar", "w")
    out = target / f"{Path(source).name}-{stamp}{suffix}"
    with tarfile.open(out, mode) as tar:
        tar.add(source, arcname=Path(source).name)
    return out


def prune(target, keep_days):
    cutoff = time.time() - keep_days * 86400
    removed = []
    for p in Path(target).glob("*.tar*"):
        if p.stat().st_mtime < cutoff:
            p.unlink()
            removed.append(p)
    return removed


def main(argv=None):
    cfg = load_config()
    p = argparse.ArgumentParser(prog="backupctl", description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("create", help="archive a folder")
    c.add_argument("source")
    c.add_argument("--no-compress", action="store_true", help="write a plain .tar")
    pr = sub.add_parser("prune", help="delete old archives")
    pr.add_argument("--keep-days", type=int, default=cfg["keep_days"])
    args = p.parse_args(argv)
    if args.cmd == "create":
        print(create(args.source, cfg["target"], compress=not args.no_compress))
    else:
        for r in prune(cfg["target"], args.keep_days):
            print(f"removed {r}")


if __name__ == "__main__":
    main()

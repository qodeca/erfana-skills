import configparser
from pathlib import Path

RULES_FILE = Path(__file__).resolve().parent.parent / "config" / "rules.ini"


def load_rules(path=RULES_FILE):
    cp = configparser.ConfigParser()
    cp.read(path)
    exts = cp.get("files", "extensions", fallback=".jpg,.jpeg,.png,.heic")
    return {e.strip().lower() for e in exts.split(",") if e.strip()}

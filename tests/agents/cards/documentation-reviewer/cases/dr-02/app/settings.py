import os
import tomllib
from pathlib import Path

DEFAULTS = {
    "port": 8040,
    "data_dir": "./data",
    "max_kb": 512,
}


def load(path="pastebin.toml"):
    values = dict(DEFAULTS)
    p = Path(path)
    if p.exists():
        with p.open("rb") as fh:
            values.update(tomllib.load(fh).get("server", {}))
    if "PASTE_PORT" in os.environ:
        values["port"] = int(os.environ["PASTE_PORT"])
    if "PASTE_DATA_DIR" in os.environ:
        values["data_dir"] = os.environ["PASTE_DATA_DIR"]
    if "PASTE_MAX_KB" in os.environ:
        values["max_kb"] = int(os.environ["PASTE_MAX_KB"])
    return values

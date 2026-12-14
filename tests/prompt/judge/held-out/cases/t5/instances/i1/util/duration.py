import re

_PART = re.compile(r"^(\d+)([hms])$")
_SECONDS = {"h": 3600, "m": 60, "s": 1}


def parse_duration(text):
    match = _PART.match(text)
    if not match:
        raise ValueError(f"bad duration: {text!r}")
    return int(match.group(1)) * _SECONDS[match.group(2)]

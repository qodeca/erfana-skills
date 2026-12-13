import json
import os


def load(path):
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def save(path, data):
    """Writes a new file and swaps it in, so a crash never leaves half a file."""
    new = f"{path}.new"
    with open(new, "w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=2, sort_keys=True)
        file.write("\n")
    os.replace(new, path)

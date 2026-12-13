#!/usr/bin/env python3
"""Builds a small practice archive: python3 make_sample.py TARGET_FOLDER

Afterwards: cd TARGET_FOLDER, then export HOLDFAST_TODAY=2027-03-01
"""
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
target = os.path.abspath(sys.argv[1])
os.makedirs(target)
for name in ("holdfast.py", "holdfast.ini"):
    shutil.copy(os.path.join(HERE, name), target)


def holdfast(day, *args):
    env = dict(os.environ, HOLDFAST_TODAY=day)
    subprocess.run([sys.executable, "holdfast.py", *args], cwd=target, env=env,
                   check=True, stdout=subprocess.DEVNULL)


RECORDINGS = [
    ("2026-07-11", "Harbour Concert", "concert"),
    ("2026-08-29", "Harbour Concert", "concert"),
    ("2026-11-12", "Kitchen Table", "talk"),
    ("2026-11-26", "Kitchen Table", "talk"),
    ("2026-12-10", "Kitchen Table", "talk"),
    ("2026-12-28", "Morning News", "news"),
    ("2026-12-29", "Morning News", "news"),
    ("2027-01-07", "Kitchen Table", "talk"),
    ("2027-01-09", "Touchline", "sport"),
    ("2027-01-16", "Touchline", "sport"),
    ("2027-01-25", "Morning News", "news"),
    ("2027-01-26", "Morning News", "news"),
    ("2027-01-27", "Morning News", "news"),
    ("2027-01-28", "Morning News", "news"),
]
for number, (day, show, cls) in enumerate(RECORDINGS, 1):
    with open(os.path.join(target, "take.wav"), "w") as f:
        f.write(f"{show} {day} {number}\n" * 50)
    holdfast(day, "add", "take.wav", "--show", show, "--class", cls, "--date", day)
holdfast("2027-01-28", "hold", "R0003", "--reason", "letter 2027/04, station manager")
holdfast("2027-02-20", "prune", "--apply")

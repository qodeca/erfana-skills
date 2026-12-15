import csv
import os


def batches(path):
    size = int(os.environ.get("BATCH_SIZE", "100"))
    with open(path, newline="") as f:
        rows = list(csv.DictReader(f))
    for i in range(0, len(rows), size):
        yield rows[i:i + size]

import csv
import os

COLUMNS = ["date", "lot", "what", "grams", "reference"]


class Journal:
    """The list of all changes of weight, for the accountant."""

    def __init__(self, path, today):
        self.path = path
        self.today = today

    def book(self, lot, what, grams, reference=""):
        """Changes the weight of a lot. Nothing else may change a weight."""
        is_new = not os.path.exists(self.path)
        with open(self.path, "a", encoding="utf-8", newline="") as file:
            lines = csv.writer(file, delimiter=";", lineterminator="\n")
            if is_new:
                lines.writerow(COLUMNS)
            lines.writerow([self.today.isoformat(), lot.number, what, grams, reference])
        lot.weight += grams

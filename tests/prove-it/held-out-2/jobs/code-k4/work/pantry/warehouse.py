"""The stock and the journal together, for the length of one command."""

import os

from pantry import journal, stock


class Warehouse:
    """Use it in a with statement.

    The stock is loaded at the start. It is saved at the end, but only if the
    command went well.
    """

    def __init__(self, folder, today):
        self.stock_file = os.path.join(folder, "stock.csv")
        self.journal_file = os.path.join(folder, "journal.csv")
        self.agencies_file = os.path.join(folder, "agencies.csv")
        self.today = today
        self.lots = []
        self.journal = journal.Journal(self.journal_file, today)

    def __enter__(self):
        self.lots = stock.load(self.stock_file)
        return self

    def __exit__(self, error_type, error, traceback):
        try:
            if error_type is None:
                stock.save(self.stock_file, self.lots)
        finally:
            self.journal.close()

    def next_number(self):
        used = [lot.number for lot in self.lots]
        used += [row["lot"] for row in journal.rows(self.journal_file)]
        return max(used, default=0) + 1

import contextlib
import io
import os
import tempfile
import unittest

from pantry.cli import main


class PantryTest(unittest.TestCase):
    """Runs the tool on an empty data folder."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.data = folder.name

    def run_tool(self, *args, today="2027-01-10"):
        """Run a command. Returns (exit code, stdout, stderr)."""
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            status = main(["--data", self.data, "--today", today, *args])
        return status, out.getvalue(), err.getvalue()

    def read(self, name):
        with open(os.path.join(self.data, name), newline="", encoding="utf-8") as handle:
            return handle.read()

    def write(self, name, text, encoding="utf-8"):
        """Put a file in the data folder. Returns its path."""
        path = os.path.join(self.data, name)
        with open(path, "w", newline="", encoding=encoding) as handle:
            handle.write(text)
        return path

    def stock(self, *lots):
        """Receive lots, given as "product code best_before units"."""
        for lot in lots:
            self.assertEqual(self.run_tool("receive", *lot.split())[0], 0)

    def list(self):
        return self.run_tool("list")[1].splitlines()

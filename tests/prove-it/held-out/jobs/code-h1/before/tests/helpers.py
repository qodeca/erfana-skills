"""Shared helpers for the tests."""

import contextlib
import io
import os
import tempfile

from coldlog.cli import main

HEADER = "time,sensor,celsius\n"


def run(command, body, *options):
    """Write body to a log file, run a command on it, return (code, out, err)."""
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, "log.csv")
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(body)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            try:
                code = main([command, path, *options])
            except SystemExit as stop:
                code = stop.code
        return code, out.getvalue(), err.getvalue()

# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
"""Find the Qwen Code version a `qwen` command really runs, before HOME moves.

Qwen's launcher (cli-entry.js) updates itself into
`$QWEN_HOME/updates/npm/<sha256(entry)[:16]>/versions/<version>/` and runs the
version named in `active.json` there. The npm-installed package is only the
base. A test that sets HOME to a throwaway folder hides that folder, so the
launcher falls back to the base - on the maintainer's machine 0.26.4 instead
of 0.29.8 - and every check runs against a Qwen nobody uses.

The launcher honours an env pin, `QWEN_CODE_MANAGED_NPM_PIN`, a JSON object
with `bootstrap` (the entry's real path), `updateRoot`, and `version`. This
module builds that pin from the real HOME so the throwaway profile runs the
same version. CI installs one exact version with npm and has no update folder:
there this finds nothing and the base package is the version under test.

    python3 scripts/_lib/qwen_pin.py [VERSION]

prints three tab-separated fields - the pin JSON, the version, the package
root - or nothing when there is no managed update. VERSION picks another
installed version instead of the active one; one that is not installed prints
nothing and exits 1.
"""

import hashlib
import json
import os
import shutil
import sys


def qwen_home() -> str:
    configured = os.environ.get("QWEN_HOME")
    if not configured:
        return os.path.join(os.path.expanduser("~"), ".qwen")
    return os.path.abspath(os.path.expanduser(configured))


def managed(version: str = "") -> tuple:
    exe = shutil.which("qwen")
    if not exe:
        return ()
    entry = os.path.realpath(exe)
    root = os.path.join(qwen_home(), "updates", "npm")
    launcher = os.path.join(root, hashlib.sha256(entry.encode()).hexdigest()[:16])
    if not version:
        try:
            with open(os.path.join(launcher, "active.json"), encoding="utf-8") as fh:
                version = json.load(fh).get("version") or ""
        except (OSError, ValueError):
            return ()
    package = os.path.join(launcher, "versions", version, "node_modules", "@qwen-code", "qwen-code")
    if not version or not os.path.isfile(os.path.join(package, "cli.js")):
        return ()
    pin = json.dumps({"bootstrap": entry, "updateRoot": root, "version": version})
    return pin, version, package


if __name__ == "__main__":
    wanted = sys.argv[1] if len(sys.argv) > 1 else ""
    found = managed(wanted)
    if found:
        print("\t".join(found))
    elif wanted:
        sys.exit(1)

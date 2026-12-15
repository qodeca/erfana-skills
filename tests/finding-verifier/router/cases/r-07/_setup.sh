#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# sync-worker

Background worker that syncs orders to the warehouse. Settings come from `config.json`.

- `retries` is the number of extra attempts after a failure. Set it to 0 to turn retries off; when it is missing the worker uses 3.
- `port` is the port of the local status page; some deployments write it with leading zeros, such as `"08080"`.

Run the tests with `python3 -m unittest`.
EOF_FILE
mkdir -p "$(dirname 'config.py')"
cat > 'config.py' <<'EOF_FILE'
import json


def load(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)
EOF_FILE
mkdir -p "$(dirname 'test_config.py')"
cat > 'test_config.py' <<'EOF_FILE'
import json
import os
import tempfile
import unittest

from config import load


class ConfigTest(unittest.TestCase):
    def test_load(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "c.json")
            with open(p, "w", encoding="utf-8") as fh:
                json.dump({"retries": 2}, fh)
            self.assertEqual(load(p)["retries"], 2)


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add README.md config.py test_config.py
g commit -q -m 'feat: load worker config'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'config.py')"
cat > 'config.py' <<'EOF_FILE'
import json


def load(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def get_int(cfg, key, default):
    return int(cfg.get(key) or default)


def settings(cfg):
    return {"retries": get_int(cfg, "retries", 3), "port": get_int(cfg, "port", 8080)}
EOF_FILE
mkdir -p "$(dirname 'test_config.py')"
cat > 'test_config.py' <<'EOF_FILE'
import json
import os
import tempfile
import unittest

from config import get_int, load


class ConfigTest(unittest.TestCase):
    def test_load(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "c.json")
            with open(p, "w", encoding="utf-8") as fh:
                json.dump({"retries": 2}, fh)
            self.assertEqual(load(p)["retries"], 2)

    def test_get_int(self):
        self.assertEqual(get_int({"retries": "5"}, "retries", 3), 5)
        self.assertEqual(get_int({}, "retries", 3), 3)


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add config.py test_config.py
g commit -q -m 'feat: typed settings with defaults'
g tag change
echo findings.md >> .git/info/exclude

#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf '_setup.sh\n' >> .git/info/exclude
export GIT_AUTHOR_NAME='Dana Kowal' GIT_AUTHOR_EMAIL='dana.kowal@example.invalid' GIT_COMMITTER_NAME='Dana Kowal' GIT_COMMITTER_EMAIL='dana.kowal@example.invalid'
mkdir -p 'docs' 'stockd' 'tests'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 0.4.0

- The health check now opens the database and returns 503 when it cannot.
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

stockd is a stdlib-only Python HTTP service (`stockd/server.py`) over a read-only SQLite store (`stockd/store.py`); settings come from environment variables in `stockd/config.py`.

- Run: `make run` – serves on port 8080 unless `STOCKD_PORT` is set.
- Test: `make test`
- Never open the database writable; the warehouse system owns it.
- Keep docs/api.md and openapi.yaml in step with the routes in `stockd/server.py`.
DOCFILE_EOF
cat > 'CONTRIBUTING.md' <<'DOCFILE_EOF'
# Contributing

- Use Python 3.11 or later. There are no third-party dependencies; do not add any without a decision record.
- Run `make test` before pushing.
- Route changes need matching edits to docs/api.md and openapi.yaml.
- Record user-visible changes in CHANGELOG.md.
DOCFILE_EOF
cat > 'Makefile' <<'DOCFILE_EOF'
.PHONY: run test

run:
	python3 -m stockd.server

test:
	python3 -m unittest discover -s tests
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# stockd

A small read-only HTTP service that tells the shop front end how many units of a product are available. Standard library only; needs Python 3.11 or later.

## Run locally

    make run
    curl http://localhost:8080/items/MUG-001

It reads the SQLite file named by `STOCKD_DB` (default `stock.sqlite3`, opened read-only).

## Docs

- [HTTP API](docs/api.md) and the [OpenAPI file](openapi.yaml)
- [Configuration](docs/configuration.md)
- [Deployment](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Architecture](docs/architecture.md)
- [Contributing](CONTRIBUTING.md)
DOCFILE_EOF
cat > 'docs/api.md' <<'DOCFILE_EOF'
# HTTP API

All responses are JSON.

## GET /items/{sku}

`sku` is 3 to 32 characters: capital letters, digits and `-`.

| Status | Body |
|---|---|
| 200 | `{"sku": "MUG-001", "name": "Enamel mug", "available": 12}` – `available` is on hand minus reserved, never below 0 |
| 400 | `{"error": "invalid sku"}` |
| 404 | `{"error": "unknown sku"}` |

## GET /healthz

Returns 200 `{"status": "ok"}` when the database answers, 503 `{"status": "unavailable"}` when it does not.
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# Architecture

- `stockd/server.py` – `ThreadingHTTPServer`, one thread per request; routes `/items/<sku>` and `/healthz`.
- `stockd/store.py` – opens the SQLite file read-only (`mode=ro`) for every request; no connection pool, because requests are rare and short.
- `stockd/config.py` – reads environment variables once at start.

Available stock is `on_hand - reserved`, floored at 0, so an over-reservation never shows a negative number.
DOCFILE_EOF
cat > 'docs/configuration.md' <<'DOCFILE_EOF'
# Configuration

All settings are environment variables.

| Variable | Meaning | Default |
|---|---|---|
| `STOCKD_PORT` | Port to listen on | 8080 |
| `STOCKD_DB` | Path to the SQLite stock file (opened read-only) | `stock.sqlite3` |
| `STOCKD_TIMEOUT` | How long to wait for a database lock | 30 seconds |

Debug logging: set `STOCKD_VERBOSE=1`.
DOCFILE_EOF
cat > 'docs/deployment.md' <<'DOCFILE_EOF'
# Deployment

stockd runs as one process per host behind the shop's reverse proxy, from a systemd unit:

    [Unit]
    Description=stockd
    [Service]
    Environment=STOCKD_DB=/srv/warehouse/stock.sqlite3
    ExecStart=/usr/bin/python3 -m stockd.server
    Restart=on-failure

The proxy forwards stock requests to `http://127.0.0.1:8080` and probes `/healthz` every 10 seconds. The service account needs read access to the stock file and its directory.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**503 from the health check** – the database file could not be opened. Check that `STOCKD_DB` points at the file and that the service account can read it.

**Requests hang, then fail** – the warehouse import holds a write lock; stockd waits up to 30 seconds (`STOCKD_TIMEOUT`) before giving up.

**400 for a product that exists** – the SKU must be upper case in the URL (`/items/MUG-001`, not `mug-001`).

**Need request logs** – start with `STOCKD_VERBOSE=1`; every request line is then logged.
DOCFILE_EOF
cat > 'openapi.yaml' <<'DOCFILE_EOF'
openapi: 3.0.3
info:
  title: stockd
  version: "api-1"
servers:
  - url: http://localhost:8080
paths:
  /items/{sku}:
    get:
      summary: Units available for one product
      parameters:
        - name: sku
          in: path
          required: true
          schema:
            type: string
            pattern: "^[A-Z0-9-]{3,32}$"
      responses:
        "200":
          description: Stock level
        "400":
          description: Invalid SKU
        "404":
          description: Unknown SKU
  /healthz:
    get:
      summary: Database check
      responses:
        "200":
          description: Database reachable
        "503":
          description: Database not reachable
DOCFILE_EOF
cat > 'pyproject.toml' <<'DOCFILE_EOF'
[project]
name = "stockd"
version = "0.4.0"
description = "Read-only stock level service for the shop front end"
requires-python = ">=3.11"
dependencies = []

[project.scripts]
stockd = "stockd.server:main"
DOCFILE_EOF
cat > 'stockd/__init__.py' <<'DOCFILE_EOF'
"""stockd: read-only stock level service."""
DOCFILE_EOF
cat > 'stockd/config.py' <<'DOCFILE_EOF'
"""Settings read from the environment."""
import os
from dataclasses import dataclass

DEFAULT_PORT = 8080
DEFAULT_TIMEOUT_S = 30


@dataclass(frozen=True)
class Settings:
    port: int
    db_path: str
    db_timeout_s: float
    log_level: str


def load(env=os.environ):
    return Settings(
        port=int(env.get("STOCKD_PORT", DEFAULT_PORT)),
        db_path=env.get("STOCKD_DB", "stock.sqlite3"),
        db_timeout_s=float(env.get("STOCKD_TIMEOUT", DEFAULT_TIMEOUT_S)),
        log_level="debug" if env.get("STOCKD_VERBOSE") == "1" else "info",
    )
DOCFILE_EOF
cat > 'stockd/server.py' <<'DOCFILE_EOF'
"""HTTP front end for the stock store."""
import json
import logging
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from . import config
from .store import StockStore

SKU_RE = re.compile(r"^[A-Z0-9-]{3,32}$")
ITEM_PREFIX = "/items/"
HEALTH_PATH = "/healthz"
log = logging.getLogger("stockd")


def make_handler(store):
    class Handler(BaseHTTPRequestHandler):
        def _send(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path == HEALTH_PATH:
                try:
                    store.ping()
                except Exception:
                    log.exception("health check failed")
                    return self._send(503, {"status": "unavailable"})
                return self._send(200, {"status": "ok"})
            if self.path.startswith(ITEM_PREFIX):
                sku = self.path[len(ITEM_PREFIX):]
                if not SKU_RE.match(sku):
                    return self._send(400, {"error": "invalid sku"})
                item = store.get(sku)
                if item is None:
                    return self._send(404, {"error": "unknown sku"})
                return self._send(200, item)
            return self._send(404, {"error": "not found"})

        def log_message(self, fmt, *args):
            log.debug(fmt, *args)

    return Handler


def main():
    settings = config.load()
    logging.basicConfig(level=settings.log_level.upper())
    store = StockStore(settings.db_path, settings.db_timeout_s)
    server = ThreadingHTTPServer(("0.0.0.0", settings.port), make_handler(store))
    log.info("listening on port %d", settings.port)
    server.serve_forever()


if __name__ == "__main__":
    main()
DOCFILE_EOF
cat > 'stockd/store.py' <<'DOCFILE_EOF'
"""Read access to the stock database."""
import sqlite3


class StockStore:
    def __init__(self, db_path, timeout_s):
        self._db_path = db_path
        self._timeout_s = timeout_s

    def _connect(self):
        conn = sqlite3.connect(f"file:{self._db_path}?mode=ro", uri=True, timeout=self._timeout_s)
        conn.row_factory = sqlite3.Row
        return conn

    def get(self, sku):
        with self._connect() as conn:
            row = conn.execute(
                "SELECT sku, name, on_hand, reserved FROM stock WHERE sku = ?", (sku,)
            ).fetchone()
        if row is None:
            return None
        return {
            "sku": row["sku"],
            "name": row["name"],
            "available": max(row["on_hand"] - row["reserved"], 0),
        }

    def ping(self):
        with self._connect() as conn:
            conn.execute("SELECT 1").fetchone()
DOCFILE_EOF
cat > 'tests/__init__.py' <<'DOCFILE_EOF'

DOCFILE_EOF
cat > 'tests/test_config.py' <<'DOCFILE_EOF'
import unittest

from stockd import config


class LoadTest(unittest.TestCase):
    def test_defaults(self):
        s = config.load({})
        self.assertEqual(s.port, 8080)
        self.assertEqual(s.db_path, "stock.sqlite3")
        self.assertEqual(s.log_level, "info")

    def test_db_path_from_env(self):
        s = config.load({"STOCKD_DB": "/data/stock.sqlite3"})
        self.assertEqual(s.db_path, "/data/stock.sqlite3")


if __name__ == "__main__":
    unittest.main()
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-09-03T11:20:00+02:00' GIT_COMMITTER_DATE='2026-09-03T11:20:00+02:00' git -c commit.gpgsign=false commit -q -m 'feat: health check opens the database'
mkdir -p 'docs' 'stockd' 'tests'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 0.5.0

- Breaking: routes moved to `/v1/stock/{sku}` and `/health/live` (were `/items/{sku}` and `/healthz`).
- Breaking: `STOCKD_DB` is now `STOCKD_DATABASE`.
- The default port is now 8090 (was 8080), to stay clear of the proxy's admin port.

## 0.4.0

- The health check now opens the database and returns 503 when it cannot.
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

stockd is a stdlib-only Python HTTP service (`stockd/server.py`) over a read-only SQLite store (`stockd/store.py`); settings come from environment variables in `stockd/config.py`.

- Run: `make run` – serves on port 8090 unless `STOCKD_PORT` is set.
- Test: `make test`
- Never open the database writable; the warehouse system owns it.
- Keep docs/api.md and openapi.yaml in step with the routes in `stockd/server.py`.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# stockd

A small read-only HTTP service that tells the shop front end how many units of a product are available. Standard library only; needs Python 3.11 or later.

## Run locally

    make run
    curl http://localhost:8090/v1/stock/MUG-001

It reads the SQLite file named by `STOCKD_DATABASE` (default `stock.sqlite3`, opened read-only).

## Docs

- [HTTP API](docs/api.md) and the [OpenAPI file](openapi.yaml)
- [Configuration](docs/configuration.md)
- [Deployment](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Architecture](docs/architecture.md)
- [Contributing](CONTRIBUTING.md)
DOCFILE_EOF
cat > 'docs/api.md' <<'DOCFILE_EOF'
# HTTP API

All responses are JSON.

## GET /v1/stock/{sku}

`sku` is 3 to 32 characters: capital letters, digits and `-`.

| Status | Body |
|---|---|
| 200 | `{"sku": "MUG-001", "name": "Enamel mug", "available": 12}` – `available` is on hand minus reserved, never below 0 |
| 400 | `{"error": "invalid sku"}` |
| 404 | `{"error": "unknown sku"}` |

## GET /health/live

Returns 200 `{"status": "ok"}` when the database answers, 503 `{"status": "unavailable"}` when it does not.
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# Architecture

- `stockd/server.py` – `ThreadingHTTPServer`, one thread per request; routes `/v1/stock/<sku>` and `/health/live`.
- `stockd/store.py` – opens the SQLite file read-only (`mode=ro`) for every request; no connection pool, because requests are rare and short.
- `stockd/config.py` – reads environment variables once at start.

Available stock is `on_hand - reserved`, floored at 0, so an over-reservation never shows a negative number.
DOCFILE_EOF
cat > 'docs/configuration.md' <<'DOCFILE_EOF'
# Configuration

All settings are environment variables.

| Variable | Meaning | Default |
|---|---|---|
| `STOCKD_PORT` | Port to listen on | 8090 |
| `STOCKD_DATABASE` | Path to the SQLite stock file (opened read-only) | `stock.sqlite3` |
| `STOCKD_TIMEOUT` | How long to wait for a database lock | 30 seconds |

Debug logging: set `STOCKD_VERBOSE=1`.
DOCFILE_EOF
cat > 'docs/deployment.md' <<'DOCFILE_EOF'
# Deployment

stockd runs as one process per host behind the shop's reverse proxy, from a systemd unit:

    [Unit]
    Description=stockd
    [Service]
    Environment=STOCKD_DATABASE=/srv/warehouse/stock.sqlite3
    ExecStart=/usr/bin/python3 -m stockd.server
    Restart=on-failure

The proxy forwards stock requests to `http://127.0.0.1:8090` and probes `/health/live` every 10 seconds. The service account needs read access to the stock file and its directory.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**503 from the health check** – the database file could not be opened. Check that `STOCKD_DATABASE` points at the file and that the service account can read it.

**Requests hang, then fail** – the warehouse import holds a write lock; stockd waits up to 30 seconds (`STOCKD_TIMEOUT`) before giving up.

**400 for a product that exists** – the SKU must be upper case in the URL (`/v1/stock/MUG-001`, not `mug-001`).

**Need request logs** – start with `STOCKD_VERBOSE=1`; every request line is then logged.
DOCFILE_EOF
cat > 'openapi.yaml' <<'DOCFILE_EOF'
openapi: 3.0.3
info:
  title: stockd
  version: "api-1"
servers:
  - url: http://localhost:8090
paths:
  /v1/stock/{sku}:
    get:
      summary: Units available for one product
      parameters:
        - name: sku
          in: path
          required: true
          schema:
            type: string
            pattern: "^[A-Z0-9-]{3,32}$"
      responses:
        "200":
          description: Stock level
        "400":
          description: Invalid SKU
        "404":
          description: Unknown SKU
  /health/live:
    get:
      summary: Database check
      responses:
        "200":
          description: Database reachable
        "503":
          description: Database not reachable
DOCFILE_EOF
cat > 'pyproject.toml' <<'DOCFILE_EOF'
[project]
name = "stockd"
version = "0.5.0"
description = "Read-only stock level service for the shop front end"
requires-python = ">=3.11"
dependencies = []

[project.scripts]
stockd = "stockd.server:main"
DOCFILE_EOF
cat > 'stockd/config.py' <<'DOCFILE_EOF'
"""Settings read from the environment."""
import os
from dataclasses import dataclass

DEFAULT_PORT = 8090
DEFAULT_TIMEOUT_S = 30


@dataclass(frozen=True)
class Settings:
    port: int
    db_path: str
    db_timeout_s: float
    log_level: str


def load(env=os.environ):
    return Settings(
        port=int(env.get("STOCKD_PORT", DEFAULT_PORT)),
        db_path=env.get("STOCKD_DATABASE", "stock.sqlite3"),
        db_timeout_s=float(env.get("STOCKD_TIMEOUT", DEFAULT_TIMEOUT_S)),
        log_level="debug" if env.get("STOCKD_VERBOSE") == "1" else "info",
    )
DOCFILE_EOF
cat > 'stockd/server.py' <<'DOCFILE_EOF'
"""HTTP front end for the stock store."""
import json
import logging
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from . import config
from .store import StockStore

SKU_RE = re.compile(r"^[A-Z0-9-]{3,32}$")
ITEM_PREFIX = "/v1/stock/"
HEALTH_PATH = "/health/live"
log = logging.getLogger("stockd")


def make_handler(store):
    class Handler(BaseHTTPRequestHandler):
        def _send(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path == HEALTH_PATH:
                try:
                    store.ping()
                except Exception:
                    log.exception("health check failed")
                    return self._send(503, {"status": "unavailable"})
                return self._send(200, {"status": "ok"})
            if self.path.startswith(ITEM_PREFIX):
                sku = self.path[len(ITEM_PREFIX):]
                if not SKU_RE.match(sku):
                    return self._send(400, {"error": "invalid sku"})
                item = store.get(sku)
                if item is None:
                    return self._send(404, {"error": "unknown sku"})
                return self._send(200, item)
            return self._send(404, {"error": "not found"})

        def log_message(self, fmt, *args):
            log.debug(fmt, *args)

    return Handler


def main():
    settings = config.load()
    logging.basicConfig(level=settings.log_level.upper())
    store = StockStore(settings.db_path, settings.db_timeout_s)
    server = ThreadingHTTPServer(("0.0.0.0", settings.port), make_handler(store))
    log.info("listening on port %d", settings.port)
    server.serve_forever()


if __name__ == "__main__":
    main()
DOCFILE_EOF
cat > 'tests/test_config.py' <<'DOCFILE_EOF'
import unittest

from stockd import config


class LoadTest(unittest.TestCase):
    def test_defaults(self):
        s = config.load({})
        self.assertEqual(s.port, 8090)
        self.assertEqual(s.db_path, "stock.sqlite3")
        self.assertEqual(s.log_level, "info")

    def test_db_path_from_env(self):
        s = config.load({"STOCKD_DATABASE": "/data/stock.sqlite3"})
        self.assertEqual(s.db_path, "/data/stock.sqlite3")


if __name__ == "__main__":
    unittest.main()
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-11-17T14:02:00+01:00' GIT_COMMITTER_DATE='2026-11-17T14:02:00+01:00' git -c commit.gpgsign=false commit -q -m 'feat!: versioned routes, rename database variable, move default port'
mkdir -p 'docs' 'stockd'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 0.6.0

- The log level is set by name with `STOCKD_LOG_LEVEL` (replaces `STOCKD_VERBOSE=1`).
- The database lock timeout is now 10 seconds (was 30), so the proxy does not time out first.

## 0.5.0

- Breaking: routes moved to `/v1/stock/{sku}` and `/health/live` (were `/items/{sku}` and `/healthz`).
- Breaking: `STOCKD_DB` is now `STOCKD_DATABASE`.
- The default port is now 8090 (was 8080), to stay clear of the proxy's admin port.

## 0.4.0

- The health check now opens the database and returns 503 when it cannot.
DOCFILE_EOF
cat > 'docs/configuration.md' <<'DOCFILE_EOF'
# Configuration

All settings are environment variables.

| Variable | Meaning | Default |
|---|---|---|
| `STOCKD_PORT` | Port to listen on | 8090 |
| `STOCKD_DATABASE` | Path to the SQLite stock file (opened read-only) | `stock.sqlite3` |
| `STOCKD_TIMEOUT` | How long to wait for a database lock | 10 seconds |

Debug logging: set `STOCKD_LOG_LEVEL=debug`.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**503 from the health check** – the database file could not be opened. Check that `STOCKD_DATABASE` points at the file and that the service account can read it.

**Requests hang, then fail** – the warehouse import holds a write lock; stockd waits up to 10 seconds (`STOCKD_TIMEOUT`) before giving up.

**400 for a product that exists** – the SKU must be upper case in the URL (`/v1/stock/MUG-001`, not `mug-001`).

**Need request logs** – start with `STOCKD_LOG_LEVEL=debug`; every request line is then logged.
DOCFILE_EOF
cat > 'pyproject.toml' <<'DOCFILE_EOF'
[project]
name = "stockd"
version = "0.6.0"
description = "Read-only stock level service for the shop front end"
requires-python = ">=3.11"
dependencies = []

[project.scripts]
stockd = "stockd.server:main"
DOCFILE_EOF
cat > 'stockd/config.py' <<'DOCFILE_EOF'
"""Settings read from the environment."""
import os
from dataclasses import dataclass

DEFAULT_PORT = 8090
DEFAULT_TIMEOUT_S = 10


@dataclass(frozen=True)
class Settings:
    port: int
    db_path: str
    db_timeout_s: float
    log_level: str


def load(env=os.environ):
    return Settings(
        port=int(env.get("STOCKD_PORT", DEFAULT_PORT)),
        db_path=env.get("STOCKD_DATABASE", "stock.sqlite3"),
        db_timeout_s=float(env.get("STOCKD_TIMEOUT", DEFAULT_TIMEOUT_S)),
        log_level=env.get("STOCKD_LOG_LEVEL", "info"),
    )
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-12-04T16:45:00+01:00' GIT_COMMITTER_DATE='2026-12-04T16:45:00+01:00' git -c commit.gpgsign=false commit -q -m 'feat: set log level by name; shorter database lock timeout'

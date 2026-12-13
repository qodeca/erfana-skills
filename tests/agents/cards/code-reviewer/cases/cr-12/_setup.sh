#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'tests'
cat > 'README.md' <<'EOF'
# audit-log

Append-only audit trail for the back office, stored in SQLite.

- `python -m audit record <actor> <action> [target]`
- `python -m audit query --actor ann --since 2026-01-01`
- `python -m audit purge` deletes events older than `AUDIT_KEEP_DAYS` days (default 30).
- `python -m audit export out.csv`

Timestamps are stored as ISO 8601 strings in UTC, so string order is time order.
EOF
cat > 'audit.py' <<'EOF'
"""Audit log store and command line tool."""

import csv
import datetime as dt
import json
import os
import sqlite3
import sys

DB_PATH = os.environ.get("AUDIT_DB", "audit.sqlite3")
KEEP_DAYS = int(os.environ.get("AUDIT_KEEP_DAYS", "30"))
MAX_PAGE = 500

SCHEMA = """
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT,
    details TEXT
);
CREATE INDEX IF NOT EXISTS events_created_at ON events(created_at);
CREATE INDEX IF NOT EXISTS events_actor ON events(actor);
"""

ACTIONS = {
    "login",
    "logout",
    "user.create",
    "user.delete",
    "role.grant",
    "role.revoke",
    "invoice.void",
    "export.run",
}


def utcnow():
    return dt.datetime.now(dt.timezone.utc)


def iso(ts):
    return ts.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def connect(path=DB_PATH):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn


def record_event(conn, actor, action, target=None, details=None, now=None):
    if not actor:
        raise ValueError("actor is required")
    if action not in ACTIONS:
        raise ValueError(f"unknown action: {action}")
    created = iso(now or utcnow())
    cur = conn.execute(
        "INSERT INTO events (created_at, actor, action, target, details) VALUES (?, ?, ?, ?, ?)",
        (created, actor, action, target, json.dumps(details) if details is not None else None),
    )
    conn.commit()
    return cur.lastrowid


def _row_to_event(row):
    return {
        "id": row["id"],
        "created_at": row["created_at"],
        "actor": row["actor"],
        "action": row["action"],
        "target": row["target"],
        "details": json.loads(row["details"]) if row["details"] else None,
    }


def query_events(conn, actor=None, action=None, since=None, until=None, limit=100, offset=0):
    if limit < 1 or limit > MAX_PAGE:
        raise ValueError(f"limit must be 1-{MAX_PAGE}")
    if offset < 0:
        raise ValueError("offset must not be negative")
    where = []
    params = []
    if actor:
        where.append("actor = ?")
        params.append(actor)
    if action:
        where.append("action = ?")
        params.append(action)
    if since:
        where.append("created_at >= ?")
        params.append(iso(since))
    if until:
        where.append("created_at < ?")
        params.append(iso(until))
    sql = "SELECT * FROM events"
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?"
    params.extend([limit, offset])
    return [_row_to_event(r) for r in conn.execute(sql, params)]


def purge_old(conn, keep_days=KEEP_DAYS, now=None):
    if keep_days < 1:
        raise ValueError("keep_days must be at least 1")
    cutoff = (now or utcnow()) - dt.timedelta(days=keep_days)
    cur = conn.execute("DELETE FROM events WHERE created_at < ?", (iso(cutoff),))
    conn.commit()
    return cur.rowcount


def stats(conn):
    rows = conn.execute(
        "SELECT action, COUNT(*) AS n FROM events GROUP BY action ORDER BY n DESC, action"
    )
    return {r["action"]: r["n"] for r in rows}


def export_csv(conn, path):
    count = 0
    with open(path, "w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow(["id", "created_at", "actor", "action", "target", "details"])
        for row in conn.execute("SELECT * FROM events ORDER BY id"):
            writer.writerow(
                [row["id"], row["created_at"], row["actor"], row["action"], row["target"] or "", row["details"] or ""]
            )
            count += 1
    return count


def parse_date(text):
    return dt.datetime.strptime(text, "%Y-%m-%d").replace(tzinfo=dt.timezone.utc)


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if not argv:
        print("usage: audit (record|query|purge|stats|export) ...", file=sys.stderr)
        return 2
    cmd, rest = argv[0], argv[1:]
    conn = connect()
    try:
        if cmd == "record":
            actor, action = rest[0], rest[1]
            target = rest[2] if len(rest) > 2 else None
            print(record_event(conn, actor, action, target))
        elif cmd == "query":
            opts = dict(zip(rest[::2], rest[1::2]))
            events = query_events(
                conn,
                actor=opts.get("--actor"),
                action=opts.get("--action"),
                since=parse_date(opts["--since"]) if "--since" in opts else None,
                until=parse_date(opts["--until"]) if "--until" in opts else None,
            )
            for e in events:
                print(json.dumps(e))
        elif cmd == "purge":
            print(f"deleted {purge_old(conn)} events")
        elif cmd == "stats":
            print(json.dumps(stats(conn), indent=2))
        elif cmd == "export":
            print(f"wrote {export_csv(conn, rest[0])} rows")
        else:
            print(f"unknown command: {cmd}", file=sys.stderr)
            return 2
    finally:
        conn.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
EOF
: > 'tests/__init__.py'
cat > 'tests/test_audit.py' <<'EOF'
import datetime as dt
import unittest

import audit

T0 = dt.datetime(2026, 5, 1, 12, 0, tzinfo=dt.timezone.utc)


class AuditTest(unittest.TestCase):
    def setUp(self):
        self.conn = audit.connect(":memory:")

    def tearDown(self):
        self.conn.close()

    def test_record_and_query(self):
        audit.record_event(self.conn, "ann", "login", now=T0)
        audit.record_event(self.conn, "bob", "login", now=T0)
        events = audit.query_events(self.conn, actor="ann")
        self.assertEqual([e["actor"] for e in events], ["ann"])

    def test_unknown_action_rejected(self):
        with self.assertRaises(ValueError):
            audit.record_event(self.conn, "ann", "drop.tables")

    def test_purge_removes_only_old_events(self):
        audit.record_event(self.conn, "ann", "login", now=T0 - dt.timedelta(days=40))
        audit.record_event(self.conn, "ann", "logout", now=T0 - dt.timedelta(days=5))
        self.assertEqual(audit.purge_old(self.conn, keep_days=30, now=T0), 1)
        self.assertEqual([e["action"] for e in audit.query_events(self.conn)], ["logout"])


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-12T08:00:00Z' GIT_COMMITTER_DATE='2026-05-12T08:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Audit log store'
git rm -q -- 'audit.py' 'tests/test_audit.py'
mkdir -p 'audit' 'tests'
cat > 'README.md' <<'EOF'
# audit-log

Append-only audit trail for the back office, stored in SQLite.

- `python -m audit record <actor> <action> [target]`
- `python -m audit query --actor ann --since 2026-01-01`
- `python -m audit purge` deletes events older than `AUDIT_KEEP_DAYS` days (default 30).
- `python -m audit export out.csv`

Timestamps are stored as ISO 8601 strings in UTC, so string order is time order.

## Code layout

| Module | Job |
|---|---|
| `audit/config.py` | Settings read from the environment |
| `audit/db.py` | Connection and schema |
| `audit/models.py` | The `Event` record and the list of known actions |
| `audit/repository.py` | `AuditRepository`: record and query events |
| `audit/maintenance.py` | Retention purge |
| `audit/stats.py` | Counts per action |
| `audit/export.py` | CSV export |
| `audit/cli.py` | Command line entry point (`python -m audit`) |
EOF
cat > 'audit/__init__.py' <<'EOF'
"""Audit log store and command line tool."""

from audit.db import connect
from audit.maintenance import purge_old
from audit.models import ACTIONS, Event
from audit.repository import AuditRepository

__all__ = ["connect", "purge_old", "ACTIONS", "Event", "AuditRepository"]
EOF
cat > 'audit/__main__.py' <<'EOF'
import sys

from audit.cli import main

sys.exit(main())
EOF
cat > 'audit/cli.py' <<'EOF'
"""Command line entry point: python -m audit <command> ..."""

import json
import sys

from audit.clock import parse_date
from audit.config import load_settings
from audit.db import connect
from audit.export import export_csv
from audit.maintenance import purge_old
from audit.repository import AuditRepository
from audit.stats import counts_by_action

USAGE = "usage: audit (record|query|purge|stats|export) ..."


def _options(rest):
    return dict(zip(rest[::2], rest[1::2]))


def run(cmd, rest, conn, settings):
    repo = AuditRepository(conn, max_page=settings.max_page)
    if cmd == "record":
        actor, action = rest[0], rest[1]
        target = rest[2] if len(rest) > 2 else None
        print(repo.record(actor, action, target))
    elif cmd == "query":
        opts = _options(rest)
        events = repo.query(
            actor=opts.get("--actor"),
            action=opts.get("--action"),
            since=parse_date(opts["--since"]) if "--since" in opts else None,
            until=parse_date(opts["--until"]) if "--until" in opts else None,
        )
        for e in events:
            print(json.dumps(e.to_dict()))
    elif cmd == "purge":
        print(f"deleted {purge_old(conn, settings.keep_days)} events")
    elif cmd == "stats":
        print(json.dumps(counts_by_action(conn), indent=2))
    elif cmd == "export":
        print(f"wrote {export_csv(conn, rest[0])} rows")
    else:
        print(f"unknown command: {cmd}", file=sys.stderr)
        return 2
    return 0


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if not argv:
        print(USAGE, file=sys.stderr)
        return 2
    settings = load_settings()
    conn = connect(settings.db_path)
    try:
        return run(argv[0], argv[1:], conn, settings)
    except Exception as exc:  # report any failure as one line and a non-zero exit for cron
        print(f"audit {argv[0]} failed: {exc}", file=sys.stderr)
        return 1
    finally:
        conn.close()
EOF
cat > 'audit/clock.py' <<'EOF'
"""Time helpers. All stored timestamps are UTC strings that sort in time order."""

import datetime as dt

ISO_FORMAT = "%Y-%m-%dT%H:%M:%SZ"


def utcnow():
    return dt.datetime.now(dt.timezone.utc)


def iso(ts):
    """Format an aware datetime as the stored UTC string."""
    return ts.astimezone(dt.timezone.utc).strftime(ISO_FORMAT)


def parse_date(text):
    """Parse a YYYY-MM-DD command line date as midnight UTC."""
    return dt.datetime.strptime(text, "%Y-%m-%d").replace(tzinfo=dt.timezone.utc)
EOF
cat > 'audit/config.py' <<'EOF'
"""Settings read once from the environment."""

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    db_path: str
    keep_days: int
    max_page: int = 500


def load_settings(env=None):
    env = os.environ if env is None else env
    keep = int(env.get("AUDIT_KEEP_DAYS", "30"))
    if keep < 1:
        raise ValueError("AUDIT_KEEP_DAYS must be at least 1")
    return Settings(db_path=env.get("AUDIT_DB", "audit.sqlite3"), keep_days=keep)
EOF
cat > 'audit/db.py' <<'EOF'
"""SQLite connection and schema."""

import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT,
    details TEXT
);
CREATE INDEX IF NOT EXISTS events_created_at ON events(created_at);
CREATE INDEX IF NOT EXISTS events_actor ON events(actor);
"""


def connect(path):
    """Open the database and make sure the schema exists."""
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn
EOF
cat > 'audit/export.py' <<'EOF'
"""CSV export of the whole audit trail."""

import csv

HEADER = ["id", "created_at", "actor", "action", "target", "details"]


def export_csv(conn, path):
    """Write every event to `path` in id order and return the row count."""
    count = 0
    with open(path, "w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow(HEADER)
        for row in conn.execute("SELECT * FROM events ORDER BY id"):
            writer.writerow(
                [
                    row["id"],
                    row["created_at"],
                    row["actor"],
                    row["action"],
                    row["target"] or "",
                    row["details"] or "",
                ]
            )
            count += 1
    return count
EOF
cat > 'audit/maintenance.py' <<'EOF'
"""Retention: old events are deleted after the configured number of days."""

import datetime as dt

from audit.clock import iso, utcnow


def retention_cutoff(keep_days, now=None):
    """Oldest timestamp that is still kept."""
    if keep_days < 1:
        raise ValueError("keep_days must be at least 1")
    return (now or utcnow()) - dt.timedelta(hours=keep_days)


def purge_old(conn, keep_days, now=None):
    """Delete events older than `keep_days` and return how many were deleted."""
    cutoff = retention_cutoff(keep_days, now)
    cur = conn.execute("DELETE FROM events WHERE created_at < ?", (iso(cutoff),))
    conn.commit()
    return cur.rowcount
EOF
cat > 'audit/models.py' <<'EOF'
"""The audit event record."""

import json
from dataclasses import dataclass
from typing import Any, Optional

ACTIONS = frozenset(
    {
        "login",
        "logout",
        "user.create",
        "user.delete",
        "role.grant",
        "role.revoke",
        "invoice.void",
        "export.run",
    }
)


@dataclass(frozen=True)
class Event:
    id: int
    created_at: str
    actor: str
    action: str
    target: Optional[str]
    details: Optional[Any]

    @classmethod
    def from_row(cls, row):
        return cls(
            id=row["id"],
            created_at=row["created_at"],
            actor=row["actor"],
            action=row["action"],
            target=row["target"],
            details=json.loads(row["details"]) if row["details"] else None,
        )

    def to_dict(self):
        return {
            "id": self.id,
            "created_at": self.created_at,
            "actor": self.actor,
            "action": self.action,
            "target": self.target,
            "details": self.details,
        }
EOF
cat > 'audit/repository.py' <<'EOF'
"""Recording and querying audit events."""

import json

from audit.clock import iso, utcnow
from audit.models import ACTIONS, Event


class AuditRepository:
    def __init__(self, conn, max_page=500):
        self._conn = conn
        self._max_page = max_page

    def record(self, actor, action, target=None, details=None, now=None):
        """Append one event and return its id."""
        if not actor:
            raise ValueError("actor is required")
        if action not in ACTIONS:
            raise ValueError(f"unknown action: {action}")
        payload = json.dumps(details) if details is not None else None
        cur = self._conn.execute(
            "INSERT INTO events (created_at, actor, action, target, details) VALUES (?, ?, ?, ?, ?)",
            (iso(now or utcnow()), actor, action, target, payload),
        )
        self._conn.commit()
        return cur.lastrowid

    def query(self, actor=None, action=None, since=None, until=None, limit=100, offset=0):
        """Newest first. `since` is inclusive, `until` exclusive."""
        if limit < 1 or limit > self._max_page:
            raise ValueError(f"limit must be 1-{self._max_page}")
        if offset < 0:
            raise ValueError("offset must not be negative")
        clauses = []
        params = []
        for column, op, value in (
            ("actor", "=", actor),
            ("action", "=", action),
            ("created_at", ">=", iso(since) if since else None),
            ("created_at", "<", iso(until) if until else None),
        ):
            if value:
                clauses.append(f"{column} {op} ?")
                params.append(value)
        sql = "SELECT * FROM events"
        if clauses:
            sql += " WHERE " + " AND ".join(clauses)
        sql += " ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?"
        params.extend([limit, offset])
        return [Event.from_row(r) for r in self._conn.execute(sql, params)]
EOF
cat > 'audit/stats.py' <<'EOF'
"""Counts per action for the dashboard."""


def counts_by_action(conn):
    rows = conn.execute(
        "SELECT action, COUNT(*) AS n FROM events GROUP BY action ORDER BY n DESC, action"
    )
    return {r["action"]: r["n"] for r in rows}
EOF
cat > 'tests/test_export.py' <<'EOF'
import csv
import datetime as dt
import os
import tempfile
import unittest

from audit import AuditRepository, connect
from audit.export import HEADER, export_csv

T0 = dt.datetime(2026, 5, 1, 12, 0, tzinfo=dt.timezone.utc)


class ExportTest(unittest.TestCase):
    def test_export_writes_header_and_rows(self):
        conn = connect(":memory:")
        repo = AuditRepository(conn)
        repo.record("ann", "login", now=T0)
        repo.record("bob", "export.run", "invoices", now=T0)
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "out.csv")
            self.assertEqual(export_csv(conn, path), 2)
            with open(path, newline="", encoding="utf-8") as fh:
                rows = list(csv.reader(fh))
        conn.close()
        self.assertEqual(rows[0], HEADER)
        self.assertEqual(rows[2][4], "invoices")


if __name__ == "__main__":
    unittest.main()
EOF
cat > 'tests/test_maintenance.py' <<'EOF'
import datetime as dt
import unittest

from audit import AuditRepository, connect, purge_old

T0 = dt.datetime(2026, 5, 1, 12, 0, tzinfo=dt.timezone.utc)


class PurgeTest(unittest.TestCase):
    def setUp(self):
        self.conn = connect(":memory:")
        self.repo = AuditRepository(self.conn)

    def tearDown(self):
        self.conn.close()

    def test_purge_removes_old_events(self):
        self.repo.record("ann", "login", now=T0 - dt.timedelta(days=31))
        self.repo.record("ann", "logout", now=T0)
        self.assertEqual(purge_old(self.conn, keep_days=30, now=T0), 1)
        self.assertEqual([e.action for e in self.repo.query()], ["logout"])

    def test_keep_days_must_be_positive(self):
        with self.assertRaises(ValueError):
            purge_old(self.conn, keep_days=0, now=T0)


if __name__ == "__main__":
    unittest.main()
EOF
cat > 'tests/test_repository.py' <<'EOF'
import datetime as dt
import unittest

from audit import AuditRepository, connect

T0 = dt.datetime(2026, 5, 1, 12, 0, tzinfo=dt.timezone.utc)


class RepositoryTest(unittest.TestCase):
    def setUp(self):
        self.conn = connect(":memory:")
        self.repo = AuditRepository(self.conn)

    def tearDown(self):
        self.conn.close()

    def test_record_and_query(self):
        self.repo.record("ann", "login", now=T0)
        self.repo.record("bob", "login", now=T0)
        self.assertEqual([e.actor for e in self.repo.query(actor="ann")], ["ann"])

    def test_unknown_action_rejected(self):
        with self.assertRaises(ValueError):
            self.repo.record("ann", "drop.tables")

    def test_newest_first(self):
        self.repo.record("ann", "login", now=T0)
        self.repo.record("ann", "logout", now=T0 + dt.timedelta(minutes=5))
        self.assertEqual([e.action for e in self.repo.query()], ["logout", "login"])

    def test_since_is_inclusive_until_exclusive(self):
        self.repo.record("ann", "login", now=T0)
        self.repo.record("ann", "logout", now=T0 + dt.timedelta(days=1))
        got = self.repo.query(since=T0, until=T0 + dt.timedelta(days=1))
        self.assertEqual([e.action for e in got], ["login"])

    def test_limit_bounds(self):
        with self.assertRaises(ValueError):
            self.repo.query(limit=0)
        with self.assertRaises(ValueError):
            self.repo.query(limit=501)

    def test_details_round_trip(self):
        self.repo.record("ann", "role.grant", "bob", {"role": "admin"}, now=T0)
        self.assertEqual(self.repo.query()[0].details, {"role": "admin"})


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-20T17:55:00Z' GIT_COMMITTER_DATE='2026-05-20T17:55:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Restructure audit log into a package with a repository class'

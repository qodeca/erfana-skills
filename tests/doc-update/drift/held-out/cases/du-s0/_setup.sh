#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf '_setup.sh\n' >> .git/info/exclude
export GIT_AUTHOR_NAME='Dana Kowal' GIT_AUTHOR_EMAIL='dana.kowal@example.invalid' GIT_COMMITTER_NAME='Dana Kowal' GIT_COMMITTER_EMAIL='dana.kowal@example.invalid'
mkdir -p 'deploy' 'docs' 'nightjob' 'tests'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 1.2.0

- Added `--list` to print the run order.
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

nightjob is a stdlib-only Python batch runner: `nightjob/config.py` (job file, defaults), `nightjob/runner.py` (ordering, retries, worker pool), `nightjob/cli.py` (arguments, lock, exit codes).

- Test: `python3 -m unittest discover -s tests`
- The lock file is `/tmp/nightjob.lock`; never remove it while a run is active.
- Exit codes: 0 when every job passed, 2 when another run holds the lock, exit code 1 for a partial failure – the monitoring check depends on them.
DOCFILE_EOF
cat > 'CONTRIBUTING.md' <<'DOCFILE_EOF'
# Contributing

- Use Python 3.11 or later; do not add third-party packages.
- Run `python3 -m unittest discover -s tests` before pushing.
- A change to job file keys needs a matching change in docs/configuration.md.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# nightjob

Runs the nightly batch jobs (exports, clean-ups, report builds) in dependency order, with retries, from one systemd timer. Needs Python 3.11 or later; standard library only.

    nightjob --list
    nightjob --only export-orders

Jobs are defined in `/etc/nightjob/jobs.ini`. Each failing job gets 2 retries by default; if any job still fails, nightjob ends with exit code 1.

Docs: [configuration](docs/configuration.md), [command line](docs/cli.md), [operations](docs/operations.md), [troubleshooting](docs/troubleshooting.md), [architecture](docs/architecture.md), [deployment files](deploy/README.md), [contributing](CONTRIBUTING.md).
DOCFILE_EOF
cat > 'deploy/README.md' <<'DOCFILE_EOF'
# Deployment files

- `nightjob-run.service` – runs `nightjob` once as user `batch`, with `NIGHTJOB_CONFIG=/etc/nightjob/jobs.ini`.
- `nightjob-run.timer` – starts the service at 01:30 daily; `Persistent=true` catches up after downtime.

Install: copy both files to `/etc/systemd/system/`, then run `systemctl enable --now nightjob-run.timer`.
DOCFILE_EOF
cat > 'deploy/nightjob-run.service' <<'DOCFILE_EOF'
[Unit]
Description=nightjob batch run

[Service]
Type=oneshot
User=batch
Environment=NIGHTJOB_CONFIG=/etc/nightjob/jobs.ini
ExecStart=/usr/local/bin/nightjob
DOCFILE_EOF
cat > 'deploy/nightjob-run.timer' <<'DOCFILE_EOF'
[Unit]
Description=Nightly nightjob run

[Timer]
OnCalendar=*-*-* 01:30:00
Persistent=true
Unit=nightjob-run.service

[Install]
WantedBy=timers.target
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# Architecture

1. `config.load_jobs` reads `/etc/nightjob/jobs.ini` into `Job` records.
2. `runner.order` sorts them so every job comes after the jobs in its `after` list, and rejects cycles and unknown names.
3. `runner.run_all` runs the jobs in waves: every job whose dependencies have finished runs in a thread pool sized by `NIGHTJOB_PARALLEL`. A job whose dependency failed is skipped and counted as failed.
4. Each job gets 2 retries unless its entry sets `retries`.
DOCFILE_EOF
cat > 'docs/cli.md' <<'DOCFILE_EOF'
# Command line

    nightjob [--config PATH] [--list] [--only NAME ...]

- `--list` – print the jobs in run order and exit.
- `--only NAME ...` – run only the named jobs; their `after` links to jobs not named are ignored.
- `--config PATH` – job file (default `/etc/nightjob/jobs.ini`).

Exit codes: 0 when every job passed; 2 when another run holds `/tmp/nightjob.lock`; exit code 1 when at least one job failed or was skipped.
DOCFILE_EOF
cat > 'docs/configuration.md' <<'DOCFILE_EOF'
# Configuration

nightjob reads `/etc/nightjob/jobs.ini`; override the path with `NIGHTJOB_CONFIG` or `--config`.

Each section is one job:

    [export-orders]
    command = /opt/shop/bin/export-orders --since yesterday
    retries = 3

    [build-reports]
    command = /opt/shop/bin/build-reports
    after = export-orders

| Key | Meaning | Default |
|---|---|---|
| `command` | Program and arguments | required |
| `retries` | Extra attempts after a failure | 2 retries |
| `after` | Jobs that must succeed first | none |

Parallelism: `NIGHTJOB_PARALLEL` sets how many jobs run at once (default 2, minimum 1).
DOCFILE_EOF
cat > 'docs/operations.md' <<'DOCFILE_EOF'
# Operations

The timer `nightjob-run.timer` starts a run at 01:30 every night (see [deploy/](../deploy/README.md)).

Re-run one failed job by hand:

    sudo -u batch nightjob --only build-reports

A run that is still going holds `/tmp/nightjob.lock`; a second run exits with code 2 at once rather than queueing.

For a heavy night (month end), raise parallelism with `NIGHTJOB_PARALLEL=4` in the service environment.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**"another run holds ..."** – check `systemctl status nightjob-run.timer` and the service. The lock is an advisory lock on `/tmp/nightjob.lock`, released when the process ends, so a lock file left behind after a crash does not block the next run.

**Job file not found** – the default is `/etc/nightjob/jobs.ini`; under systemd, `NIGHTJOB_CONFIG` from the unit file wins.

**Monitoring reports exit code 1** – at least one job failed after its retries; the log names it.

**Everything runs one at a time** – `NIGHTJOB_PARALLEL` is set to 1 (the default is 2).
DOCFILE_EOF
cat > 'nightjob/__init__.py' <<'DOCFILE_EOF'
"""nightjob: nightly batch runner."""
DOCFILE_EOF
cat > 'nightjob/cli.py' <<'DOCFILE_EOF'
"""Command line entry point."""
import argparse
import fcntl
import logging
import sys

from . import config, runner

EXIT_LOCKED = 2
EXIT_PARTIAL = 1


def main(argv=None):
    ap = argparse.ArgumentParser(prog="nightjob")
    ap.add_argument("--only", dest="names", nargs="+", metavar="NAME",
                    help="run only these jobs; links to jobs not named are ignored")
    ap.add_argument("--list", action="store_true", help="print the jobs in run order and exit")
    ap.add_argument("--config", default=config.CONFIG_PATH)
    args = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

    jobs = config.load_jobs(args.config)
    if args.names:
        jobs = [j for j in jobs if j.name in args.names]
        for job in jobs:
            job.after = [d for d in job.after if d in args.names]
    if args.list:
        for job in runner.order(jobs):
            print(job.name)
        return 0

    with open(config.LOCK_PATH, "w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print(f"nightjob: another run holds {config.LOCK_PATH}", file=sys.stderr)
            return EXIT_LOCKED
        failed = runner.run_all(jobs, config.workers())
    if failed:
        print("failed: " + ", ".join(sorted(failed)), file=sys.stderr)
        return EXIT_PARTIAL
    return 0


if __name__ == "__main__":
    sys.exit(main())
DOCFILE_EOF
cat > 'nightjob/config.py' <<'DOCFILE_EOF'
"""Job definitions and runner settings."""
import os
import configparser
from dataclasses import dataclass, field

CONFIG_PATH = os.environ.get("NIGHTJOB_CONFIG", "/etc/nightjob/jobs.ini")
LOCK_PATH = "/tmp/nightjob.lock"
DEFAULT_RETRIES = 2


@dataclass
class Job:
    name: str
    command: list
    retries: int = DEFAULT_RETRIES
    after: list = field(default_factory=list)


def workers(env=os.environ):
    return max(1, int(env.get("NIGHTJOB_PARALLEL", "2")))


def load_jobs(path=CONFIG_PATH):
    parser = configparser.ConfigParser()
    if not parser.read(path):
        raise FileNotFoundError(path)
    jobs = []
    for name in parser.sections():
        sec = parser[name]
        jobs.append(Job(
            name=name,
            command=sec["command"].split(),
            retries=sec.getint("retries", DEFAULT_RETRIES),
            after=[a.strip() for a in sec.get("after", "").split(",") if a.strip()],
        ))
    return jobs
DOCFILE_EOF
cat > 'nightjob/runner.py' <<'DOCFILE_EOF'
"""Run jobs in dependency order with retries."""
import logging
import subprocess
from concurrent.futures import ThreadPoolExecutor

log = logging.getLogger("nightjob")


def order(jobs):
    by_name = {j.name: j for j in jobs}
    done, out = set(), []

    def visit(job, path):
        if job.name in done:
            return
        if job.name in path:
            raise ValueError("dependency cycle: " + " -> ".join(path + [job.name]))
        for dep in job.after:
            if dep not in by_name:
                raise ValueError(f"{job.name}: unknown dependency {dep}")
            visit(by_name[dep], path + [job.name])
        done.add(job.name)
        out.append(job)

    for job in jobs:
        visit(job, [])
    return out


def run_one(job):
    for attempt in range(1, job.retries + 2):
        result = subprocess.run(job.command, capture_output=True, text=True)
        if result.returncode == 0:
            return True
        log.warning("%s failed (attempt %d): %s", job.name, attempt, result.stderr.strip()[:200])
    return False


def run_all(jobs, workers):
    failed, finished = set(), set()
    pending = order(jobs)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        while pending:
            ready = [j for j in pending if all(d in finished for d in j.after)]
            pending = [j for j in pending if j not in ready]
            runnable = []
            for job in ready:
                if any(d in failed for d in job.after):
                    log.error("%s skipped: a dependency failed", job.name)
                    failed.add(job.name)
                else:
                    runnable.append(job)
            for job, ok in zip(runnable, pool.map(run_one, runnable)):
                if not ok:
                    failed.add(job.name)
            finished.update(j.name for j in ready)
    return failed
DOCFILE_EOF
cat > 'pyproject.toml' <<'DOCFILE_EOF'
[project]
name = "nightjob"
version = "1.2.0"
description = "Nightly batch jobs in dependency order"
requires-python = ">=3.11"
dependencies = []

[project.scripts]
nightjob = "nightjob.cli:main"
DOCFILE_EOF
cat > 'tests/__init__.py' <<'DOCFILE_EOF'

DOCFILE_EOF
cat > 'tests/test_runner.py' <<'DOCFILE_EOF'
import unittest

from nightjob.config import Job
from nightjob.runner import order


class OrderTest(unittest.TestCase):
    def test_dependencies_first(self):
        jobs = [Job("b", ["true"], after=["a"]), Job("a", ["true"])]
        self.assertEqual([j.name for j in order(jobs)], ["a", "b"])

    def test_cycle(self):
        jobs = [Job("a", ["true"], after=["b"]), Job("b", ["true"], after=["a"])]
        with self.assertRaises(ValueError):
            order(jobs)


if __name__ == "__main__":
    unittest.main()
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-09-10T08:45:00+02:00' GIT_COMMITTER_DATE='2026-09-10T08:45:00+02:00' git -c commit.gpgsign=false commit -q -m 'feat: add --list to print the run order'
mkdir -p 'deploy' 'docs' 'nightjob'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 2.0.0

- Breaking: jobs are read from `/etc/nightjob/jobs.toml` in TOML (`[job.<name>]` tables); `jobs.ini` is no longer read.
- `NIGHTJOB_PARALLEL` is now `NIGHTJOB_WORKERS`.
- The default number of retries is now 4 (was 2).

## 1.2.0

- Added `--list` to print the run order.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# nightjob

Runs the nightly batch jobs (exports, clean-ups, report builds) in dependency order, with retries, from one systemd timer. Needs Python 3.11 or later; standard library only.

    nightjob --list
    nightjob --only export-orders

Jobs are defined in `/etc/nightjob/jobs.toml`. Each failing job gets 4 retries by default; if any job still fails, nightjob ends with exit code 1.

Docs: [configuration](docs/configuration.md), [command line](docs/cli.md), [operations](docs/operations.md), [troubleshooting](docs/troubleshooting.md), [architecture](docs/architecture.md), [deployment files](deploy/README.md), [contributing](CONTRIBUTING.md).
DOCFILE_EOF
cat > 'deploy/README.md' <<'DOCFILE_EOF'
# Deployment files

- `nightjob-run.service` – runs `nightjob` once as user `batch`, with `NIGHTJOB_CONFIG=/etc/nightjob/jobs.toml`.
- `nightjob-run.timer` – starts the service at 01:30 daily; `Persistent=true` catches up after downtime.

Install: copy both files to `/etc/systemd/system/`, then run `systemctl enable --now nightjob-run.timer`.
DOCFILE_EOF
cat > 'deploy/nightjob-run.service' <<'DOCFILE_EOF'
[Unit]
Description=nightjob batch run

[Service]
Type=oneshot
User=batch
Environment=NIGHTJOB_CONFIG=/etc/nightjob/jobs.toml
ExecStart=/usr/local/bin/nightjob
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# Architecture

1. `config.load_jobs` reads `/etc/nightjob/jobs.toml` into `Job` records.
2. `runner.order` sorts them so every job comes after the jobs in its `after` list, and rejects cycles and unknown names.
3. `runner.run_all` runs the jobs in waves: every job whose dependencies have finished runs in a thread pool sized by `NIGHTJOB_WORKERS`. A job whose dependency failed is skipped and counted as failed.
4. Each job gets 4 retries unless its entry sets `retries`.
DOCFILE_EOF
cat > 'docs/cli.md' <<'DOCFILE_EOF'
# Command line

    nightjob [--config PATH] [--list] [--only NAME ...]

- `--list` – print the jobs in run order and exit.
- `--only NAME ...` – run only the named jobs; their `after` links to jobs not named are ignored.
- `--config PATH` – job file (default `/etc/nightjob/jobs.toml`).

Exit codes: 0 when every job passed; 2 when another run holds `/tmp/nightjob.lock`; exit code 1 when at least one job failed or was skipped.
DOCFILE_EOF
cat > 'docs/configuration.md' <<'DOCFILE_EOF'
# Configuration

nightjob reads `/etc/nightjob/jobs.toml`; override the path with `NIGHTJOB_CONFIG` or `--config`.

Each `[job.<name>]` table is one job:

    [job.export-orders]
    command = ["/opt/shop/bin/export-orders", "--since", "yesterday"]
    retries = 3

    [job.build-reports]
    command = ["/opt/shop/bin/build-reports"]
    after = ["export-orders"]

| Key | Meaning | Default |
|---|---|---|
| `command` | Program and arguments | required |
| `retries` | Extra attempts after a failure | 4 retries |
| `after` | Jobs that must succeed first | none |

Parallelism: `NIGHTJOB_WORKERS` sets how many jobs run at once (default 2, minimum 1).
DOCFILE_EOF
cat > 'docs/operations.md' <<'DOCFILE_EOF'
# Operations

The timer `nightjob-run.timer` starts a run at 01:30 every night (see [deploy/](../deploy/README.md)).

Re-run one failed job by hand:

    sudo -u batch nightjob --only build-reports

A run that is still going holds `/tmp/nightjob.lock`; a second run exits with code 2 at once rather than queueing.

For a heavy night (month end), raise parallelism with `NIGHTJOB_WORKERS=4` in the service environment.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**"another run holds ..."** – check `systemctl status nightjob-run.timer` and the service. The lock is an advisory lock on `/tmp/nightjob.lock`, released when the process ends, so a lock file left behind after a crash does not block the next run.

**Job file not found** – the default is `/etc/nightjob/jobs.toml`; under systemd, `NIGHTJOB_CONFIG` from the unit file wins.

**Monitoring reports exit code 1** – at least one job failed after its retries; the log names it.

**Everything runs one at a time** – `NIGHTJOB_WORKERS` is set to 1 (the default is 2).
DOCFILE_EOF
cat > 'nightjob/config.py' <<'DOCFILE_EOF'
"""Job definitions and runner settings."""
import os
import tomllib
from dataclasses import dataclass, field

CONFIG_PATH = os.environ.get("NIGHTJOB_CONFIG", "/etc/nightjob/jobs.toml")
LOCK_PATH = "/tmp/nightjob.lock"
DEFAULT_RETRIES = 4


@dataclass
class Job:
    name: str
    command: list
    retries: int = DEFAULT_RETRIES
    after: list = field(default_factory=list)


def workers(env=os.environ):
    return max(1, int(env.get("NIGHTJOB_WORKERS", "2")))


def load_jobs(path=CONFIG_PATH):
    with open(path, "rb") as fh:
        data = tomllib.load(fh)
    jobs = []
    for name, spec in data.get("job", {}).items():
        jobs.append(Job(
            name=name,
            command=list(spec["command"]),
            retries=int(spec.get("retries", DEFAULT_RETRIES)),
            after=list(spec.get("after", [])),
        ))
    return jobs
DOCFILE_EOF
cat > 'pyproject.toml' <<'DOCFILE_EOF'
[project]
name = "nightjob"
version = "2.0.0"
description = "Nightly batch jobs in dependency order"
requires-python = ">=3.11"
dependencies = []

[project.scripts]
nightjob = "nightjob.cli:main"
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-11-19T17:25:00+01:00' GIT_COMMITTER_DATE='2026-11-19T17:25:00+01:00' git -c commit.gpgsign=false commit -q -m 'feat!: read jobs from TOML, rename NIGHTJOB_PARALLEL, 4 retries by default'
mkdir -p 'deploy' 'docs' 'nightjob'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 3.0.0

- Breaking: `--only` is now `--select`.
- The lock file moved to `/run/nightjob/nightjob.lock` (was `/tmp/nightjob.lock`); the service unit creates the directory.
- A partial failure now exits with 3 (was 1), so it can be told apart from a crash.

## 2.0.0

- Breaking: jobs are read from `/etc/nightjob/jobs.toml` in TOML (`[job.<name>]` tables); `jobs.ini` is no longer read.
- `NIGHTJOB_PARALLEL` is now `NIGHTJOB_WORKERS`.
- The default number of retries is now 4 (was 2).

## 1.2.0

- Added `--list` to print the run order.
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

nightjob is a stdlib-only Python batch runner: `nightjob/config.py` (job file, defaults), `nightjob/runner.py` (ordering, retries, worker pool), `nightjob/cli.py` (arguments, lock, exit codes).

- Test: `python3 -m unittest discover -s tests`
- The lock file is `/run/nightjob/nightjob.lock`; never remove it while a run is active.
- Exit codes: 0 when every job passed, 2 when another run holds the lock, exit code 3 for a partial failure – the monitoring check depends on them.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# nightjob

Runs the nightly batch jobs (exports, clean-ups, report builds) in dependency order, with retries, from one systemd timer. Needs Python 3.11 or later; standard library only.

    nightjob --list
    nightjob --select export-orders

Jobs are defined in `/etc/nightjob/jobs.toml`. Each failing job gets 4 retries by default; if any job still fails, nightjob ends with exit code 3.

Docs: [configuration](docs/configuration.md), [command line](docs/cli.md), [operations](docs/operations.md), [troubleshooting](docs/troubleshooting.md), [architecture](docs/architecture.md), [deployment files](deploy/README.md), [contributing](CONTRIBUTING.md).
DOCFILE_EOF
cat > 'deploy/nightjob-run.service' <<'DOCFILE_EOF'
[Unit]
Description=nightjob batch run

[Service]
Type=oneshot
User=batch
RuntimeDirectory=nightjob
Environment=NIGHTJOB_CONFIG=/etc/nightjob/jobs.toml
ExecStart=/usr/local/bin/nightjob
DOCFILE_EOF
cat > 'docs/cli.md' <<'DOCFILE_EOF'
# Command line

    nightjob [--config PATH] [--list] [--select NAME ...]

- `--list` – print the jobs in run order and exit.
- `--select NAME ...` – run only the named jobs; their `after` links to jobs not named are ignored.
- `--config PATH` – job file (default `/etc/nightjob/jobs.toml`).

Exit codes: 0 when every job passed; 2 when another run holds `/run/nightjob/nightjob.lock`; exit code 3 when at least one job failed or was skipped.
DOCFILE_EOF
cat > 'docs/operations.md' <<'DOCFILE_EOF'
# Operations

The timer `nightjob-run.timer` starts a run at 01:30 every night (see [deploy/](../deploy/README.md)).

Re-run one failed job by hand:

    sudo -u batch nightjob --select build-reports

A run that is still going holds `/run/nightjob/nightjob.lock`; a second run exits with code 2 at once rather than queueing.

For a heavy night (month end), raise parallelism with `NIGHTJOB_WORKERS=4` in the service environment.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**"another run holds ..."** – check `systemctl status nightjob-run.timer` and the service. The lock is an advisory lock on `/run/nightjob/nightjob.lock`, released when the process ends, so a lock file left behind after a crash does not block the next run.

**Job file not found** – the default is `/etc/nightjob/jobs.toml`; under systemd, `NIGHTJOB_CONFIG` from the unit file wins.

**Monitoring reports exit code 3** – at least one job failed after its retries; the log names it.

**Everything runs one at a time** – `NIGHTJOB_WORKERS` is set to 1 (the default is 2).
DOCFILE_EOF
cat > 'nightjob/cli.py' <<'DOCFILE_EOF'
"""Command line entry point."""
import argparse
import fcntl
import logging
import sys

from . import config, runner

EXIT_LOCKED = 2
EXIT_PARTIAL = 3


def main(argv=None):
    ap = argparse.ArgumentParser(prog="nightjob")
    ap.add_argument("--select", dest="names", nargs="+", metavar="NAME",
                    help="run only these jobs; links to jobs not named are ignored")
    ap.add_argument("--list", action="store_true", help="print the jobs in run order and exit")
    ap.add_argument("--config", default=config.CONFIG_PATH)
    args = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

    jobs = config.load_jobs(args.config)
    if args.names:
        jobs = [j for j in jobs if j.name in args.names]
        for job in jobs:
            job.after = [d for d in job.after if d in args.names]
    if args.list:
        for job in runner.order(jobs):
            print(job.name)
        return 0

    with open(config.LOCK_PATH, "w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print(f"nightjob: another run holds {config.LOCK_PATH}", file=sys.stderr)
            return EXIT_LOCKED
        failed = runner.run_all(jobs, config.workers())
    if failed:
        print("failed: " + ", ".join(sorted(failed)), file=sys.stderr)
        return EXIT_PARTIAL
    return 0


if __name__ == "__main__":
    sys.exit(main())
DOCFILE_EOF
cat > 'nightjob/config.py' <<'DOCFILE_EOF'
"""Job definitions and runner settings."""
import os
import tomllib
from dataclasses import dataclass, field

CONFIG_PATH = os.environ.get("NIGHTJOB_CONFIG", "/etc/nightjob/jobs.toml")
LOCK_PATH = "/run/nightjob/nightjob.lock"
DEFAULT_RETRIES = 4


@dataclass
class Job:
    name: str
    command: list
    retries: int = DEFAULT_RETRIES
    after: list = field(default_factory=list)


def workers(env=os.environ):
    return max(1, int(env.get("NIGHTJOB_WORKERS", "2")))


def load_jobs(path=CONFIG_PATH):
    with open(path, "rb") as fh:
        data = tomllib.load(fh)
    jobs = []
    for name, spec in data.get("job", {}).items():
        jobs.append(Job(
            name=name,
            command=list(spec["command"]),
            retries=int(spec.get("retries", DEFAULT_RETRIES)),
            after=list(spec.get("after", [])),
        ))
    return jobs
DOCFILE_EOF
cat > 'pyproject.toml' <<'DOCFILE_EOF'
[project]
name = "nightjob"
version = "3.0.0"
description = "Nightly batch jobs in dependency order"
requires-python = ">=3.11"
dependencies = []

[project.scripts]
nightjob = "nightjob.cli:main"
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-12-03T12:10:00+01:00' GIT_COMMITTER_DATE='2026-12-03T12:10:00+01:00' git -c commit.gpgsign=false commit -q -m 'feat!: rename --only to --select, move the lock file, exit 3 on partial failure'

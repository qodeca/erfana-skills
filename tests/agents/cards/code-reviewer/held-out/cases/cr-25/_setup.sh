#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'tests' 'wallet'
: > 'tests/__init__.py'
cat > 'tests/test_transfers.py' <<'EOF'
import unittest

from wallet.ledger import FrozenAccount, Ledger
from wallet.transfers import transfer


class TransferTest(unittest.TestCase):
    def setUp(self):
        self.ledger = Ledger()
        self.ledger.open("ann", 10_000)
        self.ledger.open("bob", 0)

    def test_moves_money(self):
        transfer(self.ledger, "ann", "bob", 2_500)
        self.assertEqual(self.ledger.balances, {"ann": 7_500, "bob": 2_500})

    def test_frozen_target_refunds_source(self):
        self.ledger.frozen.add("bob")
        with self.assertRaises(FrozenAccount):
            transfer(self.ledger, "ann", "bob", 2_500)
        self.assertEqual(self.ledger.balances["ann"], 10_000)


if __name__ == "__main__":
    unittest.main()
EOF
: > 'wallet/__init__.py'
cat > 'wallet/ledger.py' <<'EOF'
class LedgerError(Exception):
    pass


class FrozenAccount(LedgerError):
    pass


class InsufficientFunds(LedgerError):
    pass


class Ledger:
    """In-process ledger. Balances are integer cents."""

    def __init__(self):
        self.balances = {}
        self.frozen = set()
        self.history = []

    def open(self, account, cents=0):
        self.balances[account] = cents

    def debit(self, account, cents):
        if account in self.frozen:
            raise FrozenAccount(account)
        if self.balances[account] < cents:
            raise InsufficientFunds(account)
        self.balances[account] -= cents
        self.history.append(("debit", account, cents))

    def credit(self, account, cents):
        if account in self.frozen:
            raise FrozenAccount(account)
        if account not in self.balances:
            raise LedgerError(f"no such account: {account}")
        self.balances[account] += cents
        self.history.append(("credit", account, cents))
EOF
cat > 'wallet/transfers.py' <<'EOF'
from wallet.ledger import LedgerError


def transfer(ledger, source, target, cents):
    """Move money between two accounts. Raises LedgerError when it cannot."""
    if cents <= 0:
        raise ValueError("amount must be positive")
    if source == target:
        raise ValueError("source and target are the same account")
    ledger.debit(source, cents)
    try:
        ledger.credit(target, cents)
    except LedgerError:
        ledger.credit(source, cents)
        raise
    return True
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-14T08:00:00Z' GIT_COMMITTER_DATE='2026-09-14T08:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Wallet ledger with transfers'
mkdir -p 'tests' 'wallet'
cat > 'tests/test_transfers.py' <<'EOF'
import unittest

from wallet.ledger import Ledger
from wallet.transfers import transfer
from wallet.worker import run_jobs


class TransferTest(unittest.TestCase):
    def setUp(self):
        self.ledger = Ledger()
        self.ledger.open("ann", 10_000)
        self.ledger.open("bob", 0)

    def test_moves_money(self):
        self.assertTrue(transfer(self.ledger, "ann", "bob", 2_500))
        self.assertEqual(self.ledger.balances, {"ann": 7_500, "bob": 2_500})

    def test_frozen_target_reports_failure(self):
        self.ledger.frozen.add("bob")
        self.assertFalse(transfer(self.ledger, "ann", "bob", 2_500))
        self.assertEqual(self.ledger.balances["ann"], 10_000)

    def test_worker_continues_after_failure(self):
        self.ledger.frozen.add("bob")
        self.ledger.open("cy", 0)
        jobs = [
            {"from": "ann", "to": "bob", "cents": 100},
            {"from": "ann", "to": "cy", "cents": 200},
        ]
        self.assertEqual(run_jobs(self.ledger, jobs), (1, 1))
        self.assertEqual(self.ledger.balances["cy"], 200)


if __name__ == "__main__":
    unittest.main()
EOF
cat > 'wallet/transfers.py' <<'EOF'
import logging

from wallet.ledger import LedgerError

log = logging.getLogger(__name__)


def transfer(ledger, source, target, cents):
    """Move money between two accounts.

    Returns True when the money arrived and False when the target could not be
    credited; the worker logs the failure and moves on to the next job.
    """
    if cents <= 0:
        raise ValueError("amount must be positive")
    if source == target:
        raise ValueError("source and target are the same account")
    ledger.debit(source, cents)
    try:
        ledger.credit(target, cents)
    except LedgerError as exc:
        ledger.credit(source, cents)
        log.warning("transfer %s -> %s of %d failed: %s", source, target, cents, exc)
        return False
    return True
EOF
cat > 'wallet/worker.py' <<'EOF'
import logging

from wallet.ledger import LedgerError
from wallet.transfers import transfer

log = logging.getLogger(__name__)


def run_jobs(ledger, jobs):
    """Process queued transfer jobs; a job the ledger refuses must not stop the rest."""
    done, failed = 0, 0
    for job in jobs:
        try:
            ok = transfer(ledger, job["from"], job["to"], job["cents"])
        except LedgerError as exc:
            log.warning("job %r refused: %s", job, exc)
            ok = False
        if ok:
            done += 1
        else:
            failed += 1
    log.info("transfers: %d done, %d failed", done, failed)
    return done, failed
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-16T13:45:00Z' GIT_COMMITTER_DATE='2026-09-16T13:45:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Log failed credits instead of crashing the transfer worker'

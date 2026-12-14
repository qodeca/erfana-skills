"""Sends one reminder per account with overdue invoices.

Run once a day by cron at 06:00.
"""
import datetime
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db import connect  # noqa: E402
from app.repo import InvoiceRepo  # noqa: E402


def build_reminders(repo, today):
    reminders = []
    for account in repo.accounts_with_overdue(today):
        lines = [f"{r['number']} due {r['due_at']}: {r['amount_cents'] / 100:.2f}" for r in repo.overdue_for(account["id"], today)]
        reminders.append((account["email"], "\n".join(lines)))
    return reminders


if __name__ == "__main__":
    repo = InvoiceRepo(connect(os.environ.get("INVOICES_DB", "invoices.db")))
    for email, body in build_reminders(repo, datetime.date.today().isoformat()):
        print(f"to {email}:\n{body}\n")

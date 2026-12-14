"""Refreshes the cached product count of every category.

Run weekly, on Sunday night, by the ops cron job. The shop has about 12 categories.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db import connect  # noqa: E402
from app.repo import CatalogRepo  # noqa: E402


def reindex(repo):
    for category in repo.all_categories():
        repo.set_count(category["id"], repo.count_in(category["id"]))
    repo.conn.commit()


if __name__ == "__main__":
    reindex(CatalogRepo(connect(os.environ.get("CATALOG_DB", "catalog.db"))))

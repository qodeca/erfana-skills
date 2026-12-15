"""Prints yesterday's parcel count and weight per carrier.

Run once a day at 05:30 by cron. We work with about 10 carriers.
"""
import datetime
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db import connect  # noqa: E402


def report(conn, day):
    lines = []
    for carrier in conn.execute("SELECT id, name FROM carriers ORDER BY name").fetchall():
        row = conn.execute(
            "SELECT COUNT(*) AS n, COALESCE(SUM(weight_g), 0) AS g FROM shipments"
            " WHERE carrier_id = ? AND ship_date = ?",
            (carrier["id"], day),
        ).fetchone()
        lines.append(f"{carrier['name']}: {row['n']} parcels, {row['g'] / 1000:.1f} kg")
    return lines


if __name__ == "__main__":
    yesterday = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
    for line in report(connect(os.environ.get("SHIPPING_DB", "shipping.db")), yesterday):
        print(line)

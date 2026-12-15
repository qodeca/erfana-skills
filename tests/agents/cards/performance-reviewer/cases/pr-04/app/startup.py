QUEUES = ("support", "billing", "sales")

QUEUE_IDS = {}


def warm_queue_ids(conn):
    """Resolve the queue names to ids once, when the app starts."""
    for name in QUEUES:
        row = conn.execute("SELECT id FROM queues WHERE name = ?", (name,)).fetchone()
        QUEUE_IDS[name] = row["id"]

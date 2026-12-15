import json

from .startup import QUEUE_IDS
from .tags import tag_names


def list_open(conn, queue_name):
    """GET /queues/<queue_name>/open"""
    queue_id = QUEUE_IDS[queue_name]
    tickets = conn.execute(
        "SELECT id, subject, opened_at FROM tickets"
        " WHERE queue_id = ? AND status = 'open' ORDER BY opened_at",
        (queue_id,),
    ).fetchall()
    return 200, json.dumps([
        {"id": t["id"], "subject": t["subject"], "opened_at": t["opened_at"], "tags": tag_names(conn, t["id"])}
        for t in tickets
    ])

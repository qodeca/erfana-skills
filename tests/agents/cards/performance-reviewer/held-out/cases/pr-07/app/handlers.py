import json

from .i18n import t
from .serializers import thread_to_list


def get_thread(comments, users, thread_id, locale="en"):
    """GET /threads/<thread_id>/comments"""
    rows = comments.thread(thread_id)
    return 200, json.dumps({"title": t(locale, "thread.title"), "comments": thread_to_list(rows, users)})

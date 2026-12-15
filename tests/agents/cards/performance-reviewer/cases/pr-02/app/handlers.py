import json

from .flags import FLAG_TABLE
from .repo import latest_posts
from .serializers import post_to_dict

FEED_SIZE = 500


def get_feed(conn, role):
    """GET /feed"""
    posts = latest_posts(conn, FEED_SIZE)
    return 200, json.dumps({
        "posts": [post_to_dict(p) for p in posts],
        "flags": FLAG_TABLE.get(role, []),
    })

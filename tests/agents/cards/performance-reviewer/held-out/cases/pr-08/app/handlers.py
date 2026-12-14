import json

from .playlists import library
from .transcode import PROFILES


def get_library(conn, owner_id):
    """GET /me/library"""
    return 200, json.dumps({"playlists": library(conn, owner_id), "profiles": [p["name"] for p in PROFILES]})

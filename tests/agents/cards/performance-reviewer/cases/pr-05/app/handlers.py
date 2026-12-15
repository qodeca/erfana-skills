import json

from .dashboard import build_dashboard


def get_dashboard(conn, project_id, since):
    """GET /projects/<project_id>/dashboard?since=<iso time>"""
    return 200, json.dumps(build_dashboard(conn, project_id, since))

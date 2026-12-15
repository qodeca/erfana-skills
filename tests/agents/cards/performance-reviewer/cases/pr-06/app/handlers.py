import json

from .service import category_page


def get_category(repo, slug):
    """GET /c/<slug>"""
    page = category_page(repo, slug)
    if page is None:
        return 404, json.dumps({"error": "not found"})
    return 200, json.dumps(page)

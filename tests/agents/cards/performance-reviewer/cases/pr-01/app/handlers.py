import json

from .service import order_detail, order_summaries


def get_customer_orders(repo, customer_id):
    """GET /customers/<customer_id>/orders"""
    return 200, json.dumps(order_summaries(repo, customer_id))


def get_order(repo, order_id):
    """GET /orders/<order_id>"""
    detail = order_detail(repo, order_id)
    if detail is None:
        return 404, json.dumps({"error": "not found"})
    return 200, json.dumps(detail)

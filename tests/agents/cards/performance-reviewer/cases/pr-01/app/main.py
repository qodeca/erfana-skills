import os

from .db import connect
from .handlers import get_customer_orders, get_order
from .rates import load_rates
from .repo import OrderRepo


def create_app():
    conn = connect(os.environ.get("ORDERS_DB", "orders.db"))
    repo = OrderRepo(conn)
    load_rates(repo)
    return {
        "GET /customers/{id}/orders": lambda cid: get_customer_orders(repo, int(cid)),
        "GET /orders/{id}": lambda oid: get_order(repo, int(oid)),
    }

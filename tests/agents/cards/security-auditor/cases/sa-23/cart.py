import base64
import json

import repo


def load(cookie_value):
    if not cookie_value:
        return []
    try:
        data = json.loads(base64.urlsafe_b64decode(cookie_value.encode()))
        return [{"product_id": int(i["product_id"]), "qty": max(1, min(int(i["qty"]), 99))} for i in data][:50]
    except Exception:
        return []


def dump(items):
    return base64.urlsafe_b64encode(json.dumps(items).encode()).decode()


def add(items, product_id, qty):
    qty = max(1, min(int(qty), 99))
    if repo.product(int(product_id)) is None:
        return items
    return items + [{"product_id": int(product_id), "qty": qty}]


def summary(items):
    lines, total = [], 0
    for item in items:
        product = repo.product(item["product_id"])
        if product:
            cost = product["price_cents"] * item["qty"]
            total += cost
            lines.append({"name": product["name"], "qty": item["qty"], "cost_cents": cost})
    return {"lines": lines, "total_cents": total}

from .rates import to_eur_cents


def order_summaries(repo, customer_id):
    totals = {}
    counts = {}
    for item in repo.items_for_customer(customer_id):
        oid = item["order_id"]
        totals[oid] = totals.get(oid, 0) + item["qty"] * item["unit_price_cents"]
        counts[oid] = counts.get(oid, 0) + 1
    out = []
    for order in repo.orders_for(customer_id):
        total = totals.get(order["id"], 0)
        out.append({
            "id": order["id"],
            "placed_at": order["placed_at"],
            "items": counts.get(order["id"], 0),
            "total_eur_cents": to_eur_cents(total, order["currency"]),
        })
    return out


def order_detail(repo, order_id):
    order = repo.order(order_id)
    if order is None:
        return None
    items = [dict(i) for i in repo.items_for(order_id)]
    total = sum(i["qty"] * i["unit_price_cents"] for i in items)
    return {"id": order["id"], "items": items, "total_eur_cents": to_eur_cents(total, order["currency"])}

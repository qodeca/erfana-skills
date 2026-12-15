import repo

ORDER_STATES = ("open", "paid", "shipped", "cancelled")


def search_products(term):
    return repo.find_products(term.strip()[:100])


def list_orders(user, status):
    return repo.orders_by_status(user["id"], status)

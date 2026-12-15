def with_stock(repo, category_id, products):
    for p in products:
        yield {"sku": p["sku"], "name": p["name"], "price_cents": p["price_cents"], "in_stock": repo.stock_for(p["sku"]) > 0}


def category_page(repo, slug):
    category_id = repo.category_id(slug)
    if category_id is None:
        return None
    return list(with_stock(repo, category_id, repo.products_in(category_id)))

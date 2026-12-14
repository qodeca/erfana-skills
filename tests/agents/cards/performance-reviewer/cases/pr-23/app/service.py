PAGE_SIZE = 50


def invoice_page(repo, account_id, before_id=None):
    cursor = before_id if before_id is not None else 2 ** 62
    rows = repo.invoice_page(account_id, cursor, PAGE_SIZE + 1)
    items = [dict(r) for r in rows[:PAGE_SIZE]]
    next_before = items[-1]["id"] if len(rows) > PAGE_SIZE else None
    return {"items": items, "next_before": next_before}

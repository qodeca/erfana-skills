PAGE_SIZE = 50


def invoice_page(repo, account_id, before_id=None):
    rows = repo.invoices_for(account_id)
    if before_id is not None:
        rows = [r for r in rows if r["id"] < before_id]
    items = [dict(r) for r in rows[:PAGE_SIZE]]
    next_before = items[-1]["id"] if len(rows) > PAGE_SIZE else None
    return {"items": items, "next_before": next_before}

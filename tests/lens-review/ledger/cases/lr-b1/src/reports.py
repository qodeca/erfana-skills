"""Small reports that combine the ledger and the database."""

from datetime import date

import storage


def open_invoices_report(conn, ledger, customer_id, today=None, order_by="due_on"):
    today = today or date.today()
    rows = []
    for row in storage.find_invoices(conn, customer_id, status=None, order_by=order_by):
        invoice = ledger.invoices.get(row["number"])
        if invoice is None or invoice.status not in ("issued", "partially_paid"):
            continue
        rows.append({
            "number": invoice.number,
            "due_on": invoice.due_on.isoformat(),
            "balance": str(invoice.balance()),
            "days_overdue": invoice.days_overdue(today),
        })
    return rows


def top_debtors(ledger, today, limit=10):
    totals = {}
    for invoice in ledger.invoices.values():
        if invoice.is_overdue(today):
            cid = invoice.customer["id"]
            totals[cid] = totals.get(cid, 0) + invoice.balance()
    ranked = sorted(totals.items(), key=lambda kv: (-kv[1], kv[0]))
    return ranked[:limit]

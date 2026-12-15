import json

from .service import invoice_page


def get_invoices(repo, account_id, before=None):
    """GET /accounts/<account_id>/invoices?before=<id>"""
    before_id = int(before) if before else None
    return 200, json.dumps(invoice_page(repo, account_id, before_id))

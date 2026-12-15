import json

from .repo import shipments_for_day
from .serializers import shipment_to_dict


def get_day(conn, warehouse, day):
    """GET /warehouses/<warehouse>/shipments?day=<yyyy-mm-dd>"""
    return 200, json.dumps([shipment_to_dict(s) for s in shipments_for_day(conn, warehouse, day)])

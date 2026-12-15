from .models import Shipment


def shipments_for_day(conn, warehouse, day):
    rows = conn.execute(
        "SELECT id, tracking_no, weight_g, carrier_id FROM shipments"
        " WHERE warehouse = ? AND ship_date = ? ORDER BY id",
        (warehouse, day),
    ).fetchall()
    return [Shipment(conn, r) for r in rows]

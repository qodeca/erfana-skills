from .models import Shipment


def shipments_for_day(conn, warehouse, day):
    rows = conn.execute(
        "SELECT s.id, s.tracking_no, s.weight_g, c.name AS carrier_name, c.tracking_url AS carrier_url"
        " FROM shipments s JOIN carriers c ON c.id = s.carrier_id"
        " WHERE s.warehouse = ? AND s.ship_date = ? ORDER BY s.id",
        (warehouse, day),
    ).fetchall()
    return [Shipment(r) for r in rows]

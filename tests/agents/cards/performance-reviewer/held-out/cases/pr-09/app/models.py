class Shipment:
    def __init__(self, conn, row):
        self._conn = conn
        self.id = row["id"]
        self.tracking_no = row["tracking_no"]
        self.weight_g = row["weight_g"]
        self.carrier_id = row["carrier_id"]

    @property
    def carrier(self):
        return self._conn.execute(
            "SELECT name, tracking_url FROM carriers WHERE id = ?", (self.carrier_id,)
        ).fetchone()

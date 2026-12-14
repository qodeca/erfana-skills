class Shipment:
    def __init__(self, row):
        self.id = row["id"]
        self.tracking_no = row["tracking_no"]
        self.weight_g = row["weight_g"]
        self.carrier = {"name": row["carrier_name"], "tracking_url": row["carrier_url"]}

def shipment_to_dict(s):
    return {
        "id": s.id,
        "carrier": s.carrier["name"],
        "tracking": s.carrier["tracking_url"].format(no=s.tracking_no),
        "weight_kg": round(s.weight_g / 1000, 2),
    }

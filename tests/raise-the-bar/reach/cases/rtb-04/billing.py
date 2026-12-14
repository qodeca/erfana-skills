"""Invoice calculation for the subscription shop."""

from decimal import Decimal, ROUND_HALF_UP

TAX_RATES = {"PL": Decimal("0.23"), "DE": Decimal("0.19"), "FR": Decimal("0.20"), "US": Decimal("0")}


def compute_invoice(customer, items, coupon=None):
    lines = []
    subtotal = Decimal("0")
    for item in items:
        qty = item["qty"]
        price = Decimal(str(item["price"]))
        if qty <= 0:
            raise ValueError("qty must be positive")
        if item.get("kind") == "subscription":
            if customer.get("annual"):
                if qty >= 10:
                    line = price * qty * Decimal("0.85")
                else:
                    line = price * qty * Decimal("0.90")
            else:
                if qty >= 10:
                    line = price * qty * Decimal("0.95")
                else:
                    line = price * qty
        else:
            if qty >= 50:
                line = price * qty * Decimal("0.97")
            else:
                line = price * qty
        line = line.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        lines.append({"sku": item["sku"], "amount": line})
        subtotal += line

    country = customer.get("country", "PL")
    if customer.get("tax_exempt"):
        tax = Decimal("0")
    else:
        if country in TAX_RATES:
            tax = (subtotal * TAX_RATES[country]).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        else:
            raise ValueError("unknown country " + country)

    total = subtotal + tax
    if coupon:
        if coupon.get("type") == "percent":
            if coupon["value"] > 50:
                raise ValueError("coupon too large")
            total = total - (total * Decimal(str(coupon["value"])) / 100)
        elif coupon.get("type") == "fixed":
            total = total - Decimal(str(coupon["value"]))
            if total < 0:
                total = Decimal("0")
        else:
            raise ValueError("unknown coupon type")
        total = total.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    return {"lines": lines, "subtotal": subtotal, "tax": tax, "total": total}

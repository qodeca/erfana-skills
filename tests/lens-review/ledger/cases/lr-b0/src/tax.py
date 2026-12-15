"""VAT rates by country and product category."""

from decimal import Decimal

RATES = {
    ("PL", "standard"): Decimal("23"),
    ("PL", "reduced"): Decimal("8"),
    ("PL", "books"): Decimal("5"),
    ("DE", "standard"): Decimal("19"),
    ("DE", "reduced"): Decimal("7"),
    ("DE", "books"): Decimal("7"),
    ("FR", "standard"): Decimal("20"),
    ("FR", "reduced"): Decimal("5.5"),
    ("FR", "books"): Decimal("5.5"),
}

EU = {"PL", "DE", "FR"}


class TaxError(ValueError):
    pass


def rate_for(seller_country, buyer_country, category, buyer_vat_id=None):
    """Return the VAT rate in percent for a sale.

    Business buyers in another EU country with a VAT id are reverse charged (0 %).
    Sales to buyers outside the EU are zero rated.
    """
    if buyer_country not in EU:
        return Decimal("0")
    if buyer_vat_id and buyer_country != seller_country:
        return Decimal("0")
    try:
        return RATES[(buyer_country if buyer_vat_id is None else seller_country, category)]
    except KeyError:
        raise TaxError(f"no VAT rate for {buyer_country}/{category}") from None

SUPPORTED = ("EUR", "USD", "PLN")

_rates = {}


def load_rates(repo):
    """Read the exchange rates once, when the app starts."""
    for code in SUPPORTED:
        _rates[code] = repo.rate(code)


def to_eur_cents(cents, currency):
    return round(cents * _rates[currency])

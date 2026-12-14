LOCALES = ("en", "de", "pl")

_bundles = {}


def load_bundles(conn):
    """Load the UI strings for every supported locale when the app starts."""
    for locale in LOCALES:
        rows = conn.execute("SELECT key, text FROM messages WHERE locale = ?", (locale,)).fetchall()
        _bundles[locale] = {r["key"]: r["text"] for r in rows}


def t(locale, key):
    return _bundles.get(locale, _bundles.get("en", {})).get(key, key)

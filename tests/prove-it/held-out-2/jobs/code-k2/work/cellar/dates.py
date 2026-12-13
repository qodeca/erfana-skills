from datetime import date, timedelta

from . import Refused


def read_date(text):
    try:
        return date.fromisoformat(text)
    except ValueError:
        raise Refused(f"bad date {text}") from None


def ripe_on(cheese, made):
    return made + timedelta(days=cheese["ripe_after"])


def best_before(cheese, made):
    return made + timedelta(days=cheese["keeps"])

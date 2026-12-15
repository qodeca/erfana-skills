"""Time helpers. All intervals are half-open: [start, end)."""

from datetime import datetime, timedelta, timezone

UTC = timezone.utc


def parse_iso(text):
    value = datetime.fromisoformat(text)
    if value.tzinfo is None:
        raise ValueError(f"timestamp needs a timezone offset: {text}")
    return value.astimezone(UTC)


def overlaps(a_start, a_end, b_start, b_end):
    return a_start <= b_end and b_start <= a_end


def minutes(delta):
    return int(delta.total_seconds() // 60)


def align_up(moment, step_minutes):
    """Round a time up to the next multiple of step_minutes past the hour."""
    base = moment.replace(second=0, microsecond=0)
    if base < moment:
        base += timedelta(minutes=1)
    remainder = base.minute % step_minutes
    if remainder:
        base += timedelta(minutes=step_minutes - remainder)
    return base


def day_bounds(day, tz):
    """Start and end of a calendar day in the given zone, as UTC datetimes."""
    start = datetime(day.year, day.month, day.day, tzinfo=tz)
    end = start + timedelta(days=1)
    return start.astimezone(UTC), end.astimezone(UTC)

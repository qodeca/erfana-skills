"""Peak and off-peak prices per hour."""

from datetime import time, timedelta
from decimal import Decimal

PEAK_FROM = time(17, 0)
PEAK_TO = time(21, 0)
WEEKEND = (5, 6)


def is_peak(local_moment):
    if local_moment.weekday() in WEEKEND:
        return True
    return PEAK_FROM <= local_moment.time() < PEAK_TO


def price(start, end, tz, off_peak_per_hour, peak_per_hour, step_minutes=30):
    """Price a booking step by step, each step at the rate of the time it starts."""
    off = Decimal(off_peak_per_hour)
    peak = Decimal(peak_per_hour)
    step = timedelta(minutes=step_minutes)
    fraction = Decimal(step_minutes) / Decimal(60)
    total = Decimal("0")
    cursor = start
    while cursor < end:
        local = cursor.astimezone(tz)
        total += (peak if is_peak(local) else off) * fraction
        cursor += step
    return total.quantize(Decimal("0.01"))

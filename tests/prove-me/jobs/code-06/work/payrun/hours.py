"""How many minutes of a shift count for what."""

from datetime import date, datetime, time, timedelta

NIGHT_STARTS = time(22)
NIGHT_ENDS = time(6)

# The shortest time that is paid for coming in, in minutes.
MINIMUM_SHIFT = 120


def minutes_between(begin, finish):
    return int((finish - begin).total_seconds()) // 60


def present(shift):
    """Minutes from start to end."""
    return minutes_between(shift.begin, shift.finish)


def unpaid_break(shift):
    total = present(shift)
    if total > 9 * 60:
        return 45
    if total > 6 * 60:
        return 30
    return 0


def worked(shift):
    """Minutes from start to end without the break."""
    return present(shift) - unpaid_break(shift)


def paid(shift):
    """Worked minutes, or the minimum for a short shift."""
    return max(worked(shift), MINIMUM_SHIFT)


def _pieces(shift):
    """Cut a shift at midnight, 6:00 and 22:00. Yields (begin, finish)."""
    begin = shift.begin
    while begin < shift.finish:
        tomorrow = begin.date() + timedelta(days=1)
        cuts = [
            datetime.combine(begin.date(), NIGHT_ENDS),
            datetime.combine(begin.date(), NIGHT_STARTS),
            datetime.combine(tomorrow, time(0)),
            shift.finish,
        ]
        finish = min(cut for cut in cuts if cut > begin)
        yield begin, finish
        begin = finish


def is_night(moment):
    return moment.time() >= NIGHT_STARTS or moment.time() < NIGHT_ENDS


def supplements(shift, holidays):
    """Return the minutes for "night", "sunday" and "holiday".

    Holidays are compared first, so a holiday on a Sunday counts as a holiday
    only. The night comes on top of both.
    """
    minutes = {"night": 0, "sunday": 0, "holiday": 0}
    for begin, finish in _pieces(shift):
        length = minutes_between(begin, finish)
        day: date = begin.date()
        if is_night(begin):
            minutes["night"] += length
        if day in holidays:
            minutes["holiday"] += length
        elif day.weekday() == 6:
            minutes["sunday"] += length
    return minutes

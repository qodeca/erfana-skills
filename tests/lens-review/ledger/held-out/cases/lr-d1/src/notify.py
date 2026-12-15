"""Reminder and notice texts sent to customers."""

from datetime import timedelta

REMINDER_BEFORE = (timedelta(hours=24), timedelta(hours=2))


def reminders_due(bookings, now, sent):
    """(booking id, offset) pairs whose reminder time has passed and that were not sent yet."""
    due = []
    for b in bookings:
        if b.status != "confirmed":
            continue
        for offset in REMINDER_BEFORE:
            key = (b.id, int(offset.total_seconds()))
            if key in sent:
                continue
            if b.start - offset <= now < b.start:
                due.append(key)
    return due


def confirmation_text(booking, tz):
    local = booking.start.astimezone(tz)
    return (
        f"Your booking {booking.id} for {booking.resource} is confirmed for "
        f"{local:%A %d %B %Y at %H:%M} ({tz.key if hasattr(tz, 'key') else tz})."
    )

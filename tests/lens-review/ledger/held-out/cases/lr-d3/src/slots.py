"""Opening hours, closures and free slots for bookable resources (rooms, courts, chairs)."""

from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from timeutil import UTC, align_up, overlaps

WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")


class ScheduleError(ValueError):
    pass


def parse_hhmm(text):
    try:
        hours, mins = text.split(":")
        value = time(int(hours), int(mins))
    except (ValueError, AttributeError):
        raise ScheduleError(f"invalid time of day: {text}") from None
    return value


@dataclass
class Resource:
    code: str
    name: str
    timezone: str
    capacity: int = 1
    slot_minutes: int = 30
    min_minutes: int = 30
    max_minutes: int = 240
    buffer_minutes: int = 0
    hours: dict = field(default_factory=dict)
    closures: list = field(default_factory=list)

    @property
    def tz(self):
        return ZoneInfo(self.timezone)

    def set_hours(self, weekday, opens, closes):
        if weekday not in WEEKDAYS:
            raise ScheduleError(f"unknown weekday {weekday}")
        o, c = parse_hhmm(opens), parse_hhmm(closes)
        if c <= o:
            raise ScheduleError("closing time must be after opening time")
        self.hours.setdefault(weekday, []).append((o, c))
        self.hours[weekday].sort()
        for (a_open, a_close), (b_open, _b_close) in zip(self.hours[weekday], self.hours[weekday][1:]):
            if b_open < a_close:
                raise ScheduleError(f"opening hours overlap on {weekday}")

    def close(self, start, end, reason):
        """Close the resource for [start, end), for example for maintenance or a holiday."""
        if end <= start:
            raise ScheduleError("a closure must end after it starts")
        self.closures.append((start.astimezone(UTC), end.astimezone(UTC), reason))

    def open_intervals(self, day):
        """Opening intervals of a local calendar day, as UTC datetimes."""
        weekday = WEEKDAYS[day.weekday()]
        out = []
        for opens, closes in self.hours.get(weekday, []):
            start = datetime.combine(day, opens, tzinfo=self.tz).astimezone(UTC)
            end = datetime.combine(day, closes, tzinfo=self.tz).astimezone(UTC)
            out.append((start, end))
        return out

    def is_closed(self, start, end):
        return any(overlaps(start, end, c_start, c_end) for c_start, c_end, _reason in self.closures)

    def within_hours(self, start, end):
        local_day = start.astimezone(self.tz).date()
        return any(o <= start and start < c for o, c in self.open_intervals(local_day))


class Calendar:
    def __init__(self):
        self.resources = {}

    def add(self, resource):
        if resource.code in self.resources:
            raise ScheduleError(f"resource {resource.code} already exists")
        if resource.capacity < 1:
            raise ScheduleError("capacity must be at least 1")
        if resource.slot_minutes not in (5, 10, 15, 20, 30, 60):
            raise ScheduleError("slot length must divide an hour")
        if not resource.slot_minutes <= resource.min_minutes <= resource.max_minutes:
            raise ScheduleError("minimum and maximum lengths are inconsistent")
        ZoneInfo(resource.timezone)
        self.resources[resource.code] = resource
        return resource

    def get(self, code):
        try:
            return self.resources[code]
        except KeyError:
            raise ScheduleError(f"unknown resource {code}") from None

    def validate_request(self, resource, start, end):
        if start.tzinfo is None or end.tzinfo is None:
            raise ScheduleError("times must carry a timezone")
        length = (end - start).total_seconds() / 60
        if length < resource.min_minutes or length > resource.max_minutes:
            raise ScheduleError(f"bookings on {resource.code} last {resource.min_minutes} to {resource.max_minutes} minutes")
        if length % resource.slot_minutes:
            raise ScheduleError(f"length must be a multiple of {resource.slot_minutes} minutes")
        local = start.astimezone(resource.tz)
        if local.minute % resource.slot_minutes or local.second or local.microsecond:
            raise ScheduleError(f"start must be on a {resource.slot_minutes}-minute boundary")
        if not resource.within_hours(start, end):
            raise ScheduleError("outside opening hours")
        if resource.is_closed(start, end):
            raise ScheduleError("the resource is closed at that time")

    def occupancy(self, resource, start, end, bookings):
        """Highest number of overlapping active bookings at any moment of [start, end), buffers included."""
        pad = timedelta(minutes=resource.buffer_minutes)
        events = []
        for b in bookings:
            if b.resource != resource.code or b.status not in ("held", "confirmed"):
                continue
            b_start, b_end = b.start - pad, b.end + pad
            if overlaps(start, end, b_start, b_end):
                events.append((max(b_start, start), 1))
                events.append((min(b_end, end), -1))
        events.sort(key=lambda e: (e[0], e[1]))
        level = peak = 0
        for _when, delta in events:
            level += delta
            peak = max(peak, level)
        return peak

    def has_room(self, resource, start, end, bookings):
        return self.occupancy(resource, start, end, bookings) < resource.capacity

    def free_slots(self, code, day, length_minutes, bookings, now=None):
        """Start times on a local day where a booking of length_minutes fits."""
        resource = self.get(code)
        if length_minutes % resource.slot_minutes:
            raise ScheduleError(f"length must be a multiple of {resource.slot_minutes} minutes")
        length = timedelta(minutes=length_minutes)
        step = timedelta(minutes=resource.slot_minutes)
        out = []
        for open_start, open_end in resource.open_intervals(day):
            cursor = open_start
            if now is not None and cursor < now:
                cursor = align_up(now, resource.slot_minutes)
            while cursor + length <= open_end:
                end = cursor + length
                if not resource.is_closed(cursor, end) and self.has_room(resource, cursor, end, bookings):
                    out.append(cursor)
                cursor += step
        return out

    def next_free(self, code, after, length_minutes, bookings, horizon_days=14):
        resource = self.get(code)
        first_day = after.astimezone(resource.tz).date()
        for i in range(horizon_days):
            day = first_day + timedelta(days=i)
            slots = self.free_slots(code, day, length_minutes, bookings, now=after)
            if slots:
                return slots[0]
        return None

    def utilisation(self, code, day, bookings):
        """Booked minutes as a share of open minutes for a local day, in whole percent."""
        resource = self.get(code)
        open_minutes = 0
        booked = 0
        for o, c in resource.open_intervals(day):
            open_minutes += int((c - o).total_seconds() // 60) * resource.capacity
            for b in bookings:
                if b.resource != code or b.status != "confirmed":
                    continue
                start, end = max(b.start, o), min(b.end, c)
                if start < end:
                    booked += int((end - start).total_seconds() // 60)
        if open_minutes == 0:
            return 0
        return round(booked * 100 / open_minutes)

    def week_grid(self, code, monday, bookings):
        """Free-slot counts per local day for the week starting on monday, for bookings of the minimum length."""
        if monday.weekday() != 0:
            raise ScheduleError("the week must start on a Monday")
        resource = self.get(code)
        grid = {}
        for i in range(7):
            day = monday + timedelta(days=i)
            grid[day.isoformat()] = len(self.free_slots(code, day, resource.min_minutes, bookings))
        return grid

    def closures_between(self, code, start, end):
        resource = self.get(code)
        return [
            {"from": c_start.isoformat(), "to": c_end.isoformat(), "reason": reason}
            for c_start, c_end, reason in sorted(resource.closures)
            if overlaps(start, end, c_start, c_end)
        ]

    def copy_hours(self, source_code, target_code):
        source = self.get(source_code)
        target = self.get(target_code)
        target.hours = {day: list(intervals) for day, intervals in source.hours.items()}
        return target.hours

    def holiday(self, day, reason, codes=None):
        """Close the given resources (all by default) for a whole local day."""
        closed = []
        for code in codes or sorted(self.resources):
            resource = self.get(code)
            start = datetime.combine(day, time(0, 0), tzinfo=resource.tz)
            end = datetime.combine(day + timedelta(days=1), time(0, 0), tzinfo=resource.tz)
            resource.close(start, end, reason)
            closed.append(code)
        return closed

    def opening_summary(self, code):
        resource = self.get(code)
        lines = []
        for weekday in WEEKDAYS:
            intervals = resource.hours.get(weekday, [])
            if not intervals:
                lines.append(f"{weekday}: closed")
                continue
            parts = [f"{o:%H:%M}-{c:%H:%M}" for o, c in intervals]
            lines.append(f"{weekday}: {', '.join(parts)}")
        return "\n".join(lines)

    def earliest_and_latest(self, code):
        """Earliest opening and latest closing across the week, as HH:MM strings."""
        resource = self.get(code)
        opens = [o for intervals in resource.hours.values() for o, _c in intervals]
        closes = [c for intervals in resource.hours.values() for _o, c in intervals]
        if not opens:
            return None
        return min(opens).strftime("%H:%M"), max(closes).strftime("%H:%M")

    def busiest_hour(self, code, bookings, start, end):
        """Local hour of day with the most confirmed booking starts in [start, end)."""
        resource = self.get(code)
        counts = {}
        for b in bookings:
            if b.resource != code or b.status != "confirmed":
                continue
            if not start <= b.start < end:
                continue
            hour = b.start.astimezone(resource.tz).hour
            counts[hour] = counts.get(hour, 0) + 1
        if not counts:
            return None
        return max(sorted(counts), key=lambda h: counts[h])

    def gaps(self, code, day, bookings, min_gap_minutes=60):
        """Idle stretches of at least min_gap_minutes between confirmed bookings on a capacity-1 resource."""
        resource = self.get(code)
        if resource.capacity != 1:
            raise ScheduleError("gaps are only defined for single-capacity resources")
        out = []
        for o, c in resource.open_intervals(day):
            taken = sorted(
                (max(b.start, o), min(b.end, c))
                for b in bookings
                if b.resource == code and b.status == "confirmed" and b.start < c and o < b.end
            )
            cursor = o
            for s, e in taken:
                if (s - cursor) >= timedelta(minutes=min_gap_minutes):
                    out.append((cursor, s))
                cursor = max(cursor, e)
            if (c - cursor) >= timedelta(minutes=min_gap_minutes):
                out.append((cursor, c))
        return out

    def load_hours(self, code, table):
        """Load opening hours from a mapping such as {"mon": ["09:00-12:00", "13:00-17:00"]}."""
        resource = self.get(code)
        resource.hours = {}
        for weekday, ranges in table.items():
            for text in ranges:
                try:
                    opens, closes = text.split("-")
                except ValueError:
                    raise ScheduleError(f"invalid range {text!r} on {weekday}") from None
                resource.set_hours(weekday, opens.strip(), closes.strip())
        return resource.hours

    def remove_closure(self, code, reason):
        resource = self.get(code)
        before = len(resource.closures)
        resource.closures = [c for c in resource.closures if c[2] != reason]
        return before - len(resource.closures)

    def describe(self, code, today):
        resource = self.get(code)
        span = self.earliest_and_latest(code)
        upcoming = [c for c in sorted(resource.closures) if c[1] > datetime.combine(today, time(0, 0), tzinfo=UTC)]
        return {
            "code": resource.code,
            "name": resource.name,
            "timezone": resource.timezone,
            "capacity": resource.capacity,
            "lengths": [resource.min_minutes, resource.max_minutes],
            "open": span,
            "upcoming_closures": len(upcoming),
        }

    def is_open_on(self, code, day):
        resource = self.get(code)
        if not resource.open_intervals(day):
            return False
        start = datetime.combine(day, time(0, 0), tzinfo=resource.tz).astimezone(UTC)
        end = start + timedelta(days=1)
        whole_day_closures = [c for c in resource.closures if c[0] <= start and end <= c[1]]
        return not whole_day_closures

    def days_open(self, code, first, last):
        if last < first:
            raise ScheduleError("last day is before the first")
        out = []
        day = first
        while day <= last:
            if self.is_open_on(code, day):
                out.append(day.isoformat())
            day += timedelta(days=1)
        return out

    def capacity_minutes(self, code, first, last):
        """Bookable minutes between two local days, inclusive, net of whole-day closures."""
        resource = self.get(code)
        total = 0
        for text in self.days_open(code, first, last):
            day = date.fromisoformat(text)
            for o, c in resource.open_intervals(day):
                total += int((c - o).total_seconds() // 60) * resource.capacity
        return total

    def suggest_alternatives(self, code, wanted_start, length_minutes, bookings, limit=3):
        """Nearest free start times to a wanted time on the same local day, closest first."""
        resource = self.get(code)
        day = wanted_start.astimezone(resource.tz).date()
        candidates = self.free_slots(code, day, length_minutes, bookings)
        candidates.sort(key=lambda s: (abs((s - wanted_start).total_seconds()), s))
        return candidates[:limit]

    def shared_free_slots(self, codes, day, length_minutes, bookings):
        """Start times free on every one of several resources, for group bookings."""
        if not codes:
            raise ScheduleError("at least one resource is needed")
        common = None
        for code in codes:
            starts = set(self.free_slots(code, day, length_minutes, bookings))
            common = starts if common is None else common & starts
        return sorted(common)

    def split_hours(self, code, weekday, at):
        """Split one opening interval in two at a time of day, for a lunch break of zero length."""
        resource = self.get(code)
        cut = parse_hhmm(at)
        intervals = resource.hours.get(weekday, [])
        for i, (o, c) in enumerate(intervals):
            if o < cut < c:
                intervals[i:i + 1] = [(o, cut), (cut, c)]
                return intervals
        raise ScheduleError(f"{at} is not inside an opening interval on {weekday}")

    def remove_hours(self, code, weekday):
        resource = self.get(code)
        if weekday not in WEEKDAYS:
            raise ScheduleError(f"unknown weekday {weekday}")
        return resource.hours.pop(weekday, [])

    def open_minutes_on(self, code, day):
        resource = self.get(code)
        total = 0
        for o, c in resource.open_intervals(day):
            if resource.is_closed(o, c):
                continue
            total += int((c - o).total_seconds() // 60)
        return total

    def export_hours(self, code):
        """Opening hours as the mapping load_hours accepts."""
        resource = self.get(code)
        return {
            weekday: [f"{o:%H:%M}-{c:%H:%M}" for o, c in resource.hours[weekday]]
            for weekday in WEEKDAYS
            if resource.hours.get(weekday)
        }

    def clashes_with_closures(self, code, bookings):
        """Confirmed bookings that fall into a closure added after they were made."""
        resource = self.get(code)
        out = []
        for b in bookings:
            if b.resource != code or b.status != "confirmed":
                continue
            for c_start, c_end, reason in resource.closures:
                if overlaps(b.start, b.end, c_start, c_end):
                    out.append({"booking": b.id, "reason": reason})
                    break
        return out

    def resources_in(self, timezone_name):
        return sorted(code for code, r in self.resources.items() if r.timezone == timezone_name)

    def first_opening(self, code, after, horizon_days=14):
        """The next moment after `after` at which the resource opens, within the horizon."""
        resource = self.get(code)
        first_day = after.astimezone(resource.tz).date()
        for i in range(horizon_days):
            for o, c in resource.open_intervals(first_day + timedelta(days=i)):
                if c > after and not resource.is_closed(max(o, after), c):
                    return max(o, after)
        return None

    def total_capacity(self):
        """Seats across all resources, for the dashboard header."""
        return sum(r.capacity for r in self.resources.values())

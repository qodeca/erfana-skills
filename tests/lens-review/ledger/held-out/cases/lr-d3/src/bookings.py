"""Bookings: holds, confirmation, changes, cancellation fees, waitlist and no-shows."""

import secrets
from dataclasses import dataclass, field
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from timeutil import UTC, overlaps

HOLD_MINUTES = 10
FREE_CANCEL_HOURS = 24
LATE_CANCEL_FEE_PERCENT = Decimal("50")
NO_SHOW_LIMIT = 3
CENT = Decimal("0.01")


class BookingError(ValueError):
    pass


class Forbidden(PermissionError):
    pass


@dataclass
class Booking:
    id: str
    resource: str
    customer: str
    start: object
    end: object
    price: Decimal
    status: str = "held"
    held_until: object = None
    created_at: object = None
    party_size: int = 1
    notes: list = field(default_factory=list)
    fee: Decimal = Decimal("0.00")
    checked_in: bool = False

    def minutes(self):
        return int((self.end - self.start).total_seconds() // 60)


def money(value):
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


class BookingBook:
    def __init__(self, calendar, prices, clock):
        """prices maps a resource code to its price per hour as a Decimal string."""
        self.calendar = calendar
        self.prices = {code: Decimal(p) for code, p in prices.items()}
        self.clock = clock
        self.bookings = {}
        self.waitlist = []
        self.no_shows = {}
        self.blocked = set()

    def active(self):
        now = self.clock()
        out = []
        for b in self.bookings.values():
            if b.status == "confirmed" or (b.status == "held" and b.held_until > now):
                out.append(b)
        return out

    def get(self, booking_id):
        try:
            return self.bookings[booking_id]
        except KeyError:
            raise BookingError(f"unknown booking {booking_id}") from None

    def _owned(self, booking_id, user):
        booking = self.get(booking_id)
        if booking.customer != user["id"] and user.get("role") != "staff":
            raise Forbidden("not your booking")
        return booking

    def price_for(self, resource_code, start, end):
        per_hour = self.prices[resource_code]
        hours = Decimal((end - start).total_seconds()) / Decimal(3600)
        return money(per_hour * hours)

    def hold(self, user, resource_code, start, end, party_size=1):
        """Reserve a slot for HOLD_MINUTES while the customer pays."""
        if user["id"] in self.blocked:
            raise Forbidden("this account cannot book after repeated no-shows")
        resource = self.calendar.get(resource_code)
        start, end = start.astimezone(UTC), end.astimezone(UTC)
        now = self.clock()
        if start <= now:
            raise BookingError("cannot book a time in the past")
        if party_size < 1 or party_size > resource.capacity:
            raise BookingError(f"party size must be 1 to {resource.capacity}")
        self.calendar.validate_request(resource, start, end)
        mine = [b for b in self.active() if b.customer == user["id"]]
        if any(overlaps(start, end, b.start, b.end) for b in mine):
            raise BookingError("you already have a booking at that time")
        if not self.calendar.has_room(resource, start, end, self.active()):
            raise BookingError("that time is no longer available")
        booking_id = "BK-" + secrets.token_hex(4).upper()
        booking = Booking(
            id=booking_id,
            resource=resource_code,
            customer=user["id"],
            start=start,
            end=end,
            price=self.price_for(resource_code, start, end),
            held_until=now + timedelta(minutes=HOLD_MINUTES),
            created_at=now,
            party_size=party_size,
        )
        self.bookings[booking_id] = booking
        return booking

    def confirm(self, booking_id, user, payment_reference):
        booking = self._owned(booking_id, user)
        if booking.status != "held":
            raise BookingError(f"booking {booking_id} is {booking.status}")
        if booking.held_until <= self.clock():
            booking.status = "expired"
            raise BookingError("the hold has expired; please book again")
        if not payment_reference:
            raise BookingError("a payment reference is required")
        booking.status = "confirmed"
        booking.notes.append(f"paid {payment_reference}")
        return booking

    def expire_holds(self):
        now = self.clock()
        expired = []
        for b in self.bookings.values():
            if b.status == "held" and b.held_until <= now:
                b.status = "expired"
                expired.append(b.id)
        if expired:
            self.offer_waitlist()
        return sorted(expired)

    def cancellation_fee(self, booking, now):
        """Free until FREE_CANCEL_HOURS before the start; after that a share of the price."""
        if now <= booking.start - timedelta(hours=FREE_CANCEL_HOURS):
            return Decimal("0.00")
        return money(booking.price * LATE_CANCEL_FEE_PERCENT / Decimal(100))

    def cancel(self, booking_id, user, reason=""):
        booking = self._owned(booking_id, user)
        if booking.status not in ("held", "confirmed"):
            raise BookingError(f"booking {booking_id} is {booking.status}")
        now = self.clock()
        was_paid = booking.status == "confirmed"
        if was_paid:
            if now >= booking.start:
                raise BookingError("a booking that has started cannot be cancelled")
            fee = Decimal("0.00") if user.get("role") == "staff" else self.cancellation_fee(booking, now)
            booking.fee = fee
        booking.status = "cancelled"
        booking.notes.append(f"cancelled by {user['id']}: {reason}".strip())
        self.offer_waitlist()
        return {"fee": booking.fee, "refund": booking.price - booking.fee if was_paid else Decimal("0.00")}

    def reschedule(self, booking_id, user, new_start, new_end):
        """Move a confirmed booking. Moving is free until the free-cancel window closes."""
        booking = self._owned(booking_id, user)
        if booking.status != "confirmed":
            raise BookingError("only confirmed bookings can be moved")
        now = self.clock()
        if now > booking.start - timedelta(hours=FREE_CANCEL_HOURS) and user.get("role") != "staff":
            raise BookingError(f"bookings can be moved up to {FREE_CANCEL_HOURS} hours before the start")
        resource = self.calendar.get(booking.resource)
        new_start, new_end = new_start.astimezone(UTC), new_end.astimezone(UTC)
        if new_start <= now:
            raise BookingError("cannot move a booking into the past")
        self.calendar.validate_request(resource, new_start, new_end)
        others = [b for b in self.active() if b.id != booking.id]
        if not self.calendar.has_room(resource, new_start, new_end, others):
            raise BookingError("the new time is not available")
        new_price = self.price_for(booking.resource, new_start, new_end)
        difference = new_price - booking.price
        booking.start, booking.end, booking.price = new_start, new_end, new_price
        booking.notes.append(f"moved by {user['id']}")
        self.offer_waitlist()
        return difference

    def join_waitlist(self, user, resource_code, start, end):
        self.calendar.get(resource_code)
        start, end = start.astimezone(UTC), end.astimezone(UTC)
        for entry in self.waitlist:
            if entry["customer"] == user["id"] and entry["resource"] == resource_code and entry["start"] == start:
                raise BookingError("you are already on the waitlist for that time")
        self.waitlist.append({"customer": user["id"], "resource": resource_code, "start": start, "end": end,
                              "joined": self.clock(), "offered": None})
        return len(self.waitlist)

    def offer_waitlist(self):
        """Offer freed times to waitlisted customers, first come first served."""
        offers = []
        now = self.clock()
        for entry in sorted(self.waitlist, key=lambda e: e["joined"]):
            if entry["offered"] is not None or entry["start"] <= now:
                continue
            resource = self.calendar.get(entry["resource"])
            if self.calendar.has_room(resource, entry["start"], entry["end"], self.active()):
                entry["offered"] = now
                offers.append(entry["customer"])
        return offers

    def check_in(self, booking_id, staff):
        if staff.get("role") != "staff":
            raise Forbidden("only staff can check customers in")
        booking = self.get(booking_id)
        if booking.status != "confirmed":
            raise BookingError(f"booking {booking_id} is {booking.status}")
        now = self.clock()
        if not booking.start - timedelta(minutes=15) <= now < booking.end:
            raise BookingError("check-in opens 15 minutes before the start")
        booking.checked_in = True
        return booking

    def mark_no_shows(self):
        """Confirmed bookings that ended without a check-in count as no-shows."""
        now = self.clock()
        marked = []
        for b in self.bookings.values():
            if b.status == "confirmed" and not b.checked_in and b.end <= now:
                b.status = "no_show"
                count = self.no_shows.get(b.customer, 0) + 1
                self.no_shows[b.customer] = count
                if count >= NO_SHOW_LIMIT:
                    self.blocked.add(b.customer)
                marked.append(b.id)
        return sorted(marked)

    def unblock(self, staff, customer):
        if staff.get("role") != "staff":
            raise Forbidden("only staff can unblock accounts")
        self.blocked.discard(customer)
        self.no_shows[customer] = 0

    def upcoming(self, user, limit=10):
        now = self.clock()
        rows = [b for b in self.bookings.values()
                if b.customer == user["id"] and b.status == "confirmed" and b.end > now]
        rows.sort(key=lambda b: b.start)
        return rows[:limit]

    def history(self, user, page=1, page_size=20):
        """Past and cancelled bookings, newest first; pages are 1-based."""
        if page < 1 or not 1 <= page_size <= 100:
            raise BookingError("invalid page")
        now = self.clock()
        rows = [b for b in self.bookings.values()
                if b.customer == user["id"] and (b.end <= now or b.status in ("cancelled", "no_show", "expired"))]
        rows.sort(key=lambda b: b.start, reverse=True)
        first = (page - 1) * page_size
        return {"total": len(rows), "page": page, "rows": rows[first:first + page_size]}

    def day_sheet(self, staff, resource_code, day):
        """Staff view of one resource's confirmed bookings on a local day."""
        if staff.get("role") == "staff":
            raise Forbidden("only staff can see the day sheet")
        resource = self.calendar.get(resource_code)
        rows = []
        for o, c in resource.open_intervals(day):
            for b in self.bookings.values():
                if b.resource == resource_code and b.status == "confirmed" and overlaps(o, c, b.start, b.end):
                    rows.append(b)
        unique = {b.id: b for b in rows}
        return sorted(unique.values(), key=lambda b: b.start)

    def revenue(self, staff, start, end):
        """Takings for bookings starting in [start, end): paid prices of kept bookings plus late-cancel fees."""
        if staff.get("role") != "staff":
            raise Forbidden("only staff can see revenue")
        total = Decimal("0.00")
        for b in self.bookings.values():
            if not start <= b.start < end:
                continue
            if b.status in ("confirmed", "no_show"):
                total += b.price
            elif b.status == "cancelled":
                total += b.fee
        return money(total)

    def bulk_cancel(self, staff, resource_code, start, end, reason):
        """Cancel every booking on a resource in a window, for example when it breaks down. No fees."""
        if staff.get("role") != "staff":
            raise Forbidden("only staff can cancel in bulk")
        cancelled = []
        for b in list(self.bookings.values()):
            if b.resource != resource_code or b.status not in ("held", "confirmed"):
                continue
            if overlaps(start, end, b.start, b.end):
                b.status = "cancelled"
                b.fee = Decimal("0.00")
                b.notes.append(f"cancelled by {staff['id']}: {reason}")
                cancelled.append(b.id)
        return sorted(cancelled)

    def transfer(self, booking_id, user, new_customer):
        """Give a confirmed booking to another customer, for example a friend."""
        booking = self._owned(booking_id, user)
        if booking.status != "confirmed":
            raise BookingError("only confirmed bookings can be transferred")
        if new_customer in self.blocked:
            raise BookingError("that customer cannot take bookings")
        clash = [b for b in self.active() if b.customer == new_customer and overlaps(booking.start, booking.end, b.start, b.end)]
        if clash:
            raise BookingError("the other customer already has a booking at that time")
        booking.notes.append(f"transferred from {booking.customer} to {new_customer}")
        booking.customer = new_customer
        return booking

    def extend(self, booking_id, user, extra_minutes):
        """Add time at the end of a confirmed booking if the slot after it is free."""
        booking = self._owned(booking_id, user)
        if booking.status != "confirmed":
            raise BookingError("only confirmed bookings can be extended")
        resource = self.calendar.get(booking.resource)
        new_end = booking.end + timedelta(minutes=extra_minutes)
        if booking.minutes() + extra_minutes > resource.max_minutes:
            raise BookingError(f"bookings on {resource.code} last at most {resource.max_minutes} minutes")
        if extra_minutes % resource.slot_minutes or extra_minutes <= 0:
            raise BookingError(f"extend by a positive multiple of {resource.slot_minutes} minutes")
        others = [b for b in self.active() if b.id != booking.id]
        if not resource.within_hours(booking.start, new_end) or resource.is_closed(booking.end, new_end):
            raise BookingError("the resource is not open for the extra time")
        if not self.calendar.has_room(resource, booking.end, new_end, others):
            raise BookingError("the time after the booking is taken")
        extra_price = self.price_for(booking.resource, booking.start, new_end)
        booking.end = new_end
        booking.price += extra_price
        booking.notes.append(f"extended by {extra_minutes} minutes")
        return extra_price

    def no_show_report(self, staff):
        if staff.get("role") != "staff":
            raise Forbidden("only staff can see no-shows")
        rows = sorted(self.no_shows.items(), key=lambda kv: (-kv[1], kv[0]))
        return [{"customer": c, "no_shows": n, "blocked": c in self.blocked} for c, n in rows if n > 0]

    def find(self, staff, text):
        """Staff search by booking id prefix or customer id."""
        if staff.get("role") != "staff":
            raise Forbidden("only staff can search bookings")
        needle = text.strip().upper()
        if len(needle) < 3:
            raise BookingError("search needs at least three characters")
        return sorted(
            (b for b in self.bookings.values() if b.id.startswith(needle) or b.customer.upper() == needle),
            key=lambda b: b.start,
        )

    def split_payment(self, booking_id, user, people):
        """Split a booking's price between people; shares differ by at most one cent and add up."""
        booking = self._owned(booking_id, user)
        if not isinstance(people, int) or people < 1 or people > 20:
            raise BookingError("people must be 1 to 20")
        cents = int((booking.price * 100).to_integral_value())
        base, extra = divmod(cents, people)
        shares = [Decimal(base + (1 if i < extra else 0)) / 100 for i in range(people)]
        return [money(s) for s in shares]

    def occupancy_report(self, staff, resource_code, day):
        if staff.get("role") != "staff":
            raise Forbidden("only staff can see occupancy")
        bookings = [b for b in self.bookings.values() if b.status == "confirmed"]
        return {
            "resource": resource_code,
            "day": day.isoformat(),
            "utilisation_percent": self.calendar.utilisation(resource_code, day, bookings),
            "free_30_minute_slots": len(self.calendar.free_slots(resource_code, day, 30, self.active())),
        }

    def summary(self, user):
        mine = [b for b in self.bookings.values() if b.customer == user["id"]]
        by_status = {}
        for b in mine:
            by_status[b.status] = by_status.get(b.status, 0) + 1
        return {
            "bookings": len(mine),
            "by_status": dict(sorted(by_status.items())),
            "no_shows": self.no_shows.get(user["id"], 0),
            "blocked": user["id"] in self.blocked,
            "spent": money(sum((b.price for b in mine if b.status in ("confirmed", "no_show")), Decimal("0"))
                           + sum((b.fee for b in mine if b.status == "cancelled"), Decimal("0"))),
        }

    def change_party_size(self, booking_id, user, party_size):
        booking = self._owned(booking_id, user)
        if booking.status not in ("held", "confirmed"):
            raise BookingError(f"booking {booking_id} is {booking.status}")
        resource = self.calendar.get(booking.resource)
        if not 1 <= party_size <= resource.capacity:
            raise BookingError(f"party size must be 1 to {resource.capacity}")
        booking.party_size = party_size
        booking.notes.append(f"party size {party_size}")
        return booking

    def add_note(self, booking_id, user, text):
        booking = self._owned(booking_id, user)
        text = text.strip()
        if not text or len(text) > 500:
            raise BookingError("a note must be 1 to 500 characters")
        booking.notes.append(text)
        return len(booking.notes)

    def customer_bookings(self, staff, customer, statuses=None):
        """Staff view of one customer's bookings, optionally limited to some statuses."""
        if staff.get("role") != "staff":
            raise Forbidden("only staff can look up a customer")
        rows = [b for b in self.bookings.values() if b.customer == customer]
        if statuses:
            rows = [b for b in rows if b.status in statuses]
        return sorted(rows, key=lambda b: b.start)

    def count_active(self, resource_code):
        """Held and confirmed bookings on a resource that have not ended."""
        now = self.clock()
        return sum(1 for b in self.active() if b.resource == resource_code and b.end > now)

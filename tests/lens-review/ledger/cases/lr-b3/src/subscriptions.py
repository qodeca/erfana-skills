"""Subscriptions: plans, billing periods, trials, seats, plan changes with proration, usage tiers."""

import calendar
from dataclasses import dataclass, field
from datetime import date, timedelta
from decimal import Decimal

import money

INTERVALS = ("month", "year")


class SubscriptionError(ValueError):
    pass


@dataclass(frozen=True)
class Plan:
    code: str
    name: str
    interval: str
    price_per_seat: Decimal
    included_units: int = 0
    tiers: tuple = ()
    min_seats: int = 1
    max_seats: int = 500

    def validate(self):
        if self.interval not in INTERVALS:
            raise SubscriptionError(f"unknown interval {self.interval}")
        if self.price_per_seat < 0:
            raise SubscriptionError("price cannot be negative")
        if not 1 <= self.min_seats <= self.max_seats:
            raise SubscriptionError("seat limits are inconsistent")
        previous = 0
        for upto, _price in self.tiers:
            if upto is not None and upto <= previous:
                raise SubscriptionError("tiers must be in increasing order")
            previous = upto if upto is not None else previous
        return self


def add_months(day, months):
    """Same day of month, clamped to the last day of a shorter month."""
    month_index = day.month - 1 + months
    year = day.year + month_index // 12
    month = month_index % 12 + 1
    last = calendar.monthrange(year, month)[1]
    return date(year, month, min(day.day, last))


def period_end(start, interval, anchor_day=None):
    """End (exclusive) of the billing period that starts at start."""
    months = 1 if interval == "month" else 12
    end = add_months(start, months)
    if anchor_day is not None:
        last = calendar.monthrange(end.year, end.month)[1]
        end = date(end.year, end.month, min(anchor_day, last))
    return end


def usage_charge(plan, units):
    """Graduated tiers: each unit is priced at the tier it falls in. Included units are free."""
    billable = max(0, units - plan.included_units)
    total = Decimal("0")
    lower = 0
    for upto, unit_price in plan.tiers:
        if billable <= lower:
            break
        top = billable if upto is None else min(billable, upto)
        total += Decimal(top - lower) * Decimal(unit_price)
        lower = top if upto is None else upto
    return money.to_money(total)


@dataclass
class Subscription:
    id: str
    customer_id: str
    plan: Plan
    seats: int
    started_on: date
    current_start: date
    current_end: date
    anchor_day: int
    status: str = "active"
    trial_end: date = None
    cancel_at_period_end: bool = False
    paused_from: date = None
    usage: dict = field(default_factory=dict)
    pending_credit: Decimal = Decimal("0.00")
    events: list = field(default_factory=list)

    def in_trial(self, today):
        return self.trial_end is not None and today < self.trial_end

    def period_days(self):
        return (self.current_end - self.current_start).days

    def remaining_days(self, today):
        return max(0, (self.current_end - today).days)

    def period_price(self):
        return money.to_money(self.plan.price_per_seat * self.seats)


class SubscriptionBook:
    def __init__(self, plans):
        self.plans = {p.code: p.validate() for p in plans}
        self.subscriptions = {}
        self.counter = 0

    def plan(self, code):
        try:
            return self.plans[code]
        except KeyError:
            raise SubscriptionError(f"unknown plan {code}") from None

    def get(self, sub_id):
        try:
            return self.subscriptions[sub_id]
        except KeyError:
            raise SubscriptionError(f"unknown subscription {sub_id}") from None

    def _check_seats(self, plan, seats):
        if not isinstance(seats, int) or isinstance(seats, bool):
            raise SubscriptionError("seats must be a whole number")
        if not plan.min_seats <= seats <= plan.max_seats:
            raise SubscriptionError(f"plan {plan.code} allows {plan.min_seats} to {plan.max_seats} seats")

    def subscribe(self, customer_id, plan_code, seats, start, trial_days=0):
        plan = self.plan(plan_code)
        self._check_seats(plan, seats)
        if trial_days < 0 or trial_days > 60:
            raise SubscriptionError("trial must be between 0 and 60 days")
        for existing in self.subscriptions.values():
            if existing.customer_id == customer_id and existing.plan.code == plan_code and existing.status != "cancelled":
                raise SubscriptionError(f"customer {customer_id} already has plan {plan_code}")
        self.counter += 1
        sub_id = f"SUB-{self.counter:05d}"
        trial_end = start + timedelta(days=trial_days) if trial_days else None
        first_start = trial_end or start
        sub = Subscription(
            id=sub_id,
            customer_id=customer_id,
            plan=plan,
            seats=seats,
            started_on=start,
            current_start=first_start,
            current_end=period_end(first_start, plan.interval, first_start.day),
            anchor_day=first_start.day,
            trial_end=trial_end,
        )
        sub.events.append((start, "subscribed", plan_code, seats))
        self.subscriptions[sub_id] = sub
        return sub

    def record_usage(self, sub_id, day, units):
        sub = self.get(sub_id)
        if units < 0:
            raise SubscriptionError("usage cannot be negative")
        if not sub.current_start <= day < sub.current_end:
            raise SubscriptionError("usage is outside the current period")
        key = day.isoformat()
        sub.usage[key] = sub.usage.get(key, 0) + units
        return sum(sub.usage.values())

    def proration(self, sub, today, new_price):
        """Credit for the unused part of the old price and charge for the new one, by remaining days."""
        days = sub.period_days()
        remaining = days - sub.remaining_days(today)
        if days == 0:
            return Decimal("0.00"), Decimal("0.00")
        credit = money.to_money(sub.period_price() * remaining / days)
        charge = money.to_money(new_price * remaining / days)
        return credit, charge

    def change_seats(self, sub_id, seats, today):
        sub = self.get(sub_id)
        if sub.status != "active":
            raise SubscriptionError(f"subscription {sub_id} is {sub.status}")
        self._check_seats(sub.plan, seats)
        if sub.in_trial(today):
            sub.seats = seats
            sub.events.append((today, "seats", seats))
            return Decimal("0.00")
        new_price = money.to_money(sub.plan.price_per_seat * seats)
        credit, charge = self.proration(sub, today, new_price)
        sub.seats = seats
        sub.events.append((today, "seats", seats))
        net = charge - credit
        if net < 0:
            sub.pending_credit += -net
            return Decimal("0.00")
        return net

    def change_plan(self, sub_id, plan_code, today):
        sub = self.get(sub_id)
        if sub.status != "active":
            raise SubscriptionError(f"subscription {sub_id} is {sub.status}")
        new_plan = self.plan(plan_code)
        if new_plan.code == sub.plan.code:
            raise SubscriptionError("already on this plan")
        self._check_seats(new_plan, sub.seats)
        if new_plan.interval != sub.plan.interval:
            # Interval changes take effect at renewal so no period is billed twice.
            sub.events.append((today, "plan-change-scheduled", plan_code))
            sub.scheduled_plan = new_plan
            return Decimal("0.00")
        new_price = money.to_money(new_plan.price_per_seat * sub.seats)
        credit, charge = self.proration(sub, today, new_price)
        sub.plan = new_plan
        sub.events.append((today, "plan", plan_code))
        net = charge - credit
        if net < 0:
            sub.pending_credit += -net
            return Decimal("0.00")
        return net

    def cancel(self, sub_id, today, at_period_end=True):
        sub = self.get(sub_id)
        if sub.status == "cancelled":
            raise SubscriptionError("already cancelled")
        if at_period_end and not sub.in_trial(today):
            sub.cancel_at_period_end = True
            sub.events.append((today, "cancel-scheduled"))
            return sub.current_end
        sub.status = "cancelled"
        sub.events.append((today, "cancelled"))
        return today

    def pause(self, sub_id, today):
        sub = self.get(sub_id)
        if sub.status != "active":
            raise SubscriptionError("only active subscriptions can be paused")
        sub.status = "paused"
        sub.paused_from = today
        sub.events.append((today, "paused"))

    def resume(self, sub_id, today):
        """Resuming shifts the current period by the paused days."""
        sub = self.get(sub_id)
        if sub.status != "paused":
            raise SubscriptionError("subscription is not paused")
        paused_days = (today - sub.paused_from).days
        sub.current_end = sub.current_end + timedelta(days=paused_days)
        sub.status = "active"
        sub.paused_from = None
        sub.events.append((today, "resumed", paused_days))
        return sub.current_end

    def renewal_lines(self, sub):
        """Invoice lines for the period that just ended plus the next period in advance."""
        lines = []
        units = sum(sub.usage.values())
        usage = usage_charge(sub.plan, units)
        if usage > 0:
            lines.append((f"Usage {units} units {sub.current_start.isoformat()} to {sub.current_end.isoformat()}", usage))
        plan = getattr(sub, "scheduled_plan", None) or sub.plan
        price = money.to_money(plan.price_per_seat * sub.seats)
        lines.append((f"{plan.name}, {sub.seats} seats, {plan.interval}", price))
        if sub.pending_credit > 0:
            credit = min(sub.pending_credit, sum(amount for _text, amount in lines))
            lines.append(("Credit from earlier changes", -credit))
        return lines

    def renew(self, sub_id, today):
        sub = self.get(sub_id)
        if sub.status != "active":
            return None
        if today < sub.current_end:
            return None
        if sub.cancel_at_period_end:
            sub.status = "cancelled"
            sub.events.append((sub.current_end, "cancelled"))
            return None
        lines = self.renewal_lines(sub)
        credit_used = -sum(amount for _text, amount in lines if amount < 0)
        sub.pending_credit -= credit_used
        scheduled = getattr(sub, "scheduled_plan", None)
        if scheduled is not None:
            sub.plan = scheduled
            sub.scheduled_plan = None
        sub.current_start = sub.current_end
        sub.current_end = period_end(sub.current_start, sub.plan.interval, sub.anchor_day)
        sub.usage = {}
        sub.events.append((sub.current_start, "renewed"))
        return lines

    def renew_all(self, today):
        out = {}
        for sub_id in sorted(self.subscriptions):
            lines = self.renew(sub_id, today)
            if lines:
                out[sub_id] = lines
        return out

    def first_invoice_lines(self, sub_id):
        """The first period is billed in advance unless the subscription starts with a trial."""
        sub = self.get(sub_id)
        if sub.trial_end is not None:
            return []
        return [(f"{sub.plan.name}, {sub.seats} seats, {sub.plan.interval}", sub.period_price())]

    def mrr(self):
        """Monthly recurring revenue of active subscriptions; yearly plans count one twelfth."""
        total = Decimal("0.00")
        for sub in self.subscriptions.values():
            if sub.status != "active":
                continue
            price = sub.period_price()
            if sub.plan.interval == "year":
                price = price / 12
            total += price
        return money.to_money(total)

    def churned_between(self, start, end):
        """Subscriptions whose cancellation happened in [start, end)."""
        out = []
        for sub in self.subscriptions.values():
            for event in sub.events:
                if event[1] == "cancelled" and start <= event[0] < end:
                    out.append(sub.id)
                    break
        return sorted(out)

    def seats_by_customer(self, customer_id):
        return sum(s.seats for s in self.subscriptions.values() if s.customer_id == customer_id and s.status == "active")

    def trial_ending(self, today, within_days=3):
        """Subscriptions whose trial ends in the next within_days days, for reminder emails."""
        horizon = today + timedelta(days=within_days)
        rows = []
        for sub in self.subscriptions.values():
            if sub.status == "active" and sub.trial_end is not None and today <= sub.trial_end <= horizon:
                rows.append((sub.trial_end, sub.id, sub.customer_id))
        return [{"id": sid, "customer": cid, "trial_end": end.isoformat()} for end, sid, cid in sorted(rows)]

    def history(self, sub_id):
        sub = self.get(sub_id)
        return [
            {"on": event[0].isoformat(), "what": event[1], "detail": list(event[2:])}
            for event in sub.events
        ]

    def transfer(self, sub_id, new_customer_id, today):
        """Move a subscription to another customer account, keeping its period and price."""
        sub = self.get(sub_id)
        if sub.status == "cancelled":
            raise SubscriptionError("cannot transfer a cancelled subscription")
        for other in self.subscriptions.values():
            if other.customer_id == new_customer_id and other.plan.code == sub.plan.code and other.status != "cancelled":
                raise SubscriptionError(f"customer {new_customer_id} already has plan {sub.plan.code}")
        previous = sub.customer_id
        sub.customer_id = new_customer_id
        sub.pending_credit = Decimal("0.00")
        sub.events.append((today, "transferred", previous, new_customer_id))
        return sub

    def forecast(self, months, today):
        """Expected plan revenue per month for the next months, without usage."""
        rows = []
        for i in range(months):
            month_start = add_months(date(today.year, today.month, 1), i)
            month_end = add_months(month_start, 1)
            total = Decimal("0.00")
            for sub in self.subscriptions.values():
                if sub.status != "active":
                    continue
                renewal = sub.current_end
                while renewal < month_end:
                    if renewal >= month_start:
                        total += sub.period_price()
                    renewal = period_end(renewal, sub.plan.interval, sub.anchor_day)
            rows.append((month_start.isoformat()[:7], money.to_money(total)))
        return rows

    def pending_credit_total(self, customer_id):
        """Credit from earlier seat and plan changes still owed to a customer."""
        total = Decimal("0.00")
        for sub in self.subscriptions.values():
            if sub.customer_id == customer_id and sub.status != "cancelled":
                total += sub.pending_credit
        return money.to_money(total)

    def preview_next_invoice(self, sub_id):
        """What the next renewal would bill: the renewal lines and their total."""
        sub = self.get(sub_id)
        lines = self.renewal_lines(sub)
        total = sum((amount for _text, amount in lines), Decimal("0.00"))
        return {"lines": lines, "total": money.to_money(total)}

    def seats_on_plan(self, plan_code):
        """Paid seats on a plan across active subscriptions."""
        self.plan(plan_code)
        total = 0
        for sub in self.subscriptions.values():
            if sub.plan.code != plan_code or sub.status != "active":
                continue
            total += sub.seats
        return total

    def seat_utilisation(self, sub_id, active_users):
        """Share of paid seats in use, as a whole percent."""
        sub = self.get(sub_id)
        if active_users < 0:
            raise SubscriptionError("active users cannot be negative")
        used = min(active_users, sub.seats)
        return int((Decimal(used) * 100 / Decimal(sub.seats)).to_integral_value())

    def customers_on_plan(self, plan_code):
        self.plan(plan_code)
        return sorted({s.customer_id for s in self.subscriptions.values() if s.plan.code == plan_code and s.status == "active"})

    def cancel_all_for_customer(self, customer_id, today):
        """Account closure: cancel every subscription of the customer immediately."""
        cancelled = []
        for sub in self.subscriptions.values():
            if sub.customer_id == customer_id and sub.status != "cancelled":
                sub.status = "cancelled"
                sub.cancel_at_period_end = False
                sub.events.append((today, "cancelled", "account closed"))
                cancelled.append(sub.id)
        return sorted(cancelled)

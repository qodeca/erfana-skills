"""Invoices: lines, discounts, VAT, payments, credit notes, dunning and ageing."""

from dataclasses import dataclass, field
from datetime import date, timedelta
from decimal import Decimal

import money
import tax

STATUSES = ("draft", "issued", "partially_paid", "paid", "void")

PAYMENT_TERMS_DAYS = {"immediate": 0, "net14": 14, "net30": 30, "net60": 60}

LATE_FEE_PERCENT_PER_MONTH = Decimal("1.5")


class InvoiceError(ValueError):
    pass


@dataclass
class Line:
    description: str
    quantity: Decimal
    unit_price: Decimal
    category: str = "standard"
    discount_percent: Decimal = Decimal("0")

    def net(self):
        gross = money.to_money(Decimal(self.quantity) * Decimal(self.unit_price))
        return gross - money.percent_of(gross, self.discount_percent)


@dataclass
class Payment:
    paid_on: date
    amount: Decimal
    reference: str


@dataclass
class Invoice:
    number: str
    customer: dict
    seller_country: str
    currency: str
    issued_on: date
    terms: str = "net30"
    lines: list = field(default_factory=list)
    payments: list = field(default_factory=list)
    credits: list = field(default_factory=list)
    status: str = "draft"
    notes: list = field(default_factory=list)

    @property
    def due_on(self):
        return self.issued_on + timedelta(days=PAYMENT_TERMS_DAYS[self.terms])

    def add_line(self, description, quantity, unit_price, category="standard", discount_percent="0"):
        if self.status != "draft":
            raise InvoiceError("only draft invoices can be edited")
        quantity = Decimal(str(quantity))
        if quantity <= 0:
            raise InvoiceError("quantity must be positive")
        unit_price = money.to_money(unit_price)
        if unit_price < 0:
            raise InvoiceError("unit price cannot be negative")
        discount = Decimal(str(discount_percent))
        if not Decimal("0") <= discount <= Decimal("100"):
            raise InvoiceError("discount must be between 0 and 100 percent")
        line = Line(description.strip(), quantity, unit_price, category, discount)
        self.lines.append(line)
        return line

    def remove_line(self, index):
        if self.status != "draft":
            raise InvoiceError("only draft invoices can be edited")
        if not 0 <= index < len(self.lines):
            raise InvoiceError(f"no line {index}")
        return self.lines.pop(index)

    def vat_rate(self, line):
        return tax.rate_for(self.seller_country, self.customer["country"], line.category, self.customer.get("vat_id"))

    def subtotal(self):
        return sum((line.net() for line in self.lines), Decimal("0.00"))

    def vat_breakdown(self):
        """VAT per rate, computed on the sum of net amounts at that rate."""
        by_rate = {}
        for line in self.lines:
            rate = self.vat_rate(line)
            by_rate[rate] = by_rate.get(rate, Decimal("0.00")) + line.net()
        return {rate: {"net": net, "vat": money.percent_of(net, rate)} for rate, net in sorted(by_rate.items())}

    def vat_total(self):
        return sum((row["vat"] for row in self.vat_breakdown().values()), Decimal("0.00"))

    def credited(self):
        return sum((c["amount"] for c in self.credits), Decimal("0.00"))

    def total(self):
        return self.subtotal() + self.vat_total()

    def paid(self):
        return sum((p.amount for p in self.payments), Decimal("0.00"))

    def balance(self):
        return self.total() - self.credited() - self.paid()

    def issue(self, on=None):
        if self.status != "draft":
            raise InvoiceError(f"invoice {self.number} is already {self.status}")
        if not self.lines:
            raise InvoiceError("an invoice needs at least one line")
        if on is not None:
            self.issued_on = on
        self.status = "issued"

    def void(self, reason):
        if self.status in ("paid", "partially_paid"):
            raise InvoiceError("an invoice with payments cannot be voided; issue a credit note")
        if self.status == "void":
            raise InvoiceError("invoice is already void")
        self.status = "void"
        self.notes.append(f"voided: {reason}")

    def is_overdue(self, today):
        return self.status in ("issued", "partially_paid") and today > self.due_on and self.balance() > 0

    def days_overdue(self, today):
        if not self.is_overdue(today):
            return 0
        return (today - self.due_on).days


class Ledger:
    """Holds invoices, numbers them per year, and records payments and credits."""

    def __init__(self, seller_country, currency="EUR", prefix="FV"):
        self.seller_country = seller_country
        self.currency = currency
        self.prefix = prefix
        self.invoices = {}
        self.sequence = {}
        self.unapplied = {}

    def next_number(self, year):
        n = self.sequence.get(year, 0) + 1
        self.sequence[year] = n
        return f"{self.prefix}/{year}/{n:05d}"

    def create(self, customer, issued_on, terms="net30"):
        if terms not in PAYMENT_TERMS_DAYS:
            raise InvoiceError(f"unknown payment terms: {terms}")
        for key in ("id", "name", "country", "email"):
            if not customer.get(key):
                raise InvoiceError(f"customer is missing {key}")
        number = self.next_number(issued_on.year)
        invoice = Invoice(number, dict(customer), self.seller_country, self.currency, issued_on, terms)
        self.invoices[number] = invoice
        return invoice

    def get(self, number):
        try:
            return self.invoices[number]
        except KeyError:
            raise InvoiceError(f"unknown invoice {number}") from None

    def for_customer(self, customer_id, include_void=False):
        rows = [inv for inv in self.invoices.values() if inv.customer["id"] == customer_id]
        if not include_void:
            rows = [inv for inv in rows if inv.status != "void"]
        return sorted(rows, key=lambda inv: (inv.issued_on, inv.number))

    def record_payment(self, number, amount, paid_on, reference):
        invoice = self.get(number)
        if invoice.status not in ("issued", "partially_paid"):
            raise InvoiceError(f"invoice {number} cannot take payments while {invoice.status}")
        amount = money.to_money(amount)
        if amount <= 0:
            raise InvoiceError("payment must be positive")
        if any(p.reference == reference for p in invoice.payments):
            raise InvoiceError(f"payment {reference} is already recorded")
        balance = invoice.balance()
        applied = min(amount, balance)
        invoice.payments.append(Payment(paid_on, applied, reference))
        overpaid = amount - applied
        if overpaid > 0:
            cid = invoice.customer["id"]
            self.unapplied[cid] = self.unapplied.get(cid, Decimal("0.00")) + overpaid
        invoice.status = "paid" if invoice.balance() == 0 else "partially_paid"
        return overpaid

    def apply_unapplied(self, customer_id):
        """Use a customer's unapplied cash on their oldest open invoices first."""
        cash = self.unapplied.get(customer_id, Decimal("0.00"))
        applied = []
        for invoice in self.for_customer(customer_id):
            if cash <= 0:
                break
            if invoice.status not in ("issued", "partially_paid"):
                continue
            take = min(cash, invoice.balance())
            if take <= 0:
                continue
            invoice.payments.append(Payment(invoice.issued_on, take, f"credit-{customer_id}"))
            invoice.status = "paid" if invoice.balance() == 0 else "partially_paid"
            cash -= take
            applied.append((invoice.number, take))
        self.unapplied[customer_id] = cash
        return applied

    def credit_note(self, number, amount, reason, on):
        invoice = self.get(number)
        if invoice.status in ("draft", "void"):
            raise InvoiceError("credit notes apply to issued invoices only")
        amount = money.to_money(amount)
        if amount <= 0:
            raise InvoiceError("credit must be positive")
        creditable = invoice.total() - invoice.credited()
        if amount > creditable:
            raise InvoiceError(f"credit {amount} exceeds the creditable amount {creditable}")
        invoice.credits.append({"amount": amount, "reason": reason, "on": on})
        if invoice.balance() <= 0 and invoice.status != "paid":
            invoice.status = "paid"
        return invoice.balance()

    def late_fee(self, number, today):
        """Simple interest on the open balance for each started month overdue."""
        invoice = self.get(number)
        days = invoice.days_overdue(today)
        if days == 0:
            return Decimal("0.00")
        months = (days + 29) // 30
        return money.percent_of(invoice.balance(), LATE_FEE_PERCENT_PER_MONTH * months)

    def ageing(self, today):
        """Open balances in buckets: current, 1-30, 31-60, 61-90, over 90 days overdue."""
        buckets = {"current": Decimal("0.00"), "1-30": Decimal("0.00"), "31-60": Decimal("0.00"),
                   "61-90": Decimal("0.00"), "90+": Decimal("0.00")}
        for invoice in self.invoices.values():
            if invoice.status not in ("issued", "partially_paid"):
                continue
            balance = invoice.balance()
            if balance <= 0:
                continue
            days = invoice.days_overdue(today)
            if days == 0:
                key = "current"
            elif days <= 30:
                key = "1-30"
            elif days <= 60:
                key = "31-60"
            elif days <= 90:
                key = "61-90"
            else:
                key = "90+"
            buckets[key] += balance
        return buckets

    def dunning_plan(self, today):
        """Reminder level per overdue invoice: 1 after 7 days, 2 after 21, final after 45."""
        plan = []
        for invoice in sorted(self.invoices.values(), key=lambda inv: inv.due_on):
            days = invoice.days_overdue(today)
            if days < 7:
                continue
            if days >= 45:
                level = "final"
            elif days >= 21:
                level = "second"
            else:
                level = "first"
            plan.append({"number": invoice.number, "email": invoice.customer["email"], "days": days, "level": level})
        return plan

    def statement(self, customer_id, start, end):
        """Movements for a customer between start and end, both inclusive."""
        rows = []
        for invoice in self.for_customer(customer_id):
            if start <= invoice.issued_on <= end and invoice.status != "draft":
                rows.append((invoice.issued_on, f"Invoice {invoice.number}", invoice.total()))
            for p in invoice.payments:
                if start <= p.paid_on <= end:
                    rows.append((p.paid_on, f"Payment {p.reference}", -p.amount))
            for c in invoice.credits:
                if start <= c["on"] <= end:
                    rows.append((c["on"], f"Credit {invoice.number}: {c['reason']}", -c["amount"]))
        rows.sort(key=lambda r: r[0])
        running = Decimal("0.00")
        out = []
        for when, text, amount in rows:
            running += amount
            out.append({"date": when.isoformat(), "text": text, "amount": amount, "balance": running})
        return out

    def revenue_by_month(self, year):
        totals = {m: Decimal("0.00") for m in range(1, 13)}
        for invoice in self.invoices.values():
            if invoice.status in ("draft", "void") or invoice.issued_on.year != year:
                continue
            totals[invoice.issued_on.month] += invoice.subtotal() - invoice.credited()
        return totals

    def vat_return(self, year, quarter):
        """Output VAT per rate for invoices issued in the quarter."""
        if quarter not in (1, 2, 3, 4):
            raise InvoiceError("quarter must be 1 to 4")
        first_month = 3 * (quarter - 1) + 1
        months = range(first_month, first_month + 3)
        result = {}
        for invoice in self.invoices.values():
            if invoice.status in ("draft", "void"):
                continue
            if invoice.issued_on.year != year or invoice.issued_on.month not in months:
                continue
            for rate, row in invoice.vat_breakdown().items():
                acc = result.setdefault(rate, {"net": Decimal("0.00"), "vat": Decimal("0.00")})
                acc["net"] += row["net"]
                acc["vat"] += row["vat"]
        return dict(sorted(result.items()))

    def render_text(self, number):
        invoice = self.get(number)
        cur = invoice.currency
        out = [
            f"Invoice {invoice.number}",
            f"Issued {invoice.issued_on.isoformat()}, due {invoice.due_on.isoformat()}",
            f"Bill to: {invoice.customer['name']} ({invoice.customer['country']})",
            "",
        ]
        for line in invoice.lines:
            out.append(f"{line.description:<40} {line.quantity:>6} x {money.fmt(line.unit_price, cur):>14} = {money.fmt(line.net(), cur):>14}")
        out.append("")
        out.append(f"{'Net':<40} {money.fmt(invoice.subtotal(), cur):>14}")
        for rate, row in invoice.vat_breakdown().items():
            out.append(f"{'VAT ' + str(rate) + ' %':<40} {money.fmt(row['vat'], cur):>14}")
        out.append(f"{'Total':<40} {money.fmt(invoice.total(), cur):>14}")
        if invoice.credited():
            out.append(f"{'Credited':<40} {money.fmt(-invoice.credited(), cur):>14}")
        if invoice.paid():
            out.append(f"{'Paid':<40} {money.fmt(-invoice.paid(), cur):>14}")
        out.append(f"{'Balance due':<40} {money.fmt(invoice.balance(), cur):>14}")
        if invoice.customer.get("vat_id") and invoice.vat_total() == 0:
            out.append("Reverse charge: VAT to be accounted for by the recipient.")
        return "\n".join(out)

    def export_csv(self, year):
        def cell(value):
            text = "" if value is None else str(value)
            if text[:1] in ("=", "+", "-", "@"):
                text = "'" + text
            if any(ch in text for ch in ',"\n'):
                text = '"' + text.replace('"', '""') + '"'
            return text

        rows = ["number,customer,issued_on,due_on,net,vat,total,balance,status"]
        for invoice in sorted(self.invoices.values(), key=lambda inv: inv.number):
            if invoice.issued_on.year != year:
                continue
            rows.append(",".join(cell(v) for v in (
                invoice.number, invoice.customer["name"], invoice.issued_on.isoformat(), invoice.due_on.isoformat(),
                invoice.subtotal(), invoice.vat_total(), invoice.total(), invoice.balance(), invoice.status,
            )))
        return "\n".join(rows)

    def split_invoice(self, number, shares):
        """Split a draft invoice's lines across cost centres by percentage shares summing to 100."""
        invoice = self.get(number)
        if invoice.status != "draft":
            raise InvoiceError("only draft invoices can be split")
        if sum(Decimal(str(s)) for s in shares.values()) != Decimal("100"):
            raise InvoiceError("shares must sum to 100")
        names = list(shares)
        result = {name: [] for name in names}
        for line in invoice.lines:
            parts = money.allocate(line.net(), [shares[n] for n in names])
            for name, part in zip(names, parts):
                result[name].append((line.description, part))
        return result

    def write_off(self, number, today, minimum_days=180):
        invoice = self.get(number)
        if invoice.days_overdue(today) < minimum_days:
            raise InvoiceError(f"invoice {number} is not old enough to write off")
        amount = invoice.balance()
        invoice.credits.append({"amount": amount, "reason": "written off", "on": today})
        invoice.status = "paid"
        invoice.notes.append(f"written off {amount} on {today.isoformat()}")
        return amount

    def duplicate(self, number, issued_on):
        """Start a new draft with the same customer, terms and lines."""
        source = self.get(number)
        copy = self.create(source.customer, issued_on, source.terms)
        for line in source.lines:
            copy.add_line(line.description, line.quantity, line.unit_price, line.category, line.discount_percent)
        return copy

    def customer_summary(self, customer_id, today):
        invoices = self.for_customer(customer_id)
        open_items = [inv for inv in invoices if inv.status in ("issued", "partially_paid")]
        overdue = [inv for inv in open_items if inv.is_overdue(today)]
        return {
            "invoices": len(invoices),
            "open": len(open_items),
            "open_balance": sum((inv.balance() for inv in open_items), Decimal("0.00")),
            "overdue": len(overdue),
            "oldest_overdue_days": max((inv.days_overdue(today) for inv in overdue), default=0),
            "unapplied_cash": self.unapplied.get(customer_id, Decimal("0.00")),
        }

    def reissue_after_void(self, number, issued_on):
        """Void an issued invoice that has no payments and issue a corrected copy."""
        source = self.get(number)
        if source.payments:
            raise InvoiceError("an invoice with payments cannot be reissued")
        copy = self.duplicate(number, issued_on)
        source.void(f"replaced by {copy.number}")
        copy.notes.append(f"replaces {source.number}")
        return copy

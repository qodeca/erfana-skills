"""Writes payslips, the bank file and the hours for each site."""

import csv
import shutil
from pathlib import Path

from .bank import write_bank_file
from .hours import worked
from .money import show, to_cents

WIDTH = 46


def _hours(minutes):
    # Hundredths of an hour are rounded like cents.
    return show(to_cents(f"{minutes}/60"))


def _row(left, right):
    return f"{left:<{WIDTH - 12}}{right:>12}"


def payslip(wage, month):
    total = sum(line.amount for line in wage.lines)
    rows = [
        "Blankwerk Gebaeudereinigung",
        f"Payslip {month}",
        "",
        f"{wage.employee.name} ({wage.employee.id})",
        f"Shifts in the month: {wage.shifts}",
        f"Account ending in {wage.employee.iban[-4:]}",
        "",
    ]
    for line in wage.lines:
        text = line.text
        if line.minutes:
            text += f", {_hours(line.minutes)} h at {line.rate}"
        rows.append(_row(text, show(line.amount)))
    rows += ["-" * WIDTH, _row("Total", show(total))]
    if wage.deducted:
        rows.append(_row("Advance", f"-{show(wage.deducted)}"))
    rows.append(_row("Paid out", show(total - wage.deducted)))
    if wage.carried:
        rows += ["", f"Advance left for the next month: {show(wage.carried)}"]
    return "\n".join(rows) + "\n"


def write_sites(path, shifts, sites):
    with open(path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle, lineterminator="\n")
        writer.writerow(["site", "name", "shifts", "hours"])
        for id_, site in sorted(sites.items()):
            own = [shift for shift in shifts if shift.site == id_]
            writer.writerow([id_, site.name, len(own), _hours(sum(map(worked, own)))])


def write_month(out, month, wages, shifts, tables):
    """Write the folder of the month. Files of an earlier run are removed."""
    folder = Path(out) / month
    if folder.exists():
        shutil.rmtree(folder)
    folder.mkdir(parents=True)
    for wage in wages:
        path = folder / f"{wage.employee.id}.txt"
        path.write_text(payslip(wage, month), encoding="utf-8")
    payments = [(wage.employee, wage.payout) for wage in wages if wage.payout > 0]
    write_bank_file(folder / "bank.csv", payments, month)
    write_sites(folder / "sites.csv", shifts, tables.sites)
    return len(payments)

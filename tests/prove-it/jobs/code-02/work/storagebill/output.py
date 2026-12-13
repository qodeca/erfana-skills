"""Writes invoices as text files."""

from pathlib import Path


def render(invoice, month):
    rows = [
        "Kestrel Dock Storage",
        f"Storage invoice {month} for {invoice.customer}",
        "",
        f"{'Pallet':<16}{'In since':<12}{'Days':>6}{'Amount':>12}",
    ]
    for line in invoice.lines:
        rows.append(
            f"{line.pallet:<16}{line.arrived.isoformat():<12}{line.days:>6}{line.amount:>12}"
        )
    if invoice.minimum_charge:
        rows.append(f"{'Minimum charge':<34}{invoice.minimum_charge:>12}")
    rows.append(f"{'Total':<34}{invoice.total:>12}")
    return "\n".join(rows) + "\n"


def write_invoices(invoices, month, folder):
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    for invoice in invoices:
        path = folder / f"{month}_{invoice.customer}.txt"
        path.write_text(render(invoice, month), encoding="utf-8")

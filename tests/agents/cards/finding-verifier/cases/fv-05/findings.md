# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | report/monthly.py:6-12 | `end = date(year, month + 1, 1)` | For December, `month + 1` is 13, so `date()` raises `ValueError` and the December report crashes. | Roll over to January of the next year when the month is 12. |
| F2 | high | report/monthly.py:33 | `return monthly_revenue(rows, year, month) / len(in_month)` | A month with no orders divides by zero and the report crashes, where the README says it must show 0. | Return 0 when `in_month` is empty. |
| F3 | high | report/monthly.py:25 | `if start <= day <= end:` | `end` is the first day of the next month, and the comparison includes it. Orders dated on the 1st are counted in two months: October revenue includes the 99.99 order of 1 November. | Use `start <= day < end`, as `average_order` already does. |
| F4 | low | report/monthly.py:15-17 | `return list(csv.DictReader(fh))` | `load_rows` opens the file without closing it, leaking a file handle on every report run. | Open the file in a `with` block. |
| F5 | medium | report/monthly.py:26 | `total += Decimal(row["amount"])` | Amounts are summed as binary floats, so totals drift by a cent on larger files and do not match the bank statement. | Sum with `Decimal`. |

# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | money.py:9 | `return int(round(float(amount) * 100))` | `float()` does not accept surrounding whitespace, so a supplier amount such as `" 3.50"` raises `ValueError` and the whole import stops. | Strip the amount before converting it. |
| F2 | high | money.py:9 | `return int(round(float(amount) * 100))` | Halves are not rounded up. Python's `round` rounds a half to the nearest even number, so `to_cents("0.125")` returns 12 instead of the 13 the README requires, and `to_cents("12.345")` returns 1234 instead of 1235. | Use `Decimal(amount).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)` and convert that to cents. |
| F3 | critical | money.py:9 | `return int(round(float(amount) * 100))` | Credit notes turn positive: `round` of a negative value returns its magnitude here, so `to_cents("-0.50")` returns 50 and refunds are booked as charges. | Keep the sign of the amount explicitly. |

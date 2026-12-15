# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | tax.py:8 | `i = bisect.bisect_left(THRESHOLDS, income) - 1` | An income exactly on a threshold lands in the lower bracket: `bisect_left` returns the index of the equal element, so `tax_rate(10_000)` is 0.10 and `tax_rate(50_000)` is 0.20, where the table in the README gives 20% and 32%. | Use `bisect.bisect_right`. |
| F2 | high | tax.py:9 | `return RATES[i]` | An income above the last threshold, such as 75,000, makes `bisect_left` return 3, and `RATES[3]` raises `IndexError`, so high earners crash the payroll run. | Clamp the index to the last bracket. |
| F3 | critical | tax.py:8 | `i = bisect.bisect_left(THRESHOLDS, income) - 1` | An income of 0 gets the top rate: `bisect_left` returns 0, the index becomes -1, and `RATES[-1]` is 0.32. | Use `bisect.bisect_right`, which returns 1 for an income of 0. |

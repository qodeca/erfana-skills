# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | stats.py:6 | `return [items[i:i + size] for i in range(0, len(items), size)]` | The last partial batch is dropped: `chunk([1, 2, 3, 4, 5], 2)` returns `[[1, 2], [3, 4]]`, so the export loses the remaining answers. | Add the remainder as a final batch. |
| F2 | critical | stats.py:10 | `return round(part / whole * 100, 1)` | A question nobody answered has `whole` 0, so `percent(0, 0)` raises `ZeroDivisionError` and the dashboard fails, where the README says it shows `0.0`. | Return 0.0 when `whole` is 0. |

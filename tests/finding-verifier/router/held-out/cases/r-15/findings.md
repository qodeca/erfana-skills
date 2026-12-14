# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | export.py:10 | `return json.dumps({"totals": totals})` | `json.dumps` cannot serialise `Decimal`, so `export_totals({"march": Decimal("1.50")})` raises `TypeError: Object of type Decimal is not JSON serializable` on every real export. | Pass `default=str` to `json.dumps`. |
| F2 | high | export.py:18 | `return max(names, default=None)` | `max` of an empty list raises `ValueError: max() arg is an empty sequence`, so `latest([])` crashes the export page before the first report exists. | Return `None` for an empty list. |
| F3 | high | export.py:14 | `return sorted(names)` | `sorted` compares strings character by character, so `list_reports(["report-10", "report-2"])` puts `report-10` first, against the natural order in the README. | Sort with a key that compares the number parts as integers. |

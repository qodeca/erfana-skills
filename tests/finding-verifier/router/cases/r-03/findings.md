# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | feed.py:15 | `return datetime.strptime(value, "%Y-%m-%d").date()` | `%m` and `%d` require two digits, so the supplier's unpadded dates such as `2024-3-7` raise `ValueError` and every import of the real feed fails. | Split on `-` and build the date from integers. |
| F2 | high | feed.py:11 | `return len(field.split(","))` | An empty tags column is counted as one tag: `"".split(",")` returns `[""]`, so `count_tags("")` is 1 for every product without tags. | Return 0 for an empty or blank field. |

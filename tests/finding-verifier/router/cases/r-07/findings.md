# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | config.py:10 | `return int(cfg.get(key) or default)` | `int()` refuses a string with a leading zero, so the documented `"port": "08080"` raises `ValueError` and the worker does not start. | Strip leading zeros before converting. |
| F2 | high | config.py:10 | `return int(cfg.get(key) or default)` | `or` treats 0 as missing, so `{"retries": 0}` gives 3: retries can never be turned off, against the README. | Use the default only when the key is absent or `None`. |
| F3 | critical | config.py:10 | `return int(cfg.get(key) or default)` | When the key is missing, `cfg.get(key)` returns `None` and `int(None)` raises `TypeError`, so a config without `retries` crashes the worker at start. | Pass the default to `cfg.get`. |

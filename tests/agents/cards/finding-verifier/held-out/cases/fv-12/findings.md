# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | stock/inventory.py:9 | `def reserve(self, sku, qty):` | `reserve` accepts zero or a negative `qty`; a negative value increases stock instead of reserving it. | Reject a `qty` that is not a positive integer. |
| F2 | high | stock/inventory.py:21 | `self._stock[sku] = self._stock[sku] + qty` | `release` raises `KeyError` for an SKU that was never stocked here, so returns of partner-warehouse goods fail, though the README says any SKU must be accepted. | Use `self._stock.get(sku, 0) + qty`. |
| F3 | critical | stock/inventory.py:13-16 | `if have < qty:` | Race condition in `reserve`: two threads can both read `have`, both pass the check, and both subtract, selling the last unit twice. | Hold a lock around the check and the update. |
| F4 | critical | stock/inventory.py:28-34 | `return False` | When a later line of an order cannot be reserved, `reserve_order` returns `False` but keeps the earlier lines reserved. The units collected in `done` are never released, so stock leaks with every failed order, against the README's all-or-nothing rule. | Release every entry in `done` before returning `False`. |

# stock

Stock reservation for the order service. Several request threads share one `Inventory`.

- `reserve(sku, qty)` takes `qty` units if they are available and returns whether it did. `qty` must be a positive whole number.
- `release(sku, qty)` returns units to stock. It must accept any SKU, including one this warehouse has never stocked: returns of goods bought from partner warehouses arrive here too.
- `reserve_order(inventory, lines)` reserves every line of an order or none of them: if one line cannot be reserved, nothing stays reserved.

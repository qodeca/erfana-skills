# orders_2024.csv

Export from the order system, one row per order line, 1 January to 31 December 2024.

| Column | Meaning |
|---|---|
| order_id | Order number |
| order_date | Date the order was placed (UTC) |
| region | Sales region: North, South, West |
| channel | online (web shop) or retail (partner stores) |
| product | Product name |
| units | Units ordered |
| unit_price | List price per unit, EUR |
| discount_pct | Discount applied to the line, percent |

Revenue for a line = units x unit_price x (1 - discount_pct / 100).
Returns and cancellations are not in this export.

# monthly-report

Builds the monthly revenue figures for the finance team from `data/orders.csv` (columns `date` in ISO format, `amount` in PLN with two decimals).

- Revenue for a month counts the orders dated in that calendar month and no other.
- Average order value is revenue divided by the number of orders in the month. A month with no orders shows 0.
- Amounts must add up to the cent.
